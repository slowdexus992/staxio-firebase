


import { db } from './firebase';
import { collection, query, doc, setDoc, updateDoc, onSnapshot, orderBy, limit, serverTimestamp, getDoc, writeBatch, runTransaction, type DocumentReference } from '@firebase/firestore';
import { sanitizeForFirestore, processDoc } from './firebase';
import {
    type Invoice, type InvoiceItem, type InvoiceStatus, type ReconciliationItem,
    type StaxioUser, type Pallet, type MasterProduct, type Shipment, type InventoryItem
} from '../types';

const COLLECTIONS = {
    INVOICES: 'invoices',
    SHIPMENTS: 'shipments',
    INVENTORY_ITEMS: 'inventory_items',
    WORKSPACE_SUMMARIES: 'workspace_summaries',
    PRODUCT_SUMMARIES: 'product_summaries',
    ACTIVITY_LOG: 'activityLog'
};
const SUMMARY_DOC_ID = 'main';

export const onInvoicesUpdate = (cb: (d: Invoice[]) => void, onError: (e: Error) => void) => {
    const q = query(collection(db!, COLLECTIONS.INVOICES), orderBy('createdAt', 'desc'), limit(50));
    return onSnapshot(q, (snapshot) => {
        const data = snapshot.docs.map(processDoc).filter(inv => inv.id !== '---placeholder---') as Invoice[];
        cb(data);
    }, (error) => {
        console.error(`Firestore listener error on ${COLLECTIONS.INVOICES}:`, error);
        onError(new Error(`Listener error on ${COLLECTIONS.INVOICES}: ${error.message}`));
    });
};

export async function createInvoiceRecord(fileName: string, items: Omit<InvoiceItem, 'status'>[], user: StaxioUser): Promise<Invoice> {
    const newInvoiceRef = doc(collection(db!, COLLECTIONS.INVOICES));
    const itemsWithStatus: InvoiceItem[] = items.map(item => ({...item, status: 'unlinked'}));
    const newInvoiceData = {
        fileName,
        items: itemsWithStatus,
        status: 'pending' as InvoiceStatus,
        createdAt: serverTimestamp(),
        createdBy: { uid: user.uid, name: user.name },
    };
    await setDoc(newInvoiceRef, sanitizeForFirestore(newInvoiceData));
    const snapshot = await getDoc(newInvoiceRef);
    return processDoc(snapshot) as Invoice;
}

export async function updateInvoiceStatus(invoiceId: string, status: InvoiceStatus, user: StaxioUser): Promise<void> {
    const docRef = doc(db!, COLLECTIONS.INVOICES, invoiceId);
    const dataToUpdate: any = { status };
    if (status === 'in_progress') {
        dataToUpdate.reconciledBy = { uid: user.uid, name: user.name };
    }
    await updateDoc(docRef, dataToUpdate);
}

export async function saveInvoiceResolution(invoiceId: string, items: InvoiceItem[]): Promise<void> {
    const docRef = doc(db!, COLLECTIONS.INVOICES, invoiceId);
    await updateDoc(docRef, { items });
}

