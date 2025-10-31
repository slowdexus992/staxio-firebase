
import React, { createContext, useState, useContext, useEffect, ReactNode, useCallback, useMemo } from 'react';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { useError } from './ErrorContext';
import * as gemini from '../services/geminiService';
import { MANUAL_ENTRY_PLACEHOLDER } from '../constants';
import * as productService from '../services/productService';
import * as inventoryService from '../services/inventoryService';
import * as shipmentService from '../services/shipmentService';
import * as invoiceService from '../services/invoiceService';
import * as chatService from '../services/chatService';
import * as userService from '../services/userService';
import * as workspaceService from '../services/workspaceService';
import * as fileService from '../services/firebase'; // For general uploads
import { 
    type Shipment, type InventoryItem, type PalletLocation, type Warehouse, type MasterProduct, 
    type OnlineUser, type AppNotification, type ChatRoom, type ActivityLogEntry, type AggregatedProduct,
    type ProductSummaryDoc, type WorkspaceSummaryDoc, type MultiScanItem, type StaxioUser,
    type Invoice, type InvoiceItem, type ReconciliationItem,
    type ShipmentType, type ChatMessage, type QuickRequest, type LocationSummaryDoc,
    type Pallet,
    DashboardAction,
    HydratedInventoryItem,
    ExtractedProduct
} from '../types';

interface WorkspaceState {
  shipments: Shipment[];
  productCatalog: MasterProduct[];
  productSummaries: ProductSummaryDoc[];
  locationSummaries: LocationSummaryDoc[];
  warehouseLayouts: Warehouse[];
  activityLog: ActivityLogEntry[];
  workspaceSummary: WorkspaceSummaryDoc | null;
  onlineUsers: OnlineUser[];
  userChatRooms: ChatRoom[];
  invoices: Invoice[];
  dashboardActions: DashboardAction[];
  isLoading: boolean;
  error: string | null;
}

const initialState: WorkspaceState = {
  shipments: [],
  productCatalog: [],
  productSummaries: [],
  locationSummaries: [],
  warehouseLayouts: [],
  activityLog: [],
  workspaceSummary: null,
  onlineUsers: [],
  userChatRooms: [],
  invoices: [],
  dashboardActions: [],
  isLoading: true,
  error: null,
};

interface WorkspaceContextType extends WorkspaceState {
  isOnline: boolean;
  saveNewShipment: (data: { shipmentName: string; location?: PalletLocation; itemsToAdd: MultiScanItem[], type?: ShipmentType }) => Promise<void>;
  updateItemLocation: (itemId: string, location: PalletLocation | null) => Promise<void>;
  saveMasterProduct: (data: MasterProduct) => Promise<MasterProduct | null>;
  addStockToProduct: (product: AggregatedProduct, quantity: number, notes: string) => Promise<void>;
  updateMasterProduct: (data: MasterProduct) => Promise<void>;
  deleteMasterProduct: (upc: string) => Promise<void>;
  askStaxio: (prompt: string) => Promise<string>;
  confirmMultiExit: (products: AggregatedProduct[], exitData: { [inventoryItemId: string]: number }, notes: string) => Promise<void>;
  startDirectMessage: (otherUser: OnlineUser) => Promise<ChatRoom | null>;
  markRoomAsRead: (roomId: string) => Promise<void>;
  getAggregatedProduct: (upc: string) => Promise<AggregatedProduct | null>;
  createInvoice: (fileName: string, items: Omit<InvoiceItem, 'status'>[]) => Promise<Invoice | null>;
  startReconciliation: (invoiceId: string) => Promise<void>;
  saveInvoiceResolution: (invoiceId: string, items: InvoiceItem[]) => Promise<void>;
  createInventoryFromReconciliation: (pallets: Pallet[], invoiceId: string, result: any) => Promise<InventoryItem[]>;
  assignLocationToItems: (itemIds: string[], location: PalletLocation) => Promise<void>;
  transferLocationContents: (from: PalletLocation, to: PalletLocation) => Promise<void>;
  getActivityLogByDateRange: (startDate: Date, endDate: Date) => Promise<ActivityLogEntry[]>;
  getAllInventoryItems: () => Promise<HydratedInventoryItem[]>;
  analyzeProductImage: (fileData: { mimeType: string; data: string; }) => Promise<Partial<MasterProduct>>;
  batchCreateMasterProducts: (products: ExtractedProduct[]) => Promise<void>;
  linkUpcToProduct: (newUpc: string, existingProduct: MasterProduct, unitsPerBox: number) => Promise<void>;
  getAiStorageSuggestion: () => Promise<string>;
  getQuickRequestsForRoom: (messages: ChatMessage[]) => Promise<QuickRequest[]>;
  getDashboardActions: () => Promise<void>;
  uploadAndSendFile: (file: File, roomId: string) => Promise<void>;
  addFileResponseToActionRequest: (file: File, roomId: string, messageId: string) => Promise<void>;
  notifications: AppNotification[];
  unreadChatRooms: Set<string>;
  recentActivity: ActivityLogEntry[];
  saveLayouts: (layouts: Warehouse[]) => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextType | undefined>(undefined);

export const WorkspaceProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const { addToast } = useToast();
  const { addError } = useError();
  const [state, setState] = useState<WorkspaceState>(initialState);
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const onError = useCallback((error: Error, context?: object) => {
    console.error("Workspace error:", error, context);
    addError(error, context);
    addToast(error.message, 'error');
    setState(prev => ({ ...prev, isLoading: false, error: error.message }));
  }, [addToast, addError]);

