

export interface PalletLocation {
  warehouseId: string;
  shelfId: string;
  level: number;
}

export interface MasterProduct {
  upc: string; // Document ID (barcode)
  supplierCode?: string;
  sku?: string;
  product: string;
  brand: string;
  color: string;
  size: string;
  price?: number;
  lowStockThreshold?: number;
  unitsPerBox?: number;
  product_lowercase?: string; // For case-insensitive search
  imageUrl?: string;
}

// A specific, located batch of a single product. This is the core inventory document.
export interface InventoryItem {
  id: string; // document ID
  upc: string; // Corresponds to MasterProduct.upc
  quantity: number;
  location: PalletLocation | null; // Null if not yet put away
  locationKey?: string | null; // e.g., "W1-A1-1" for fast queries
  status: 'in_stock' | 'unlocated';
  createdAt: string; // ISO string date
  shipmentId: string; // For traceability to the original receiving event
  priceAtReceival?: number;
}

export type ShipmentType = 'standard' | 'return';

// A historical record of a receiving event. Does not represent physical, located stock.
export interface Shipment {
  id: string; // Document ID
  name: string;
  createdAt: string; // ISO string date
  type?: ShipmentType;
  itemsReceived: { // Record of what was received
    upc: string;
    quantity: number;
    price?: number;
  }[];
  location?: PalletLocation | null;
  totalQuantity: number;
  itemCount: number;
}

// Represents an aggregated view of a product and all its inventory instances.
export interface AggregatedProduct {
  upc: string;
  supplierCode?: string;
  sku?: string;
  product: string;
  brand: string;
  color: string;
  size: string;
  imageUrl: string;
  price?: number;
  unitsPerBox?: number;
  totalQuantity: number;
  instances: InventoryItem[]; // All physical instances of this product
}

export interface MultiScanItem {
  item: AggregatedProduct;
  quantity: number;
}

export interface Shelf {
  id: string;
  levels: number;
}

export interface AisleLayout {
  id: string;
  row1: Shelf[];
  row2: Shelf[];
}

export interface Warehouse {
  id: string; // Document ID
  name: string;
  layout: AisleLayout[];
}

export interface UserProfile {
  uid: string;
  firstName: string;
  lastName: string;
  email: string;
  picture: string;
  roles: string[];
  lastReadTimestamps: { [roomId:string]: string };
}

export interface StaxioUser {
  uid: string;
  name: string;
  email: string | null;
  picture: string | null;
  roles: string[];
  lastReadTimestamps: { [roomId: string]: string };
}

export interface OnlineUser {
    uid: string;
    name: string;
    email: string;
    picture: string;
    status: 'online' | 'offline';
    lastSeen?: any; // For Firestore Timestamp
}

export type ActivityLogType = 'entry' | 'exit' | 'adjustment' | 'info';

export interface ActivityLogEntry {
  id: string; // Document ID
  timestamp: string;
  type: ActivityLogType;
  description: string;
  productName: string;
  upc?: string;
  quantityChange: number; // Positive for entry, negative for exit
  imageUrl: string;
  user: {
    uid: string;
    name: string;
  };
}

// --- Invoice Reconciliation Types ---
export type InvoiceStatus = 'pending' | 'in_progress' | 'completed';

export interface Invoice {
  id: string;
  fileName: string;
  status: InvoiceStatus;
  createdAt: string; // ISO
  reconciledAt?: string; // ISO
  createdBy: {
    uid: string;
    name: string;
  };
  reconciledBy?: {
    uid: string;
    name: string;
  };
  items: InvoiceItem[]; // AI extracted items
  result?: {
    matched: ReconciliationItem[];
    missing: ReconciliationItem[];
    extra: ReconciliationItem[];
  };
}

export interface InvoiceItem {
  productName: string;
  product: string; 
  quantity: number;
  brand?: string;
  color?: string;
  size?: string;
  upc?: string;
  supplierCode?: string;
  sku?: string;
  status: 'unlinked' | 'linked'; // To track reconciliation progress
}

