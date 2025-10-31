
import { db } from './firebase';
import { collection, query, doc, getDoc, setDoc, updateDoc, onSnapshot, orderBy, runTransaction, writeBatch, serverTimestamp, type DocumentReference, where, getDocs } from '@firebase/firestore';
import { sanitizeForFirestore, processDoc } from './firebase';
import {
    type Shipment, type PalletLocation, type StaxioUser, type InventoryItem, type MasterProduct,
    type ShipmentType, type MultiScanItem, type AggregatedProduct, type WorkspaceSummaryDoc,
    type ProductSummaryDoc, type ActivityLogEntry, LocationSummaryDoc
} from '../types';

const COLLECTIONS = {
    SHIPMENTS: 'shipments',
    INVENTORY_ITEMS: 'inventory_items',
    ACTIVITY_LOG: 'activityLog',
    PRODUCTS: 'products',
    WORKSPACE_SUMMARIES: 'workspace_summaries',
    PRODUCT_SUMMARIES: 'product_summaries',
    LOCATION_SUMMARIES: 'location_summaries',
};
const SUMMARY_DOC_ID = 'main';

export const onShipmentsUpdate = (cb: (d: Shipment[]) => void, onError: (e: Error) => void) => {
    const q = query(collection(db!, COLLECTIONS.SHIPMENTS), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snapshot) => {
        const data = snapshot.docs.map(processDoc) as Shipment[];
        cb(data);
    }, (error) => {
        console.error(`Firestore listener error on ${COLLECTIONS.SHIPMENTS}:`, error);
        onError(new Error(`Listener error on ${COLLECTIONS.SHIPMENTS}: ${error.message}`));
    });
};

export async function saveNewShipment(data: { shipmentName: string; location?: PalletLocation; itemsToAdd: MultiScanItem[]; user: StaxioUser; type?: ShipmentType; }): Promise<void> {
    await runTransaction(db!, async (transaction) => {
        const { shipmentName, location, itemsToAdd, user, type = 'standard' } = data;
        
        const wsRef = doc(db!, COLLECTIONS.WORKSPACE_SUMMARIES, SUMMARY_DOC_ID);
        const wsDoc = await transaction.get(wsRef);
        if (!wsDoc.exists()) throw new Error("Workspace summary not found.");
        const wsData = wsDoc.data() as WorkspaceSummaryDoc;
        
        // Create historical shipment record
        const newShipmentRef = doc(collection(db!, COLLECTIONS.SHIPMENTS));
        const totalQuantity = itemsToAdd.reduce((sum, item) => sum + item.quantity, 0);
        const itemCount = itemsToAdd.length;
        const shipmentDoc: Omit<Shipment, 'id'> = {
            name: shipmentName,
            createdAt: serverTimestamp() as any,
            type,
            itemsReceived: itemsToAdd.map(i => ({ upc: i.item.upc, quantity: i.quantity, price: i.item.price })),
            totalQuantity,
            itemCount,
        };
        transaction.set(newShipmentRef, sanitizeForFirestore(shipmentDoc));

        // Create physical inventory items and update summaries
        for (const scanItem of itemsToAdd) {
            const newItemRef = doc(collection(db!, COLLECTIONS.INVENTORY_ITEMS));
            const newItemData: Omit<InventoryItem, 'id'> = {
                upc: scanItem.item.upc,
                quantity: scanItem.quantity,
                location: location || null,
                locationKey: location ? `${location.warehouseId}-${location.shelfId}-${location.level}` : null,
                status: location ? 'in_stock' : 'unlocated',
                createdAt: serverTimestamp() as any,
                shipmentId: newShipmentRef.id,
                priceAtReceival: scanItem.item.price,
            };
            transaction.set(newItemRef, sanitizeForFirestore(newItemData));
            
            // Update Product Summary
            const productSummaryRef = doc(db!, COLLECTIONS.PRODUCT_SUMMARIES, scanItem.item.upc);
            const productSummaryDoc = await transaction.get(productSummaryRef);
            const newTotal = (productSummaryDoc.data()?.totalQuantity || 0) + scanItem.quantity;
            transaction.set(productSummaryRef, { id: scanItem.item.upc, totalQuantity: newTotal }, { merge: true });

            // Update Workspace Summary
            wsData.totalItemCount += scanItem.quantity;
            wsData.totalInventoryValue += scanItem.quantity * (scanItem.item.price || 0);
            
            // Log Activity
            const logRef = doc(collection(db!, COLLECTIONS.ACTIVITY_LOG));
            const logEntry: Omit<ActivityLogEntry, 'id'> = {
                description: `Added via ${type} shipment "${shipmentName}".`,
                imageUrl: scanItem.item.imageUrl,
                productName: scanItem.item.product,
                quantityChange: scanItem.quantity,
                type: 'entry',
                timestamp: serverTimestamp() as any,
                user: { uid: user.uid, name: user.name },
                upc: scanItem.item.upc
            };
            transaction.set(logRef, sanitizeForFirestore(logEntry));
        }
        
        transaction.update(wsRef, {
            totalItemCount: wsData.totalItemCount,
            totalInventoryValue: wsData.totalInventoryValue
        });
    });
}