  useEffect(() => {
    if (user) {
      setState(prev => ({ ...prev, isLoading: true, error: null }));
      
      workspaceService.initializeDatabase().catch(e => onError(e, { from: 'initializeDatabase' }));
      
      const unsubs = [
        productService.onProductsUpdate(data => setState(p => ({...p, productCatalog:data, isLoading: false})), e => onError(e, { from: 'onProductsUpdate' })),
        shipmentService.onShipmentsUpdate(d => setState(p => ({...p, shipments:d})), e => onError(e, { from: 'onShipmentsUpdate' })),
        workspaceService.onWarehousesUpdate(d => setState(p => ({...p, warehouseLayouts:d})), e => onError(e, { from: 'onWarehousesUpdate' })),
        workspaceService.onActivityLogUpdate(data => setState(p => ({...p, activityLog:data})), e => onError(e, { from: 'onActivityLogUpdate' })),
        workspaceService.onProductSummariesUpdate(d => setState(p => ({...p, productSummaries:d})), e => onError(e, { from: 'onProductSummariesUpdate' })),
        workspaceService.onWorkspaceSummaryUpdate(d => setState(p => ({...p, workspaceSummary:d})), e => onError(e, { from: 'onWorkspaceSummaryUpdate' })),
        workspaceService.onLocationSummariesUpdate(d => setState(p => ({...p, locationSummaries:d})), e => onError(e, { from: 'onLocationSummariesUpdate' })),
        chatService.onUserChatRoomsUpdate(user, (rooms) => setState(p => ({...p, userChatRooms: rooms}))),
        userService.onPresenceUpdate((users) => setState(p => ({...p, onlineUsers: users}))),
        invoiceService.onInvoicesUpdate(d => setState(p => ({...p, invoices: d})), e => onError(e, { from: 'onInvoicesUpdate' })),
      ];

      userService.setUserOnline(user.uid, user.name, user.email || 'N/A', user.picture || '');
      const heartbeatInterval = setInterval(() => { if (user) userService.setUserOnline(user.uid, user.name, user.email || 'N/A', user.picture || ''); }, 60000);
      const beforeUnload = () => { if (user) userService.setUserOffline(user.uid); };
      window.addEventListener('beforeunload', beforeUnload);

      return () => {
        unsubs.forEach(unsub => unsub());
        clearInterval(heartbeatInterval);
        window.removeEventListener('beforeunload', beforeUnload);
        if(user) userService.setUserOffline(user.uid);
      };
    } else {
      setState(initialState);
    }
  }, [user, onError]);
  
  const getAggregatedProduct = useCallback(async (upc: string): Promise<AggregatedProduct | null> => {
      const masterProduct = state.productCatalog.find(p => p.upc === upc);
      if (!masterProduct) return null;
      
      const instances = await inventoryService.getInventoryForProduct(upc);
      const totalQuantity = instances.reduce((sum, item) => sum + item.quantity, 0);

      return {
          ...masterProduct,
          totalQuantity,
          instances,
          imageUrl: masterProduct.imageUrl || MANUAL_ENTRY_PLACEHOLDER,
      };
  }, [state.productCatalog]);