export async function createInventoryFromReconciliation(
    pallets: Pallet[],
    productCatalog: MasterProduct[],
    invoiceId: string,
    result: { matched: ReconciliationItem[]; missing: ReconciliationItem[]; extra: ReconciliationItem[] },
    user: StaxioUser
): Promise<InventoryItem[]> {
    const productMap = new Map(productCatalog.map(p => [p.upc, p]));
    const newInventoryItems: InventoryItem[] = [];
    const shipmentName = `From Invoice ${invoiceId.substring(0, 6)}`;

    await runTransaction(db!, async (transaction) => {
        const wsRef = doc(db!, COLLECTIONS.WORKSPACE_SUMMARIES, SUMMARY_DOC_ID);
        const wsDoc = await transaction.get(wsRef);
        if (!wsDoc.exists()) throw new Error("Workspace summary not found.");
        let { totalItemCount, totalInventoryValue } = wsDoc.data() as any;

        const allUPCs = new Set(pallets.flatMap(p => p.items.map(i => i.upc)));
        const productSummaryRefs = new Map<string, DocumentReference>();
        allUPCs.forEach(upc => productSummaryRefs.set(upc, doc(db!, COLLECTIONS.PRODUCT_SUMMARIES, upc)));
        
        const productSummaryDocs = await Promise.all(
            Array.from(productSummaryRefs.values()).map(ref => transaction.get(ref))
        );
        const currentProductQuantities = new Map<string, number>();
        productSummaryDocs.forEach(summaryDoc => {
            if (summaryDoc.exists()) {
                currentProductQuantities.set(summaryDoc.id, (summaryDoc.data() as any).totalQuantity);
            }
        });

        // Create one historical shipment record
        const shipmentRef = doc(collection(db!, COLLECTIONS.SHIPMENTS));
        const itemsReceived = pallets.flatMap(p => p.items).map(item => ({
            upc: item.upc,
            quantity: item.quantity,
            price: productMap.get(item.upc)?.price
        }));
        const totalQuantity = itemsReceived.reduce((sum, item) => sum + item.quantity, 0);
        const itemCount = new Set(itemsReceived.map(item => item.upc)).size;

        const shipmentData: Omit<Shipment, 'id'> = {
            name: shipmentName,
            createdAt: serverTimestamp() as any,
            type: 'standard',
            itemsReceived,
            totalQuantity,
            itemCount
        };
        transaction.set(shipmentRef, shipmentData);

        // Create the individual inventory items
        for (const pallet of pallets) {
            for (const palletItem of pallet.items) {
                const masterProduct = productMap.get(palletItem.upc);
                if (!masterProduct) throw new Error(`Product definition not found for UPC ${palletItem.upc}.`);

                const newItemRef = doc(collection(db!, COLLECTIONS.INVENTORY_ITEMS));
                const newItemData: Omit<InventoryItem, 'id'> = {
                    upc: palletItem.upc,
                    quantity: palletItem.quantity,
                    location: null,
                    locationKey: null,
                    status: 'unlocated',
                    createdAt: serverTimestamp() as any,
                    shipmentId: shipmentRef.id,
                    priceAtReceival: masterProduct.price,
                };
                transaction.set(newItemRef, sanitizeForFirestore(newItemData));
                newInventoryItems.push({ ...newItemData, id: newItemRef.id, createdAt: new Date().toISOString() });

                // Update summaries and logs
                const currentQty = currentProductQuantities.get(palletItem.upc) || 0;
                const newQty = currentQty + palletItem.quantity;
                transaction.set(productSummaryRefs.get(palletItem.upc)!, { id: palletItem.upc, totalQuantity: newQty }, { merge: true });
                currentProductQuantities.set(palletItem.upc, newQty);

                totalItemCount += palletItem.quantity;
                totalInventoryValue += (palletItem.quantity * (masterProduct.price || 0));

                const logRef = doc(collection(db!, COLLECTIONS.ACTIVITY_LOG));
                const logEntry: any = {
                    description: `Added via Invoice Reconciliation from pallet "${pallet.name}".`,
                    imageUrl: masterProduct.imageUrl || '',
                    productName: masterProduct.product,
                    quantityChange: palletItem.quantity,
                    type: 'entry',
                    timestamp: serverTimestamp(),
                    user: { uid: user.uid, name: user.name },
                    upc: masterProduct.upc
                };
                transaction.set(logRef, sanitizeForFirestore(logEntry));
            }
        }

        transaction.update(wsRef, { totalItemCount, totalInventoryValue });

        const invoiceRef = doc(db!, COLLECTIONS.INVOICES, invoiceId);
        transaction.update(invoiceRef, {
            result,
            status: 'completed',
            reconciledAt: serverTimestamp(),
            reconciledBy: { uid: user.uid, name: user.name },
        });
    });

    return newInventoryItems;
}