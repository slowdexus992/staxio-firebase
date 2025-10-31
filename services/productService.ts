
import { db } from './firebase';
import { collection, query, doc, getDoc, setDoc, updateDoc, deleteDoc, onSnapshot, orderBy, where, limit, startAfter, runTransaction, getDocs, type Query, type DocumentSnapshot, serverTimestamp, writeBatch } from '@firebase/firestore';
import { sanitizeForFirestore, processDoc } from './firebase';
import { type MasterProduct, type WorkspaceSummaryDoc, type ExtractedProduct } from '../types';

const COLLECTIONS = {
    PRODUCTS: 'products',
    WORKSPACE_SUMMARIES: 'workspace_summaries',
    PRODUCT_SUMMARIES: 'product_summaries',
    INVENTORY_ITEMS: 'inventory_items',
    SHIPMENTS: 'shipments',
    ACTIVITY_LOG: 'activityLog',
};
const SUMMARY_DOC_ID = 'main';

export const onProductsUpdate = (cb: (d: MasterProduct[]) => void, onError: (e: Error) => void) => {
    const q = query(collection(db!, COLLECTIONS.PRODUCTS), orderBy('product'));
    return onSnapshot(q, (snapshot) => {
        const data = snapshot.docs.map(processDoc) as MasterProduct[];
        cb(data);
    }, (error) => {
        console.error(`Firestore listener error on ${COLLECTIONS.PRODUCTS}:`, error);
        onError(new Error(`Listener error on ${COLLECTIONS.PRODUCTS}: ${error.message}`));
    });
};

export async function getPaginatedMasterProducts(options: {
  limit: number;
  searchQuery?: string;
  startAfterDoc?: DocumentSnapshot;
}): Promise<{ products: MasterProduct[]; lastVisible: DocumentSnapshot | null }> {
  const { limit: queryLimit, startAfterDoc, searchQuery } = options;
  const productsRef = collection(db!, COLLECTIONS.PRODUCTS);

  let q: Query;
  const trimmedQuery = searchQuery?.trim().toLowerCase();

  if (trimmedQuery) {
    q = query(
      productsRef,
      orderBy('product_lowercase'),
      where('product_lowercase', '>=', trimmedQuery),
      where('product_lowercase', '<=', trimmedQuery + '\uf8ff')
    );
  } else {
    q = query(productsRef, orderBy('product_lowercase'));
  }

  q = query(q, limit(queryLimit));
  if (startAfterDoc) {
    q = query(q, startAfter(startAfterDoc));
  }

  const snapshot = await getDocs(q);
  const products = snapshot.docs.map(doc => processDoc(doc) as MasterProduct);
  const lastVisible = snapshot.docs.length > 0 ? snapshot.docs[snapshot.docs.length - 1] : null;

  return { products, lastVisible };
}

export async function manageMasterProduct(data: { product: MasterProduct, action: 'create' | 'update' | 'delete' }): Promise<void> {
    await runTransaction(db!, async (transaction) => {
        const { product, action } = data;

        const wsRef = doc(db!, COLLECTIONS.WORKSPACE_SUMMARIES, SUMMARY_DOC_ID);
        const wsDoc = await transaction.get(wsRef);
        if (!wsDoc.exists()) throw new Error("Workspace summary not found.");
        const wsData = wsDoc.data() as WorkspaceSummaryDoc;

        const productRef = doc(db!, COLLECTIONS.PRODUCTS, product.upc);
        let varietyChange = 0;

        if (action === 'create') {
            const existingProd = await transaction.get(productRef);
            if (existingProd.exists()) throw new Error(`Product with UPC ${product.upc} already exists in the catalog.`);
            
            transaction.set(productRef, sanitizeForFirestore({
                ...product,
                product_lowercase: product.product.toLowerCase()
            }));
            varietyChange = 1;

        } else if (action === 'update') {
            transaction.update(productRef, sanitizeForFirestore({
                ...product,
                product_lowercase: product.product.toLowerCase()
            }));
        } else if (action === 'delete') {
            const productSummaryRef = doc(db!, COLLECTIONS.PRODUCT_SUMMARIES, product.upc);
            transaction.delete(productRef);
            transaction.delete(productSummaryRef); // Also delete the summary doc
            varietyChange = -1;
        }
        
        if (varietyChange !== 0) {
            transaction.update(wsRef, {
                productVarietyCount: (wsData.productVarietyCount || 0) + varietyChange,
            });
        }
    });
}