  const markRoomAsRead = useCallback(async (roomId: string) => {
    if (user) await userService.updateUserLastReadTimestamp(user.uid, roomId).catch(console.error);
  }, [user]);

  const startDirectMessage = useCallback(async (otherUser: OnlineUser) => {
    if (!user) return null;
    try {
        return await chatService.getOrCreateDirectChat(user, otherUser);
    } catch(e) { if (e instanceof Error) onError(e, { from: 'startDirectMessage', otherUser }); return null; }
  }, [user, onError]);

  const saveLayouts = async (layouts: Warehouse[]) => { addToast('Save layouts not implemented in this version.', 'info')};
  
  const saveNewShipment = useCallback(async (data: { shipmentName: string; location?: PalletLocation; itemsToAdd: MultiScanItem[], type?: ShipmentType }) => {
    if(!user || data.itemsToAdd.length === 0) return;
    try {
      await shipmentService.saveNewShipment({ ...data, user });
      addToast(`Shipment "${data.shipmentName}" received.`, 'success');
    } catch (e) { if (e instanceof Error) onError(e, { from: 'saveNewShipment', data }); }
  }, [onError, user, addToast]);

  const updateItemLocation = useCallback(async (itemId: string, location: PalletLocation | null) => {
     if(!user) return;
     try {
         await shipmentService.updateItemLocation(itemId, location);
         addToast('Item location updated.', 'success');
     } catch(e) { if (e instanceof Error) onError(e, { from: 'updateItemLocation' }); }
  }, [onError, user, addToast]);
  
  const assignLocationToItems = useCallback(async (itemIds: string[], location: PalletLocation) => {
    if (!user) return;
    try {
      await shipmentService.assignLocationToItems(itemIds, location);
      addToast(`${itemIds.length} item(s) have been assigned a location.`, 'success');
    } catch (e) { if (e instanceof Error) onError(e, { from: 'assignLocationToItems' }); }
  }, [user, addToast, onError]);

  const saveMasterProduct = useCallback(async (data: MasterProduct): Promise<MasterProduct | null> => {
    try {
        await productService.manageMasterProduct({ product: data, action: 'create' });
        addToast(`Defined "${data.product}" in the catalog.`, 'success');
        return data;
    } catch (e) { if (e instanceof Error) onError(e, { from: 'saveMasterProduct', data }); return null; }
  }, [onError, addToast]);
  
  const batchCreateMasterProducts = useCallback(async (products: ExtractedProduct[]) => {
    if (!user) return;
    try {
      await productService.batchCreateMasterProducts(products);
      addToast(`${products.length} products created successfully.`, 'success');
    } catch (e) {
      if (e instanceof Error) onError(e, { from: 'batchCreateMasterProducts' });
      throw e; // re-throw to be caught in the component
    }
  }, [user, onError, addToast]);

  const addStockToProduct = useCallback(async (product: AggregatedProduct, quantity: number, notes: string) => {
    if (!user) return;
    try {
        await shipmentService.addStockToExistingProduct({ product, quantity, notes, user });
        addToast(`${quantity} units of ${product.product} added to inventory.`, 'success');
    } catch (e) {
        if (e instanceof Error) onError(e, { from: 'addStockToProduct' });
    }
  }, [user, addToast, onError]);

  const updateMasterProduct = useCallback(async (data: MasterProduct) => {
    try {
        await productService.manageMasterProduct({ product: data, action: 'update' });
        addToast(`Product catalog updated for ${data.product}.`, 'success');
    } catch (e) { if (e instanceof Error) onError(e, { from: 'updateMasterProduct', data }); }
  }, [onError, addToast]);

  const deleteMasterProduct = useCallback(async (upc: string) => {
    const productToDelete = state.productCatalog.find(p => p.upc === upc);
    if (!productToDelete) {
      addToast('Product not found.', 'error');
      return;
    }

    const productSummary = state.productSummaries.find(s => s.id === upc);
    if (productSummary && productSummary.totalQuantity > 0) {
      addToast('Cannot delete product with existing inventory. Please log exits for all stock first.', 'error');
      return;
    }

    try {
      await productService.manageMasterProduct({ product: productToDelete, action: 'delete' });
      addToast('Product removed from catalog.', 'info');
    } catch (e) {
      if (e instanceof Error) onError(e, { from: 'deleteMasterProduct', upc });
    }
  }, [state.productCatalog, state.productSummaries, addToast, onError]);