export async function logProductExits(data: { products: AggregatedProduct[]; exitData: { [inventoryItemId: string]: number }; notes: string; user: StaxioUser; }): Promise<void> {
    await runTransaction(db!, async (transaction) => {
        const { exitData, notes, user, products } = data;

        // --- PHASE 1: READS ---
        const itemIdsToRead = Object.keys(exitData).filter(id => exitData[id] > 0);
        if (itemIdsToRead.length === 0) return;

        // 1. Read workspace summary
        const wsRef = doc(db!, COLLECTIONS.WORKSPACE_SUMMARIES, SUMMARY_DOC_ID);
        const wsDoc = await transaction.get(wsRef);
        if (!wsDoc.exists()) throw new Error("Workspace summary not found.");
        
        // 2. Read all inventory items to be modified
        const itemRefs = itemIdsToRead.map(id => doc(db!, COLLECTIONS.INVENTORY_ITEMS, id));
        const itemDocs = await Promise.all(itemRefs.map(ref => transaction.get(ref)));

        const validItems = new Map<string, InventoryItem>();
        const upcsToRead = new Set<string>();
        itemDocs.forEach(docSnap => {
            if (docSnap.exists()) {
                const item = docSnap.data() as InventoryItem;
                validItems.set(docSnap.id, item);
                upcsToRead.add(item.upc);
            }
        });

        // 3. Read all product summaries for the affected products
        const productSummaryRefs = Array.from(upcsToRead).map(upc => doc(db!, COLLECTIONS.PRODUCT_SUMMARIES, upc));
        const productSummaryDocs = await Promise.all(productSummaryRefs.map(ref => transaction.get(ref)));

        const productSummaries = new Map<string, ProductSummaryDoc>();
        productSummaryDocs.forEach(docSnap => {
            if (docSnap.exists()) {
                productSummaries.set(docSnap.id, docSnap.data() as ProductSummaryDoc);
            }
        });

        // --- PHASE 2: WRITES ---
        const wsData = wsDoc.data() as WorkspaceSummaryDoc;
        let totalItemChange = 0;
        let totalValueChange = 0;
        
        for (const itemId of itemIdsToRead) {
            const currentItem = validItems.get(itemId);
            if (!currentItem) continue;
            
            const quantityToRemove = exitData[itemId];
            
            // 1. Update/delete inventory item
            const itemRef = doc(db!, COLLECTIONS.INVENTORY_ITEMS, itemId);
            const newQuantity = currentItem.quantity - quantityToRemove;
            if (newQuantity > 0) {
                transaction.update(itemRef, { quantity: newQuantity });
            } else {
                transaction.delete(itemRef);
            }
            
            // 2. Update product summary
            const productSummary = productSummaries.get(currentItem.upc);
            const newProductTotal = (productSummary?.totalQuantity || 0) - quantityToRemove;
            transaction.set(doc(db!, COLLECTIONS.PRODUCT_SUMMARIES, currentItem.upc), { id: currentItem.upc, totalQuantity: newProductTotal }, { merge: true });
            // Update the local copy so the next item with the same UPC in the loop gets the correct new total
            productSummaries.set(currentItem.upc, { ...(productSummary as ProductSummaryDoc), totalQuantity: newProductTotal });

            // 3. Aggregate changes for workspace summary
            const masterProduct = products.find(p => p.upc === currentItem.upc);
            totalItemChange += quantityToRemove;
            totalValueChange += quantityToRemove * (masterProduct?.price || 0);

            // 4. Log activity
            const logRef = doc(collection(db!, COLLECTIONS.ACTIVITY_LOG));
            const logEntry: Omit<ActivityLogEntry, 'id'> = {
                description: notes || `Exited via multi-scan.`,
                imageUrl: masterProduct?.imageUrl || '',
                productName: masterProduct?.product || 'Unknown Product',
                quantityChange: -quantityToRemove,
                type: 'exit',
                timestamp: serverTimestamp() as any,
                user: { uid: user.uid, name: user.name },
                upc: currentItem.upc,
            };
            transaction.set(logRef, sanitizeForFirestore(logEntry));
        }
        
        // 5. Final update to workspace summary
        transaction.update(wsRef, {
            totalItemCount: wsData.totalItemCount - totalItemChange,
            totalInventoryValue: wsData.totalInventoryValue - totalValueChange,
        });
    });
}


export async function updateItemLocation(itemId: string, location: PalletLocation | null): Promise<void> {
    const itemRef = doc(db!, COLLECTIONS.INVENTORY_ITEMS, itemId);
    await updateDoc(itemRef, {
        location: location,
        locationKey: location ? `${location.warehouseId}-${location.shelfId}-${location.level}` : null,
        status: location ? 'in_stock' : 'unlocated'
    });
}