export async function batchCreateMasterProducts(products: ExtractedProduct[]): Promise<void> {
    await runTransaction(db!, async (transaction) => {
        // --- READ PHASE ---
        const wsRef = doc(db!, COLLECTIONS.WORKSPACE_SUMMARIES, SUMMARY_DOC_ID);
        const wsDoc = await transaction.get(wsRef);
        if (!wsDoc.exists()) {
            throw new Error("Workspace summary not found.");
        }

        const productRefsAndData = products.map(p => {
            const simpleProductName = p.product.replace(/[^a-zA-Z0-9]/g, '').slice(0, 10).toUpperCase();
            // Sanitize supplier code to remove characters invalid in Firestore document IDs
            const sanitizedSupplierCode = (p.supplierCode || 'NA').replace(/[\s/]/g, '-');
            // Sanitize size as well to prevent invalid document IDs
            const sanitizedSize = (p.size || 'DEF').replace(/[\s/]/g, '-');
            let generatedUpc = `${sanitizedSupplierCode}-${simpleProductName}-${sanitizedSize}`.slice(0, 20);
            
            // Remove any trailing hyphens that might result from slicing
            while(generatedUpc.endsWith('-')) {
                generatedUpc = generatedUpc.slice(0, -1);
            }
            
            return {
                ref: doc(db!, COLLECTIONS.PRODUCTS, generatedUpc),
                upc: generatedUpc,
                data: p
            };
        });

        const productSnaps = await Promise.all(productRefsAndData.map(item => transaction.get(item.ref)));

        // --- WRITE PHASE ---
        const wsData = wsDoc.data() as WorkspaceSummaryDoc;
        let newProductsCount = 0;

        for (let i = 0; i < productRefsAndData.length; i++) {
            const productSnap = productSnaps[i];
            const { ref, upc, data } = productRefsAndData[i];

            if (!productSnap.exists()) {
                const newMasterProduct: MasterProduct = {
                    upc: upc,
                    product: data.product,
                    brand: data.brand,
                    color: data.color,
                    size: data.size,
                    supplierCode: data.supplierCode,
                    product_lowercase: data.product.toLowerCase(),
                };
                
                transaction.set(ref, sanitizeForFirestore(newMasterProduct));

                const productSummaryRef = doc(db!, COLLECTIONS.PRODUCT_SUMMARIES, upc);
                transaction.set(productSummaryRef, { id: upc, totalQuantity: 0 });

                newProductsCount++;
            }
        }
        
        if (newProductsCount > 0) {
            transaction.update(wsRef, {
                productVarietyCount: (wsData.productVarietyCount || 0) + newProductsCount
            });
        }
    });
}

export async function linkUpcToMasterProduct(newUpc: string, existingProduct: MasterProduct, unitsPerBox: number): Promise<void> {
    await runTransaction(db!, async (transaction) => {
        const newProductRef = doc(db!, COLLECTIONS.PRODUCTS, newUpc);
        const existingNewUpcDoc = await transaction.get(newProductRef);
        if (existingNewUpcDoc.exists()) {
            throw new Error(`The UPC ${newUpc} already exists in the catalog.`);
        }

        const wsRef = doc(db!, COLLECTIONS.WORKSPACE_SUMMARIES, SUMMARY_DOC_ID);
        const wsDoc = await transaction.get(wsRef);
        if (!wsDoc.exists()) throw new Error("Workspace summary not found.");
        
        const { upc, ...restOfProduct } = existingProduct; // Don't copy original UPC

        const newProductData: MasterProduct = {
            ...restOfProduct,
            upc: newUpc, // The new UPC is the ID and the field
            product_lowercase: restOfProduct.product.toLowerCase(),
            unitsPerBox: unitsPerBox,
        };

        transaction.set(newProductRef, sanitizeForFirestore(newProductData));
        
        const productSummaryRef = doc(db!, COLLECTIONS.PRODUCT_SUMMARIES, newUpc);
        transaction.set(productSummaryRef, { id: newUpc, totalQuantity: 0 });
        
        const wsData = wsDoc.data() as WorkspaceSummaryDoc;
        transaction.update(wsRef, {
            productVarietyCount: (wsData.productVarietyCount || 0) + 1,
        });
    });
}
