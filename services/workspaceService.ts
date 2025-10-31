
import { db } from './firebase';
import { collection, query, doc, getDoc, setDoc, onSnapshot, orderBy, where, limit, getDocs, writeBatch, type Query, type DocumentSnapshot } from '@firebase/firestore';
import { processDoc } from './firebase';
import {
    type Warehouse, type ActivityLogEntry, type ProductSummaryDoc, type WorkspaceSummaryDoc,
    type AppConfig, type LocationSummaryDoc
} from '../types';
import { WAREHOUSE_DATA } from '../data/warehouseLayout';

const COLLECTIONS = {
    WAREHOUSES: 'warehouses',
    ACTIVITY_LOG: 'activityLog',
    PRODUCT_SUMMARIES: 'product_summaries',
    WORKSPACE_SUMMARIES: 'workspace_summaries',
    CONFIGURATION: 'configuration',
    INVOICES: 'invoices',
    LOCATION_SUMMARIES: 'location_summaries',
};
const CONFIG_DOC_ID = 'app_config';
const SUMMARY_DOC_ID = 'main';

export async function initializeDatabase(): Promise<void> {
    const configRef = doc(db!, COLLECTIONS.CONFIGURATION, CONFIG_DOC_ID);
    const configSnap = await getDoc(configRef);
    if (!configSnap.exists()) {
        console.log("No configuration found. Seeding default roles.");
        await setDoc(configRef, { roles: ['admin', 'manager', 'associate'] });
    }

    const warehousesRef = collection(db!, COLLECTIONS.WAREHOUSES);
    const q = query(warehousesRef, limit(1));
    const warehouseSnap = await getDocs(q);
    if (warehouseSnap.empty) {
        console.log("No warehouses found. Seeding default warehouse layouts.");
        const batch = writeBatch(db!);
        WAREHOUSE_DATA.forEach(warehouse => {
            const docRef = doc(db!, COLLECTIONS.WAREHOUSES, warehouse.id);
            batch.set(docRef, warehouse);
        });
        await batch.commit();
    }
    
    const summaryRef = doc(db!, COLLECTIONS.WORKSPACE_SUMMARIES, SUMMARY_DOC_ID);
    const summarySnap = await getDoc(summaryRef);
    if (!summarySnap.exists()) {
        console.log("No workspace summary found. Initializing.");
        await setDoc(summaryRef, {
            id: SUMMARY_DOC_ID,
            totalInventoryValue: 0,
            totalItemCount: 0,
            productVarietyCount: 0,
        });
    }

    const invoicesRef = collection(db!, COLLECTIONS.INVOICES);
    const qInvoices = query(invoicesRef, limit(1));
    const invoiceSnap = await getDocs(qInvoices);
    if (invoiceSnap.empty) {
        console.log("No invoices found. Seeding placeholder.");
        const placeholderRef = doc(invoicesRef, "---placeholder---");
        await setDoc(placeholderRef, {
            fileName: "INITIALIZATION_DOCUMENT",
            status: "completed",
            createdAt: new Date().toISOString(),
            createdBy: { uid: "system", name: "System" },
            items: [],
        });
    }
}

export const onWarehousesUpdate = (cb: (d: Warehouse[]) => void, onError: (e: Error) => void) => {
    const q = query(collection(db!, COLLECTIONS.WAREHOUSES));
    return onSnapshot(q, {
        next: (snapshot) => cb(snapshot.docs.map(processDoc) as Warehouse[]),
        error: onError
    });
};

export const onActivityLogUpdate = (cb: (d: ActivityLogEntry[]) => void, onError: (e: Error) => void) => {
    const q = query(collection(db!, COLLECTIONS.ACTIVITY_LOG), orderBy('timestamp', 'desc'), limit(100));
    return onSnapshot(q, {
        next: (snapshot) => cb(snapshot.docs.map(processDoc) as ActivityLogEntry[]),
        error: onError
    });
};

export const onProductSummariesUpdate = (cb: (d: ProductSummaryDoc[]) => void, onError: (e: Error) => void) => {
    const q = query(collection(db!, COLLECTIONS.PRODUCT_SUMMARIES));
    return onSnapshot(q, {
        next: (snapshot) => cb(snapshot.docs.map(processDoc) as ProductSummaryDoc[]),
        error: onError
    });
};

export const onWorkspaceSummaryUpdate = (cb: (d: WorkspaceSummaryDoc | null) => void, onError: (e: Error) => void) => {
    const docRef = doc(db!, COLLECTIONS.WORKSPACE_SUMMARIES, SUMMARY_DOC_ID);
    return onSnapshot(docRef, {
        next: (docSnap) => cb(docSnap.exists() ? processDoc(docSnap) as WorkspaceSummaryDoc : null),
        error: onError
    });
};

export const onLocationSummariesUpdate = (cb: (d: LocationSummaryDoc[]) => void, onError: (e: Error) => void) => {
    const q = query(collection(db!, COLLECTIONS.LOCATION_SUMMARIES));
    return onSnapshot(q, {
        next: (snapshot) => cb(snapshot.docs.map(processDoc) as LocationSummaryDoc[]),
        error: onError
    });
};

export async function getAppConfig(): Promise<AppConfig> {
    const docRef = doc(db!, COLLECTIONS.CONFIGURATION, CONFIG_DOC_ID);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) return docSnap.data() as AppConfig;
    const defaultConfig: AppConfig = { roles: ['admin', 'manager', 'associate'] };
    await setDoc(docRef, defaultConfig);
    return defaultConfig;
}

export async function saveRoles(roles: string[]): Promise<void> {
    await setDoc(doc(db!, COLLECTIONS.CONFIGURATION, CONFIG_DOC_ID), { roles }, { merge: true });
}

export async function getActivityLogByDateRange(startDate: Date, endDate: Date): Promise<ActivityLogEntry[]> {
    const endOfDay = new Date(endDate);
    endOfDay.setHours(23, 59, 59, 999);
    
    const activityRef = collection(db!, COLLECTIONS.ACTIVITY_LOG);
    const q = query(activityRef, where('timestamp', '>=', startDate), where('timestamp', '<=', endOfDay), orderBy('timestamp', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(processDoc);
}
