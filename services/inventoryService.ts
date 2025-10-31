import { supabase, _assertSupabaseReady } from './supabase';
import { type InventoryItem, type HydratedInventoryItem, type Shipment } from '../types';

const TABLES = {
    INVENTORY_ITEMS: 'inventory_items',
    LOCATION_SUMMARIES: 'location_summaries',
    SHIPMENTS: 'shipments'
};

export async function getInventoryForProduct(upc: string): Promise<HydratedInventoryItem[]> {
    const client = _assertSupabaseReady();

    // Get inventory items
    const { data: items, error: itemsError } = await client
        .from(TABLES.INVENTORY_ITEMS)
        .select('*')
        .eq('upc', upc);

    if (itemsError) {
        throw new Error(`Failed to fetch inventory: ${itemsError.message}`);
    }

    if (!items || items.length === 0) return [];

    const inventoryItems = items as InventoryItem[];
    const shipmentIds = [...new Set(inventoryItems.map(item => item.shipmentId))];

    if (shipmentIds.length === 0) {
        return inventoryItems.map(item => ({
            ...item,
            shipmentName: 'Unknown Shipment',
            shipmentCreatedAt: new Date(0).toISOString(),
        }));
    }

    // Get shipments data
    const { data: shipments, error: shipmentsError } = await client
        .from(TABLES.SHIPMENTS)
        .select('*')
        .in('id', shipmentIds);

    if (shipmentsError) {
        console.error('Error fetching shipments:', shipmentsError);
    }

    const shipmentMap = new Map((shipments || []).map((s: Shipment) => [s.id, s]));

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
    const client = _assertSupabaseReady();

    const { data: items, error } = await client
        .from(TABLES.INVENTORY_ITEMS)
        .select('*')
        .eq('location_key', locationKey);

    if (error) {
        throw new Error(`Failed to fetch items at location: ${error.message}`);
    }

    return (items || []) as InventoryItem[];
}

export async function getAllInventoryItems(): Promise<HydratedInventoryItem[]> {
    const client = _assertSupabaseReady();

    // Get all inventory items
    const { data: items, error: itemsError } = await client
        .from(TABLES.INVENTORY_ITEMS)
        .select('*');

    if (itemsError) {
        throw new Error(`Failed to fetch all inventory: ${itemsError.message}`);
    }

    if (!items || items.length === 0) return [];

    const inventoryItems = items as InventoryItem[];
    const shipmentIds = [...new Set(inventoryItems.map(item => item.shipmentId))];

    if (shipmentIds.length === 0) {
        return inventoryItems.map(item => ({
            ...item,
            shipmentName: 'Unknown',
            shipmentCreatedAt: new Date(0).toISOString(),
        }));
    }

    // Get shipments data (batch in groups of 100 for safety)
    const allShipments: Shipment[] = [];
    for (let i = 0; i < shipmentIds.length; i += 100) {
        const batchIds = shipmentIds.slice(i, i + 100);
        const { data: shipments, error: shipmentsError} = await client
            .from(TABLES.SHIPMENTS)
            .select('*')
            .in('id', batchIds);

        if (shipmentsError) {
            console.error('Error fetching shipments batch:', shipmentsError);
        } else {
            allShipments.push(...(shipments || []));
        }
    }

    const shipmentMap = new Map(allShipments.map(s => [s.id, s]));

    return inventoryItems.map(item => {
        const shipment = shipmentMap.get(item.shipmentId);
        return {
            ...item,
            shipmentName: shipment?.name || 'Unknown',
            shipmentCreatedAt: shipment?.createdAt || new Date(0).toISOString(),
        };
    });
}