  const linkUpcToProduct = useCallback(async (newUpc: string, existingProduct: MasterProduct, unitsPerBox: number) => {
      try {
          await productService.linkUpcToMasterProduct(newUpc, existingProduct, unitsPerBox);
          addToast(`UPC ${newUpc} successfully linked to ${existingProduct.product}.`, 'success');
      } catch (e) {
          if (e instanceof Error) onError(e, { from: 'linkUpcToProduct' });
          throw e;
      }
  }, [onError, addToast]);

  const askStaxio = useCallback(async (prompt: string): Promise<string> => {
    try {
      if (prompt === "Forecast Demand") return await gemini.getAiDemandForecast(state.activityLog);
      const contextData = { productCatalog: state.productCatalog, productSummaries: state.productSummaries, activityLog: state.activityLog.slice(0, 10) };
      return await gemini.getAiInsight(prompt, contextData);
    } catch (e) {
      if (e instanceof Error) onError(e, { from: 'askStaxio', prompt });
      throw e;
    }
  }, [state.productCatalog, state.productSummaries, state.activityLog, onError]);
  
  const confirmMultiExit = useCallback(async (products: AggregatedProduct[], exitData: { [inventoryItemId: string]: number }, notes: string) => {
    if (!user || Object.keys(exitData).length === 0) return;
    try {
      await shipmentService.logProductExits({ products, exitData, notes, user });
      addToast(`Logged exits for ${Object.keys(exitData).length} item(s).`, 'success');
    } catch (e) { if (e instanceof Error) onError(e, { from: 'confirmMultiExit' }); }
  }, [onError, user, addToast]);
  
  const createInvoice = useCallback(async (fileName: string, items: Omit<InvoiceItem, 'status'>[]): Promise<Invoice | null> => {
      if (!user) return null;
      try {
          const newInvoice = await invoiceService.createInvoiceRecord(fileName, items, user);
          addToast("Invoice record created.", 'success');
          return newInvoice;
      } catch (e) { if (e instanceof Error) onError(e, { from: 'createInvoice' }); return null; }
  }, [user, onError, addToast]);

  const startReconciliation = useCallback(async (invoiceId: string) => {
    if (!user) return;
    try { await invoiceService.updateInvoiceStatus(invoiceId, 'in_progress', user); }
    catch (e) { if (e instanceof Error) onError(e, { from: 'startReconciliation' }); }
  }, [user, onError]);
  
  const saveInvoiceResolution = useCallback(async (invoiceId: string, items: InvoiceItem[]) => {
      if (!user) return;
      try { await invoiceService.saveInvoiceResolution(invoiceId, items); }
      catch(e) { if (e instanceof Error) onError(e, { from: 'saveInvoiceResolution' }); }
  }, [user, onError]);

  const createInventoryFromReconciliation = useCallback(async (pallets: Pallet[], invoiceId: string, result: any): Promise<InventoryItem[]> => {
      if (!user) return [];
      try {
          return await invoiceService.createInventoryFromReconciliation(pallets, state.productCatalog, invoiceId, result, user);
      } catch (e) {
          if (e instanceof Error) onError(e, { from: 'createInventoryFromReconciliation' });
          return [];
      }
  }, [user, state.productCatalog, onError]);

  const transferLocationContents = useCallback(async (from: PalletLocation, to: PalletLocation) => {
    if(!user) return;
    try {
      await shipmentService.transferLocationContents(from, to, user);
      addToast('Location contents transferred.', 'success');
    } catch (e) { if (e instanceof Error) onError(e, { from: 'transferLocationContents' }); }
  }, [user, addToast, onError]);

  const uploadAndSendFile = useCallback(async (file: File, roomId: string) => {
    if (!user) return;
    try {
      const attachment = await chatService.uploadFileForChat(file, roomId);
      await chatService.sendMessage(roomId, { text: '', userId: user.uid, userName: user.name, userPicture: user.picture || '', type: 'file', attachment });
    } catch (e) { if (e instanceof Error) onError(e, { from: 'uploadAndSendFile' }); }
  }, [user, onError]);

