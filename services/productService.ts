import { supabase, _assertSupabaseReady, sanitizeForDatabase } from './supabase';
import { type MasterProduct, type WorkspaceSummaryDoc, type ExtractedProduct } from '../types';

const TABLES = {
    PRODUCTS: 'products',
    WORKSPACE_SUMMARIES: 'workspace_summaries',
    PRODUCT_SUMMARIES: 'product_summaries',
    INVENTORY_ITEMS: 'inventory_items',
    SHIPMENTS: 'shipments',
    ACTIVITY_LOG: 'activity_log',
};
const SUMMARY_DOC_ID = 'main';

// Real-time subscription for products updates
export const onProductsUpdate = (cb: (d: MasterProduct[]) => void, onError: (e: Error) => void) => {
    const client = _assertSupabaseReady();

    // Initial fetch
    client
        .from(TABLES.PRODUCTS)
        .select('*')
        .order('product')
        .then(({ data, error }) => {
            if (error) {
                console.error(`Supabase query error on ${TABLES.PRODUCTS}:`, error);
                onError(new Error(`Query error on ${TABLES.PRODUCTS}: ${error.message}`));
            } else {
                cb((data || []) as MasterProduct[]);
            }
        });

    // Set up real-time subscription
    const subscription = client
        .channel('products_changes')
        .on('postgres_changes', {
            event: '*',
            schema: 'public',
            table: TABLES.PRODUCTS
        }, () => {
            // Re-fetch all products on any change
            client
                .from(TABLES.PRODUCTS)
                .select('*')
                .order('product')
                .then(({ data, error }) => {
                    if (error) {
                        onError(new Error(`Subscription error: ${error.message}`));
                    } else {
                        cb((data || []) as MasterProduct[]);
                    }
                });
        })
        .subscribe();

    // Return unsubscribe function
    return () => {
        subscription.unsubscribe();
    };
};

// Paginated products query with search
export async function getPaginatedMasterProducts(options: {
    limit: number;
    searchQuery?: string;
    startAfterDoc?: any; // For compatibility, but we'll use offset instead
}): Promise<{ products: MasterProduct[]; lastVisible: any }> {
    const client = _assertSupabaseReady();
    const { limit: queryLimit, searchQuery } = options;
    const trimmedQuery = searchQuery?.trim().toLowerCase();

    let query = client
        .from(TABLES.PRODUCTS)
        .select('*')
        .order('product_lowercase');

    if (trimmedQuery) {
        query = query
            .gte('product_lowercase', trimmedQuery)
            .lte('product_lowercase', trimmedQuery + '\uffff');
    }

    query = query.limit(queryLimit);

    const { data, error } = await query;

    if (error) {
        throw new Error(`Failed to fetch products: ${error.message}`);
    }

    const products = (data || []) as MasterProduct[];
    const lastVisible = products.length > 0 ? products[products.length - 1] : null;

    return { products, lastVisible };
}

// Create, update, or delete a master product
export async function manageMasterProduct(data: { product: MasterProduct, action: 'create' | 'update' | 'delete' }): Promise<void> {
    const client = _assertSupabaseReady();
    const { product, action } = data;

    // Start a transaction using RPC or sequential operations
    try {
        // Get workspace summary
        const { data: wsData, error: wsError } = await client
            .from(TABLES.WORKSPACE_SUMMARIES)
            .select('*')
            .eq('id', SUMMARY_DOC_ID)
            .single();

        if (wsError || !wsData) {
            throw new Error('Workspace summary not found.');
        }

        let varietyChange = 0;

        if (action === 'create') {
            // Check if product already exists
            const { data: existingProd } = await client
                .from(TABLES.PRODUCTS)
                .select('upc')
                .eq('upc', product.upc)
                .single();

            if (existingProd) {
                throw new Error(`Product with UPC ${product.upc} already exists in the catalog.`);
            }

            // Insert product
            const { error: insertError } = await client
                .from(TABLES.PRODUCTS)
                .insert(sanitizeForDatabase({
                    ...product,
                    product_lowercase: product.product.toLowerCase()
                }));

            if (insertError) throw insertError;
            varietyChange = 1;

        } else if (action === 'update') {
            // Update product
            const { error: updateError } = await client
                .from(TABLES.PRODUCTS)
                .update(sanitizeForDatabase({
                    ...product,
                    product_lowercase: product.product.toLowerCase()
                }))
                .eq('upc', product.upc);

            if (updateError) throw updateError;

        } else if (action === 'delete') {
            // Delete product and its summary
            const { error: deleteProductError } = await client
                .from(TABLES.PRODUCTS)
                .delete()
                .eq('upc', product.upc);

            if (deleteProductError) throw deleteProductError;

            const { error: deleteSummaryError } = await client
                .from(TABLES.PRODUCT_SUMMARIES)
                .delete()
                .eq('id', product.upc);

            if (deleteSummaryError) throw deleteSummaryError;

            varietyChange = -1;
        }

        // Update workspace summary if variety changed
        if (varietyChange !== 0) {
            const { error: updateWsError } = await client
                .from(TABLES.WORKSPACE_SUMMARIES)
                .update({
                    product_variety_count: (wsData.product_variety_count || 0) + varietyChange
                })
                .eq('id', SUMMARY_DOC_ID);

            if (updateWsError) throw updateWsError;
        }

    } catch (error) {
        console.error('Manage product error:', error);
        throw error;
    }
}