// Transient type for the reconciliation UI
export interface ReconciliationItem extends InvoiceItem {
  scannedQuantity: number;
  _tempId: string;
  isAutoLinked?: boolean;
}

export interface ReconciliationSessionState {
  invoiceId: string;
  pallets: Pallet[];
  activePalletId: string;
  invoiceItems: ReconciliationItem[];
  extraItems: ReconciliationItem[];
  itemQuantities: { [key: string]: number | '' };
}

export interface LinkUPCData {
  upcToLink: string;
  itemsToLink: ReconciliationItem[];
  onLinkSubmit: (data: { upc: string; linkedItem: ReconciliationItem; unitsPerBox: number }) => Promise<void>;
}

export interface ResolveLinkData {
  productToLink: MasterProduct;
  ambiguousItems: ReconciliationItem[];
  onResolve: (selectedItem: ReconciliationItem) => void;
}

// --- App Configuration ---
export interface AppConfig {
    roles: string[];
}

// --- Notification System ---
export type AppNotification =
  | { type: 'lowStock'; id: string; product: MasterProduct & { quantity: number } }
  | { type: 'chatSummary'; id: string; count: number; mostRecentRoom: ChatRoom };


// --- Chat System Types ---
export interface ChatRoom {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  createdBy: string; // UID of admin who created it
  lastMessageTimestamp?: string;
  lastMessageText?: string;
  lastMessageSenderId?: string;
  type: 'group' | 'dm';
  allowedRoles: string[];
  participantUids: string[];
  participantDetails: {
      [uid: string]: {
          name: string;
          picture: string;
      }
  };
}

export type UrgencyLevel = 'low' | 'medium' | 'high';
export type ActionRequestStatus = 'pending' | 'complete';

export interface FileAttachment {
  url: string;
  name: string;
  mimeType: string;
  size: number;
}

export interface ActionResponse {
    id: string; // Unique ID for the response
    userId: string;
    userName: string;
    timestamp: string; // ISO String
    text?: string;
    attachment?: FileAttachment;
}

export interface ActionRequest {
  title: string;
  urgency: UrgencyLevel;
  notes?: string;
  status: ActionRequestStatus;
  completedBy?: { uid: string; name: string };
  completedAt?: string; // ISO String
  responses?: ActionResponse[];
}

export interface ChatMessage {
    id: string;
    text: string;
    timestamp: string; // ISO string
    userId: string;
    userName: string;
    userPicture: string;
    type?: 'text' | 'action_request' | 'file';
    requestDetails?: ActionRequest;
    attachment?: FileAttachment;
    status?: 'sending' | 'failed'; // For optimistic UI
}

export interface QuickRequest {
    title: string;
    prompt: string;
}

// --- Data Summary Types ---
export interface ProductSummaryDoc {
    id: string; // same as MasterProduct.upc
    totalQuantity: number;
}

export interface WorkspaceSummaryDoc {
    id: string; // e.g., 'main'
    totalInventoryValue: number;
    totalItemCount: number;
    productVarietyCount: number;
}

export interface LocationSummaryDoc {
    id: string; // Composite key: `${warehouseId}-${shelfId}-${level}`
    itemCount: number;
    productUPCs: string[];
}

// --- Pallet Reconciliation Types ---
export interface PalletItem {
  upc: string;
  quantity: number;
}

export interface Pallet {
  id: string;
  name: string;
  status: 'active' | 'completed';
  items: PalletItem[];
}

// --- Dashboard Types ---
export interface DashboardAction {
  id: string;
  icon: 'lightbulb' | 'warning' | 'chat' | 'checklist' | 'info';
  title: string;
  description: string;
  action: {
    label: string;
    type: 'view' | 'modal';
    target: string;
    payload?: any;
  };
}

export interface HydratedInventoryItem extends InventoryItem {
  shipmentName: string;
  shipmentCreatedAt: string;
}

// --- Bulk Import Types ---
export interface ExtractedProduct {
  product: string;
  brand: string;
  color: string;
  size: string;
  supplierCode?: string;
}