  const addFileResponseToActionRequest = useCallback(async (file: File, roomId: string, messageId: string) => {
    if (!user) return;
    try {
        const attachment = await chatService.uploadFileForChat(file, roomId);
        await chatService.addResponseToActionRequest(roomId, messageId, { attachment, userId: user.uid, userName: user.name });
        addToast("File response sent.", "success");
    } catch (e) { if (e instanceof Error) onError(e, { from: 'addFileResponseToActionRequest' }); }
  }, [user, addToast, onError]);

  const notifications = useMemo((): AppNotification[] => {
      if (!user) return [];
      const notifs: AppNotification[] = [];
      const summaryMap = new Map(state.productSummaries.map(s => [s.id, s.totalQuantity]));
      state.productCatalog.forEach(p => {
          if (p.lowStockThreshold && (summaryMap.get(p.upc) || 0) <= p.lowStockThreshold && (summaryMap.get(p.upc) || 0) > 0) {
              notifs.push({ type: 'lowStock', id: p.upc, product: { ...p, quantity: summaryMap.get(p.upc) || 0 }});
          }
      });
      let unreadCount = 0;
      let mostRecentUnreadRoom: ChatRoom | null = null;
      state.userChatRooms.forEach(room => {
          const lastRead = user.lastReadTimestamps?.[room.id];
          if (room.lastMessageTimestamp && (!lastRead || new Date(room.lastMessageTimestamp) > new Date(lastRead)) && room.lastMessageSenderId !== user.uid) {
              unreadCount++;
              if (!mostRecentUnreadRoom || room.lastMessageTimestamp > mostRecentUnreadRoom.lastMessageTimestamp!) mostRecentUnreadRoom = room;
          }
      });
      if (unreadCount > 0 && mostRecentUnreadRoom) notifs.push({ type: 'chatSummary', id: 'chat-summary', count: unreadCount, mostRecentRoom: mostRecentUnreadRoom });
      return notifs;
  }, [state.productCatalog, state.productSummaries, state.userChatRooms, user]);

  const unreadChatRooms = useMemo((): Set<string> => {
      if (!user) return new Set();
      const unread = new Set<string>();
      state.userChatRooms.forEach(room => {
          const lastRead = user.lastReadTimestamps?.[room.id];
          if (room.lastMessageTimestamp && (!lastRead || new Date(room.lastMessageTimestamp) > new Date(lastRead)) && room.lastMessageSenderId !== user.uid) {
              unread.add(room.id);
          }
      });
      return unread;
  }, [state.userChatRooms, user]);

  const recentActivity = useMemo(() => state.activityLog.slice(0, 5), [state.activityLog]);
  
  const getDashboardActions = useCallback(async () => {
    try {
        const actions = await gemini.getDashboardActions({ notifications, recentActivity });
        setState(prev => ({ ...prev, dashboardActions: actions }));
    } catch (e) {
        if (e instanceof Error) onError(e, { from: 'getDashboardActions' });
    }
  }, [notifications, recentActivity, onError]);

  const value: WorkspaceContextType = {
    ...state,
    isOnline,
    saveNewShipment,
    updateItemLocation,
    saveMasterProduct,
    addStockToProduct,
    updateMasterProduct,
    deleteMasterProduct,
    askStaxio,
    confirmMultiExit,
    startDirectMessage,
    markRoomAsRead,
    getAggregatedProduct,
    createInvoice,
    startReconciliation,
    saveInvoiceResolution,
    createInventoryFromReconciliation,
    assignLocationToItems,
    transferLocationContents,
    getActivityLogByDateRange: workspaceService.getActivityLogByDateRange,
    getAllInventoryItems: inventoryService.getAllInventoryItems,
    analyzeProductImage: gemini.analyzeProductImage,
    batchCreateMasterProducts,
    linkUpcToProduct,
    getAiStorageSuggestion: () => gemini.getAiStorageSuggestion(state.warehouseLayouts, state.locationSummaries, {}),
    getQuickRequestsForRoom: gemini.getAiQuickRequests,
    getDashboardActions,
    uploadAndSendFile,
    addFileResponseToActionRequest,
    notifications,
    unreadChatRooms,
    recentActivity,
    saveLayouts,
  };

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
};

export const useWorkspace = (): WorkspaceContextType => {
  const context = useContext(WorkspaceContext);
  if (context === undefined) { throw new Error('useWorkspace must be used within a WorkspaceProvider'); }
  return context;
};
