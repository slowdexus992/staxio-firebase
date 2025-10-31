import React, { createContext, useState, useContext, ReactNode, useCallback } from 'react';
import {
  type AggregatedProduct,
  type MasterProduct,
  type InventoryItem,
  type MultiScanItem,
  type ReconciliationItem,
  type Invoice,
  type InvoiceItem,
  type LinkUPCData,
  type ResolveLinkData,
  type PalletLocation,
  type ReconciliationSessionState
} from '../types';

type ViewState = 'shipmentList' | 'barcodeScanner' | 'multiScan' | 'scanToAdd' | 'invoiceReconciliation';
export type ModalName = 'editProduct' | 'inventoryDetail' | 'barcodeResult' | 'defineProduct' | 'logExit' | 'editMasterProduct' | 'multiExitSummary' | 'multiAddSummary' | 'quantityPrompt' | 'askStaxio' | 'search' | 'reconciliationSummary' | 'invoiceDetail' | 'transferShipment' | 'manualBarcodeEntry' | 'linkUPC' | 'palletPutAway' | 'locationPicker' | 'resumeSession' | 'resolveLink' | 'barcodeScanner' | 'defineFromInvoice' | 'addStock' | 'bulkImport';
type PromptableProduct = (MasterProduct | AggregatedProduct) & {
    imageUrl?: string;
};

interface ModalState {
  editProduct: boolean;
  inventoryDetail: boolean;
  barcodeResult: boolean;
  defineProduct: boolean;
  logExit: boolean;
  editMasterProduct: boolean;
  multiExitSummary: boolean;
  multiAddSummary: boolean;
  quantityPrompt: boolean;
  askStaxio: boolean;
  search: boolean;
  reconciliationSummary: boolean;
  invoiceDetail: boolean;
  transferShipment: boolean;
  manualBarcodeEntry: boolean;
  linkUPC: boolean;
  palletPutAway: boolean;
  locationPicker: boolean;
  resumeSession: boolean;
  resolveLink: boolean;
  barcodeScanner: boolean;
  defineFromInvoice: boolean;
  addStock: boolean;
  bulkImport: boolean;
}

interface ModalDataContext {
    itemToEdit: InventoryItem | null;
    productUpcForDetails: string | null;
    barcodeSearchResult: AggregatedProduct | null;
    scannedBarcode: string | null;
    barcodeToDefine: string | null;
    onProductDefined: ((item: AggregatedProduct, quantity: number) => void) | null;
    onBarcodeScanned: ((barcode: string) => void) | null;
    itemToLogExit: AggregatedProduct | null;
    itemToAddStock: AggregatedProduct | null;
    masterProductToEdit: Partial<MasterProduct> | null;
    isCreating?: boolean;
    unlinkedProductIdToDefine: string | null;
    locationToTransfer: PalletLocation | null;
    itemForQuantityPrompt: { product: PromptableProduct, fromView: string, onConfirm?: (quantity: number) => void } | null,
    searchQuery: string | null;
    items: MultiScanItem[] | null;
    itemsToDefine: InvoiceItem[] | null;
    reconciliationResult: { matched: ReconciliationItem[]; missing: ReconciliationItem[]; extra: ReconciliationItem[]; } | null;
    unlocatedItems: InventoryItem[] | null;
    activeInvoice: Invoice | null;
    linkUPCData: LinkUPCData | null;
    resolveLinkData: ResolveLinkData | null;
    locationPickerCallback: ((location: PalletLocation) => void) | null;
    sessionToResume: ReconciliationSessionState | null;
    modalOriginView: ViewState | null;
}

const initialModals: ModalState = {
    editProduct: false, inventoryDetail: false,
    barcodeResult: false, defineProduct: false, logExit: false,
    editMasterProduct: false, multiExitSummary: false, multiAddSummary: false,
    quantityPrompt: false, askStaxio: false, search: false,
    reconciliationSummary: false, invoiceDetail: false, transferShipment: false,
    manualBarcodeEntry: false, linkUPC: false, palletPutAway: false, locationPicker: false,
    resumeSession: false, resolveLink: false,
    barcodeScanner: false, defineFromInvoice: false, addStock: false,
    bulkImport: false,
};

const initialModalData: ModalDataContext = {
    itemToEdit: null,
    productUpcForDetails: null,
    barcodeSearchResult: null,
    scannedBarcode: null,
    barcodeToDefine: null,
    onProductDefined: null,
    onBarcodeScanned: null,
    itemToLogExit: null,
    itemToAddStock: null,
    masterProductToEdit: null,
    isCreating: false,
    unlinkedProductIdToDefine: null,
    locationToTransfer: null,
    itemForQuantityPrompt: null,
    searchQuery: null,
    items: null,
    itemsToDefine: null,
    reconciliationResult: null,
    unlocatedItems: null,
    activeInvoice: null,
    linkUPCData: null,
    resolveLinkData: null,
    locationPickerCallback: null,
    sessionToResume: null,
    modalOriginView: null,
};

interface ModalContextType extends ModalDataContext {
    modals: ModalState;
    openModal: <T extends ModalName>(modalName: T, data?: Partial<ModalDataContext>) => void;
    closeModal: (modalName: ModalName) => void;
}

const ModalContext = createContext<ModalContextType | undefined>(undefined);

export const ModalProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [modals, setModals] = useState<ModalState>(initialModals);
    const [modalData, setModalData] = useState<ModalDataContext>(initialModalData);
    
    const openModal = useCallback(<T extends ModalName>(modalName: T, data?: Partial<ModalDataContext>) => {
        if (data) {
            setModalData(prevData => ({ ...prevData, ...data }));
        }
        setModals(prevModals => ({ ...prevModals, [modalName]: true }));
    }, []);
    
    const closeModal = useCallback((modalName: ModalName) => {
        setModals(prevModals => ({ ...prevModals, [modalName]: false }));
        // Optional: Reset specific modal data on close to avoid stale data
        switch (modalName) {
            case 'editProduct': setModalData(d => ({ ...d, itemToEdit: null })); break;
            case 'inventoryDetail': setModalData(d => ({ ...d, productUpcForDetails: null })); break;
            case 'barcodeResult': setModalData(d => ({...d, scannedBarcode: null, barcodeSearchResult: null })); break;
            case 'editMasterProduct': setModalData(d => ({ ...d, masterProductToEdit: null, isCreating: false })); break;
            case 'defineFromInvoice': setModalData(d => ({...d, itemsToDefine: null})); break;
            case 'addStock': setModalData(d => ({ ...d, itemToAddStock: null })); break;
            // Add other cases as needed to clean up modal data
        }
    }, []);

    const value: ModalContextType = {
        modals,
        ...modalData,
        openModal,
        closeModal
    };

    return <ModalContext.Provider value={value}>{children}</ModalContext.Provider>;
};

export const useModal = (): ModalContextType => {
    const context = useContext(ModalContext);
    if (context === undefined) {
        throw new Error('useModal must be used within a ModalProvider');
    }
    return context;
};