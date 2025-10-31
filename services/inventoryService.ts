

import { db } from './firebase';
import { collection, query, where, getDocs, type QuerySnapshot, type DocumentData } from '@firebase/firestore';
import { processDoc } from './firebase';
import { type InventoryItem, type HydratedInventoryItem, type Shipment } from '../types';

const COLLECTIONS = {
    INVENTORY_ITEMS: 'inventory_items',
    LOCATION_SUMMARIES: 'location_summaries',
    SHIPMENTS: 'shipments'
};

export async function getInventoryForProduct(upc: string): Promise<HydratedInventoryItem[]> {
    const itemsQuery = query(collection(db!, COLLECTIONS.INVENTORY_ITEMS), where('upc', '==', upc));
    const itemsSnapshot = await getDocs(itemsQuery);
    if (itemsSnapshot.empty) return [];

    const inventoryItems = itemsSnapshot.docs.map(doc => processDoc(doc) as InventoryItem);

    const shipmentIds = [...new Set(inventoryItems.map(item => item.shipmentId))];

    if (shipmentIds.length === 0) {
        return inventoryItems.map(item => ({
            ...item,
            shipmentName: 'Unknown Shipment',
            shipmentCreatedAt: new Date(0).toISOString(),
        }));
    }
    
    const shipmentPromises: Promise<QuerySnapshot<DocumentData>>[] = [];
    // Firestore 'in' query supports up to 30 elements.
    for (let i = 0; i < shipmentIds.length; i += 30) {
        const batchIds = shipmentIds.slice(i, i + 30);
        const shipmentsQuery = query(collection(db!, COLLECTIONS.SHIPMENTS), where('__name__', 'in', batchIds));
        shipmentPromises.push(getDocs(shipmentsQuery));
    }
    
    const shipmentSnapshots = await Promise.all(shipmentPromises);
    const shipments = shipmentSnapshots.flatMap(snapshot => snapshot.docs.map(processDoc)) as Shipment[];
    const shipmentMap = new Map(shipments.map(s => [s.id, s]));

    return inventoryItems.map(item => {
        const shipment = shipmentMap.get(item.shipmentId);
        return {
            ...item,
            shipmentName: shipment?.name || 'Unknown Shipment',
            shipmentCreatedAt: shipment?.createdAt || new Date(0).toISOString(),
        };
    });
}

export async function getItemsAtLocation(locationKey: string): Promise<InventoryItem[]> {
    const itemsQuery = query(collection(db!, COLLECTIONS.INVENTORY_ITEMS), where('locationKey', '==', locationKey));
    const itemsSnapshot = await getDocs(itemsQuery);
    if (itemsSnapshot.empty) return [];
    return itemsSnapshot.docs.map(doc => processDoc(doc) as InventoryItem);
}

export async function getAllInventoryItems(): Promise<HydratedInventoryItem[]> {
    const itemsQuery = query(collection(db!, COLLECTIONS.INVENTORY_ITEMS));
    const itemsSnapshot = await getDocs(itemsQuery);
    if (itemsSnapshot.empty) return [];
    
    const inventoryItems = itemsSnapshot.docs.map(doc => processDoc(doc) as InventoryItem);

    const shipmentIds = [...new Set(inventoryItems.map(item => item.shipmentId))];
    if (shipmentIds.length === 0) {
        return inventoryItems.map(item => ({
            ...item,
            shipmentName: 'Unknown',
            shipmentCreatedAt: new Date(0).toISOString(),
        }));
    }

    const shipmentPromises: Promise<QuerySnapshot<DocumentData>>[] = [];
    for (let i = 0; i < shipmentIds.length; i += 30) {
        const batchIds = shipmentIds.slice(i, i + 30);
        const shipmentsQuery = query(collection(db!, COLLECTIONS.SHIPMENTS), where('__name__', 'in', batchIds));
        shipmentPromises.push(getDocs(shipmentsQuery));
    }
    
    const shipmentSnapshots = await Promise.all(shipmentPromises);
    const shipments = shipmentSnapshots.flatMap(snapshot => snapshot.docs.map(processDoc)) as Shipment[];
    const shipmentMap = new Map(shipments.map(s => [s.id, s]));

    return inventoryItems.map(item => {
        const shipment = shipmentMap.get(item.shipmentId);
        return {
            ...item,
            shipmentName: shipment?.name || 'Unknown',
            shipmentCreatedAt: shipment?.createdAt || new Date(0).toISOString(),
        };
    });
}