// Batch create multiple master products
export async function batchCreateMasterProducts(products: ExtractedProduct[]): Promise<void> {
    const client = _assertSupabaseReady();

    try {
        // Get workspace summary
        const { data: wsData, error: wsError } = await client
            .from(TABLES.WORKSPACE_SUMMARIES)
            .select('*')
            .eq('id', SUMMARY_DOC_ID)
            .single();

        if (wsError || !wsData) {
            throw new Error('Workspace summary not found.');
        }

        const productsToCreate: MasterProduct[] = [];
        const summariesToCreate: any[] = [];

        // Prepare products with generated UPCs
        for (const p of products) {
            const simpleProductName = p.product.replace(/[^a-zA-Z0-9]/g, '').slice(0, 10).toUpperCase();
            const sanitizedSupplierCode = (p.supplierCode || 'NA').replace(/[\s/]/g, '-');
            const sanitizedSize = (p.size || 'DEF').replace(/[\s/]/g, '-');
            let generatedUpc = `${sanitizedSupplierCode}-${simpleProductName}-${sanitizedSize}`.slice(0, 20);

            // Remove trailing hyphens
            while (generatedUpc.endsWith('-')) {
                generatedUpc = generatedUpc.slice(0, -1);
            }

            // Check if product already exists
            const { data: existingProd } = await client
                .from(TABLES.PRODUCTS)
                .select('upc')
                .eq('upc', generatedUpc)
                .single();

            if (!existingProd) {
                const newMasterProduct: MasterProduct = {
                    upc: generatedUpc,
                    product: p.product,
                    brand: p.brand,
                    color: p.color,
                    size: p.size,
                    supplierCode: p.supplierCode,
                    product_lowercase: p.product.toLowerCase(),
                };

                productsToCreate.push(newMasterProduct);
                summariesToCreate.push({ id: generatedUpc, total_quantity: 0 });
            }
        }

        if (productsToCreate.length > 0) {
            // Insert products
            const { error: insertError } = await client
                .from(TABLES.PRODUCTS)
                .insert(productsToCreate.map(p => sanitizeForDatabase(p)));

            if (insertError) throw insertError;

            // Insert product summaries
            const { error: summaryError } = await client
                .from(TABLES.PRODUCT_SUMMARIES)
                .insert(summariesToCreate);

            if (summaryError) throw summaryError;

            // Update workspace summary
            const { error: updateWsError } = await client
                .from(TABLES.WORKSPACE_SUMMARIES)
                .update({
                    product_variety_count: (wsData.product_variety_count || 0) + productsToCreate.length
                })
                .eq('id', SUMMARY_DOC_ID);

            if (updateWsError) throw updateWsError;
        }

    } catch (error) {
        console.error('Batch create products error:', error);
        throw error;
    }
}

// Link a new UPC to an existing product
export async function linkUpcToMasterProduct(newUpc: string, existingProduct: MasterProduct, unitsPerBox: number): Promise<void> {
    const client = _assertSupabaseReady();

    try {
        // Check if new UPC already exists
        const { data: existingNewUpcDoc } = await client
            .from(TABLES.PRODUCTS)
            .select('upc')
            .eq('upc', newUpc)
            .single();

        if (existingNewUpcDoc) {
            throw new Error(`The UPC ${newUpc} already exists in the catalog.`);
        }

        // Get workspace summary
        const { data: wsData, error: wsError } = await client
            .from(TABLES.WORKSPACE_SUMMARIES)
            .select('*')
            .eq('id', SUMMARY_DOC_ID)
            .single();

        if (wsError || !wsData) {
            throw new Error('Workspace summary not found.');
        }

        const { upc, ...restOfProduct } = existingProduct;

        const newProductData: MasterProduct = {
            ...restOfProduct,
            upc: newUpc,
            product_lowercase: restOfProduct.product.toLowerCase(),
            unitsPerBox: unitsPerBox,
        };

        // Insert new product
        const { error: insertError } = await client
            .from(TABLES.PRODUCTS)
            .insert(sanitizeForDatabase(newProductData));

        if (insertError) throw insertError;

        // Insert product summary
        const { error: summaryError } = await client
            .from(TABLES.PRODUCT_SUMMARIES)
            .insert({ id: newUpc, total_quantity: 0 });

        if (summaryError) throw summaryError;

        // Update workspace summary
        const { error: updateWsError } = await client
            .from(TABLES.WORKSPACE_SUMMARIES)
            .update({
                product_variety_count: (wsData.product_variety_count || 0) + 1
            })
            .eq('id', SUMMARY_DOC_ID);

        if (updateWsError) throw updateWsError;

    } catch (error) {
        console.error('Link UPC error:', error);
        throw error;
    }
}