export async function assignLocationToItems(itemIds: string[], location: PalletLocation): Promise<void> {
    const batch = writeBatch(db!);
    const locationKey = `${location.warehouseId}-${location.shelfId}-${location.level}`;
    itemIds.forEach(id => {
        const itemRef = doc(db!, COLLECTIONS.INVENTORY_ITEMS, id);
        batch.update(itemRef, { location, status: 'in_stock', locationKey });
    });
    await batch.commit();
}


export async function transferLocationContents(from: PalletLocation, to: PalletLocation, user: StaxioUser): Promise<void> {
    const fromKey = `${from.warehouseId}-${from.shelfId}-L${from.level}`;
    const toKey = `${to.warehouseId}-${to.shelfId}-L${to.level}`;
    
    // Find all items at the 'from' location
    const q = query(collection(db!, COLLECTIONS.INVENTORY_ITEMS), where('locationKey', '==', fromKey));
    const querySnapshot = await getDocs(q);
    
    if (querySnapshot.empty) {
        throw new Error("No items found at the source location.");
    }
    
    const batch = writeBatch(db!);
    querySnapshot.forEach(docSnap => {
        const itemRef = docSnap.ref;
        batch.update(itemRef, { location: to, locationKey: toKey });
    });

    const logRef = doc(collection(db!, COLLECTIONS.ACTIVITY_LOG));
    const logEntry: Omit<ActivityLogEntry, 'id'> = {
        description: `Transferred contents from ${fromKey} to ${to.warehouseId}-${to.shelfId}-L${to.level}.`,
        imageUrl: '',
        productName: 'Multiple Items',
        quantityChange: 0,
        type: 'adjustment',
        timestamp: serverTimestamp() as any,
        user: { uid: user.uid, name: user.name }
    };
    batch.set(logRef, logEntry);
    
    await batch.commit();
}

export async function addStockToExistingProduct(data: { product: AggregatedProduct; quantity: number; notes: string; user: StaxioUser; }) {
    await runTransaction(db!, async (transaction) => {
        const { product, quantity, notes, user } = data;

        // --- All READS must happen first ---
        const wsRef = doc(db!, COLLECTIONS.WORKSPACE_SUMMARIES, SUMMARY_DOC_ID);
        const productSummaryRef = doc(db!, COLLECTIONS.PRODUCT_SUMMARIES, product.upc);
        
        const [wsDoc, productSummaryDoc] = await Promise.all([
            transaction.get(wsRef),
            transaction.get(productSummaryRef)
        ]);

        if (!wsDoc.exists()) {
            throw new Error("Workspace summary not found.");
        }
        
        const wsData = wsDoc.data() as WorkspaceSummaryDoc;
        const currentProductQty = productSummaryDoc.data()?.totalQuantity || 0;

        // --- All WRITES happen after reads ---

        const shipmentName = notes || `Manual Stock Addition - ${new Date().toLocaleDateString()}`;
        const newShipmentRef = doc(collection(db!, COLLECTIONS.SHIPMENTS));
        
        const shipmentItem: { upc: string; quantity: number; price?: number; } = {
            upc: product.upc,
            quantity: quantity
        };
        if (product.price !== undefined) {
            shipmentItem.price = product.price;
        }
        
        const shipmentDoc: Omit<Shipment, 'id'> = {
            name: shipmentName,
            createdAt: serverTimestamp() as any,
            type: 'standard',
            itemsReceived: [shipmentItem],
            totalQuantity: quantity,
            itemCount: 1,
        };
        transaction.set(newShipmentRef, sanitizeForFirestore(shipmentDoc));

        const newItemRef = doc(collection(db!, COLLECTIONS.INVENTORY_ITEMS));
        const newItemData: Omit<InventoryItem, 'id'> = {
            upc: product.upc,
            quantity: quantity,
            location: null,
            locationKey: null,
            status: 'unlocated',
            createdAt: serverTimestamp() as any,
            shipmentId: newShipmentRef.id,
            priceAtReceival: product.price,
        };
        transaction.set(newItemRef, sanitizeForFirestore(newItemData));

        const newTotalProductQty = currentProductQty + quantity;
        transaction.set(productSummaryRef, { id: product.upc, totalQuantity: newTotalProductQty }, { merge: true });

        const newTotalItemCount = wsData.totalItemCount + quantity;
        const newTotalInventoryValue = wsData.totalInventoryValue + (quantity * (product.price || 0));
        transaction.update(wsRef, {
            totalItemCount: newTotalItemCount,
            totalInventoryValue: newTotalInventoryValue,
        });

        const logRef = doc(collection(db!, COLLECTIONS.ACTIVITY_LOG));
        const logEntry: Omit<ActivityLogEntry, 'id'> = {
            description: notes || `Manual stock addition.`,
            imageUrl: product.imageUrl,
            productName: product.product,
            quantityChange: quantity,
            type: 'entry',
            timestamp: serverTimestamp() as any,
            user: { uid: user.uid, name: user.name },
            upc: product.upc,
        };
        transaction.set(logRef, sanitizeForFirestore(logEntry));
    });
}
