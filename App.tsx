import React, { useState, useCallback, useEffect, lazy, Suspense } from 'react';
import ReactGA from 'react-ga4';
import { useAuth } from './contexts/AuthContext';
import { useWorkspace } from './contexts/WorkspaceContext';
import { useUI } from './contexts/UIContext';
import { useModal } from './contexts/ModalContext';
import { useLanguage } from './contexts/LanguageContext';
import { type MasterProduct, type InventoryItem, type AggregatedProduct, type Shipment, type ReconciliationItem, ShipmentType, PalletLocation, MultiScanItem, ExtractedProduct } from './types';
import { MANUAL_ENTRY_PLACEHOLDER } from './constants';

import { WarehouseMapView } from './components/WarehouseMapView';
import { EntryExitLogView } from './components/EntryExitLogView';
import { Spinner } from './components/Spinner';
import { Header } from './components/Header';
import { BarcodeIcon, ArrowDownTrayIcon, ClipboardDocumentCheckIcon, PencilIcon, ArrowUpTrayIcon, ExclamationTriangleIcon } from './components/Icons';
import { LoginPage } from './pages/LoginPage';
import { EditProductModal } from './components/EditProductModal';
import { InventoryDetailModal } from './components/InventoryDetailModal';
import { BarcodeResultModal } from './components/BarcodeResultModal';
import { DefineProductModal } from './components/DefineProductModal';
import { LogExitModal } from './components/LogExitModal';
import { DashboardView } from './components/DashboardView';
import { EditMasterProductModal } from './components/EditMasterProductModal';
import { ProductCatalogView } from './components/ProductCatalogView';
import { SearchResultsView } from './components/SearchResultsView';
import { AskStaxioModal } from './components/AskStaxioModal';
import { Toaster } from './components/Toaster';
import { MultiExitSummaryModal } from './components/MultiExitSummaryModal';
import { MultiAddSummaryModal } from './components/MultiAddSummaryModal';
import { QuantityPromptModal } from './components/QuantityPromptModal';
import { SetupProfileModal } from './components/SetupProfileModal';
import { InvoiceHistoryView } from './components/InvoiceHistoryView';
import { InvoiceDetailModal } from './components/InvoiceDetailModal';
import { ReconciliationSummaryModal } from './components/ReconciliationSummaryModal';
import { TransferShipmentModal } from './components/TransferShipmentModal';
import { ManualBarcodeEntryModal } from './components/ManualBarcodeEntryModal';
import { SideNav } from './components/SideNav';
import { SettingsView } from './components/SettingsView';
import { MessagesView } from './components/MessagesView';
import { LinkUPCModal } from './components/LinkUPCModal';
import { LinkUPCView } from './components/LinkUPCView';
import { PalletPutAwayModal } from './components/PalletPutAwayModal';
import { LocationPickerModal } from './components/LocationPickerModal';
import { ResumeSessionModal } from './components/ResumeSessionModal';
import { PhysicalScannerView } from './components/PhysicalScannerView';
import { ScanInView } from './components/ScanInView';
import { ResolveLinkModal } from './components/ResolveLinkModal';
import { ProductStagingView } from './components/ProductStagingView';
import { BarcodeScannerModal } from './components/BarcodeScannerModal';
import { DefineFromInvoiceModal } from './components/DefineFromInvoiceModal';
import { startRecording } from './services/recordingService';
import { AddStockModal } from './components/AddStockModal';
import { BulkImportModal } from './components/BulkImportModal';

// Static imports for better stability and reliability
import AdminPanel from './components/AdminPanel';
import ReportsView from './components/ReportsView';
import InvoiceReconciliationView from './components/InvoiceReconciliationView';


const App: React.FC = () => {
  const { user, completeProfileSetup, isProfileSetupRequired, isLoading: isAuthLoading } = useAuth();
  const { t } = useLanguage();
  const { 
    isLoading: isWorkspaceLoading,
    isOnline,
    warehouseLayouts,
    deleteMasterProduct,
    confirmMultiExit,
    saveNewShipment,
    askStaxio,
    getAggregatedProduct,
    transferLocationContents,
    updateMasterProduct,
    saveMasterProduct,
    updateItemLocation,
    addStockToProduct,
  } = useWorkspace();

  const { mainView, setMainView, view, setView, setUIState } = useUI();
  const { modals, openModal, closeModal, ...modalData } = useModal();

  const [isMobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    startRecording();
    if (process.env.GA_MEASUREMENT_ID) {
      ReactGA.initialize(process.env.GA_MEASUREMENT_ID);
    }
  }, []);

  // Track page views for analytics
  useEffect(() => {
    if (process.env.GA_MEASUREMENT_ID) {
        const path = `/${mainView}/${view}`;
        ReactGA.send({ hitType: "pageview", page: path, title: `${mainView} - ${view}` });
    }
  }, [mainView, view]);

  const handleBarcodeScanned = useCallback(async (barcode: string) => {
    setView('shipmentList'); // Go back to main view immediately
    const foundItem = await getAggregatedProduct(barcode);
    openModal('barcodeResult', {
        scannedBarcode: barcode,
        barcodeSearchResult: foundItem,
    });
  }, [getAggregatedProduct, openModal, setView]);
  
  const handleDefineProductAndPromptQuantity = useCallback(async (productData: MasterProduct, fromView: any) => {
      const newProduct = await saveMasterProduct(productData);
      if (newProduct) {
        closeModal('defineProduct');
        const tempProduct: AggregatedProduct = {
          ...newProduct,
          totalQuantity: 0,
          instances: [],
          imageUrl: newProduct.imageUrl || MANUAL_ENTRY_PLACEHOLDER
        };
        
        const onConfirmFromScanner = modalData.onProductDefined;
        
        if (onConfirmFromScanner) {
            // For the "Scan In" flow, we add directly using unitsPerBox. For other flows, we prompt.
            if (fromView === 'scanToAdd') {
                onConfirmFromScanner(tempProduct, productData.unitsPerBox || 1);
            } else {
                 openModal('quantityPrompt', { 
                    itemForQuantityPrompt: { 
                      product: tempProduct, 
                      fromView,
                      onConfirm: (quantity) => {
                        onConfirmFromScanner(tempProduct, quantity);
                      }
                    } 
                });
            }
        }
      }
  }, [saveMasterProduct, closeModal, openModal, modalData.onProductDefined]);
  
  const handleSearch = (query: string) => {
    openModal('search', { searchQuery: query });
  };

  const handleViewProductDetails = (upc: string) => {
    closeModal('search'); // Close search if open
    openModal('inventoryDetail', { productUpcForDetails: upc });
  };

  const handleEditMasterProduct = (product: MasterProduct | null) => {
    openModal('editMasterProduct', { masterProductToEdit: product, isCreating: !product });
  };
  
  const handleEditItem = (item: InventoryItem) => {
    openModal('editProduct', { itemToEdit: item });
  };

  const handleLogExitItem = (item: AggregatedProduct) => {
    openModal('logExit', { itemToLogExit: item });
  };
  
  const handleAddStock = (item: AggregatedProduct) => {
    openModal('addStock', { itemToAddStock: item });
  };

  const handleDefineBarcode = (barcode: string) => {
    closeModal('barcodeResult');
    openModal('defineProduct', { barcodeToDefine: barcode, modalOriginView: view });
  };

  const handleLogExitFromBarcode = (result: AggregatedProduct) => {
    closeModal('barcodeResult');
    openModal('logExit', { itemToLogExit: result });
  };

  const handleLookupClick = () => {
    openModal('manualBarcodeEntry', { onBarcodeScanned: handleBarcodeScanned });
  };

  const handleBulkImportComplete = useCallback((products: ExtractedProduct[]) => {
      closeModal('bulkImport');
      // Atomically set the main view and the state for that view
      setUIState(prev => ({
          ...prev,
          mainView: 'productStaging',
          view: 'shipmentList', // Reset sub-view
          viewState: {
              ...prev.viewState,
              productStaging: { stagedProducts: products }
          }
      }));
  }, [closeModal, setUIState]);

  const renderMainView = () => {
    const componentMap: Record<string, React.ReactNode> = {
      dashboard: <DashboardView onViewDetails={handleViewProductDetails} />,
      productStaging: <ProductStagingView />,
      messages: <MessagesView />,
      list: <ProductCatalogView 
        onViewDetails={handleViewProductDetails}
        onEditMasterProduct={handleEditMasterProduct}
        onDeleteMasterProduct={deleteMasterProduct}
      />,
      map: <WarehouseMapView onViewDetails={handleViewProductDetails} />,
      entryExit: <EntryExitLogView onViewDetails={handleViewProductDetails} />,
      invoices: <InvoiceHistoryView />,
      linkUpc: <LinkUPCView />,
      admin: <AdminPanel />,
      reports: <ReportsView />,
      settings: <SettingsView />,
    };

    return componentMap[mainView] || componentMap.dashboard;
  }
  
  const renderView = () => {
    switch (view) {
      case 'multiScan': // Scan to log exits
        return <PhysicalScannerView 
          key="exit"
          title={t('header.scanOut')}
          onCancel={() => setView('shipmentList')} 
          getScanResult={(barcode) => getAggregatedProduct(barcode)}
          onFinish={(items) => openModal('multiExitSummary', { items })} 
        />;
      case 'scanToAdd': // Scan to add inventory
        return <ScanInView
          title={t('header.scanIn')}
          onCancel={() => setView('shipmentList')} 
          getScanResult={(barcode) => getAggregatedProduct(barcode)}
          onFinish={(items) => openModal('multiAddSummary', { items })}
        />;
      case 'invoiceReconciliation':
        return <InvoiceReconciliationView 
            onCancel={() => {
                localStorage.removeItem('staxio-reconciliation-session');
                setMainView('invoices');
                setUIState({ activeInvoice: null, reconciliationSession: null });
            }} 
            onFinish={(newInventoryItems, result) => {
                localStorage.removeItem('staxio-reconciliation-session');
                
                const unlocatedItems = newInventoryItems.filter(item => !item.location);
                
                openModal('reconciliationSummary', {
                    reconciliationResult: result,
                    unlocatedItems: unlocatedItems
                });
                
                setMainView('invoices');
                setView('shipmentList');
                setUIState({ 
                    reconciliationSession: null,
                    activeInvoice: null 
                });
            }}
        />;
      case 'shipmentList':
      default:
        return renderMainView();
    }
  };
  
  const renderDesktopActions = () => (
    <div className="flex items-center gap-2">
        <button onClick={() => handleEditMasterProduct(null)} className="px-3 py-2 text-sm font-semibold text-white bg-primary-600 rounded-lg shadow-sm hover:bg-primary-700 transition-colors flex items-center gap-2">
            <PencilIcon className="h-4 w-4" />
            <span className="hidden lg:inline">{t('header.addProduct')}</span>
        </button>
        <button onClick={handleLookupClick} className="px-3 py-2 text-sm font-semibold text-primary-700 dark:text-primary-300 bg-primary-100 dark:bg-primary-900/50 rounded-lg hover:bg-primary-200 dark:hover:bg-primary-800/70 transition-colors flex items-center gap-2">
            <BarcodeIcon className="h-4 w-4" />
            <span className="hidden lg:inline">{t('header.lookup')}</span>
        </button>
         <button onClick={() => setView('scanToAdd')} className="px-3 py-2 text-sm font-semibold text-primary-700 dark:text-primary-300 bg-primary-100 dark:bg-primary-900/50 rounded-lg hover:bg-primary-200 dark:hover:bg-primary-800/70 transition-colors flex items-center gap-2">
            <ArrowDownTrayIcon className="h-4 w-4" />
            <span className="hidden lg:inline">{t('header.scanIn')}</span>
        </button>
         <button onClick={() => setView('multiScan')} className="px-3 py-2 text-sm font-semibold text-primary-700 dark:text-primary-300 bg-primary-100 dark:bg-primary-900/50 rounded-lg hover:bg-primary-200 dark:hover:bg-primary-800/70 transition-colors flex items-center gap-2">
            <ArrowUpTrayIcon className="h-4 w-4" />
            <span className="hidden lg:inline">{t('header.scanOut')}</span>
        </button>
        <button onClick={() => setMainView('invoices')} className="px-3 py-2 text-sm font-semibold text-primary-700 dark:text-primary-300 bg-primary-100 dark:bg-primary-900/50 rounded-lg hover:bg-primary-200 dark:hover:bg-primary-800/70 transition-colors flex items-center gap-2">
            <ClipboardDocumentCheckIcon className="h-4 w-4" />
            <span className="hidden lg:inline">{t('nav.invoices')}</span>
        </button>
    </div>
  );

  if (isAuthLoading || (user && isWorkspaceLoading)) {
    return <div className="fixed inset-0 bg-gray-100 dark:bg-gray-900 flex items-center justify-center z-50"><Spinner /></div>;
  }

  if (isProfileSetupRequired) {
    return <SetupProfileModal onSubmit={completeProfileSetup} />;
  }

  if (!user) {
    return <LoginPage />;
  }
  
  return (
    <div className="min-h-screen h-screen flex text-gray-800 dark:text-gray-200 bg-gray-100 dark:bg-gray-900 text-base overflow-hidden">
      <Toaster />
      <SideNav isMobileNavOpen={isMobileNavOpen} setMobileNavOpen={setMobileNavOpen} />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        {mainView !== 'messages' && (
          <Header onSearch={handleSearch} onMobileNavToggle={() => setMobileNavOpen(true)}>
            {view === 'shipmentList' && renderDesktopActions()}
          </Header>
        )}
        
        <main className="flex-grow flex flex-col items-center justify-start relative overflow-y-auto">
          {renderView()}
        </main>
      </div>
      
      {!isOnline && (
        <div className="fixed bottom-0 left-0 right-0 bg-red-600 text-white text-center py-2 text-sm font-semibold z-50 flex items-center justify-center gap-2">
          <ExclamationTriangleIcon className="w-5 h-5" />
          You are currently offline. Some features may be unavailable.
        </div>
      )}

      {/* Modals are rendered here, their state managed by ModalContext */}
      <EditProductModal isOpen={modals.editProduct} onClose={() => closeModal('editProduct')} onSubmit={(data: { itemId: string; location?: PalletLocation; itemData: Partial<Omit<InventoryItem, 'id' | 'price'>>; }) => { updateItemLocation(data.itemId, data.location); closeModal('editProduct'); }} itemToEdit={modalData.itemToEdit} warehouses={warehouseLayouts} />
      <InventoryDetailModal isOpen={modals.inventoryDetail} onClose={() => closeModal('inventoryDetail')} productUpc={modalData.productUpcForDetails} onEditItem={handleEditItem} onLogExit={handleLogExitItem} onEditMasterProduct={handleEditMasterProduct} onAddStock={handleAddStock} />
      <BarcodeResultModal isOpen={modals.barcodeResult} onClose={() => closeModal('barcodeResult')} barcode={modalData.scannedBarcode} result={modalData.barcodeSearchResult} onDefine={handleDefineBarcode} onLogExit={handleLogExitFromBarcode} />
      <DefineProductModal isOpen={modals.defineProduct} onClose={() => closeModal('defineProduct')} barcode={modalData.barcodeToDefine} fromView={modalData.modalOriginView || 'multiScan'} onSubmit={handleDefineProductAndPromptQuantity}/>
      <EditMasterProductModal
        isOpen={modals.editMasterProduct}
        onClose={() => closeModal('editMasterProduct')}
        onSubmit={async (data) => {
          if (modalData.isCreating) {
            await saveMasterProduct(data);
          } else {
            await updateMasterProduct(data);
          }
          closeModal('editMasterProduct');
        }}
        productToEdit={modalData.masterProductToEdit}
        isCreating={modalData.isCreating}
      />
      <LogExitModal isOpen={modals.logExit} onClose={() => closeModal('logExit')} onSubmit={(product, quantities, notes) => { confirmMultiExit([product], quantities, notes); closeModal('logExit'); }} itemToLog={modalData.itemToLogExit} />
      <MultiExitSummaryModal isOpen={modals.multiExitSummary} onClose={() => closeModal('multiExitSummary')} onSubmit={(products, quantities, notes) => { confirmMultiExit(products, quantities, notes); closeModal('multiExitSummary'); }} items={modalData.items || []} />
      <MultiAddSummaryModal isOpen={modals.multiAddSummary} onClose={() => closeModal('multiAddSummary')} onSubmit={(data) => { saveNewShipment(data); closeModal('multiAddSummary'); }} items={modalData.items || []} defaultName={`Physical Scan - ${new Date().toLocaleDateString()}`} warehouses={warehouseLayouts}/>
      <QuantityPromptModal isOpen={modals.quantityPrompt} onClose={() => closeModal('quantityPrompt')} promptData={modalData.itemForQuantityPrompt} />
      <AskStaxioModal isOpen={modals.askStaxio} onClose={() => closeModal('askStaxio')} onAsk={askStaxio} />
      <SearchResultsView isOpen={modals.search} onClose={() => closeModal('search')} query={modalData.searchQuery || ''} onViewDetails={handleViewProductDetails} />
      <ResumeSessionModal
        isOpen={modals.resumeSession}
        onClose={() => {
            closeModal('resumeSession');
            setUIState({ sessionToResume: null });
        }}
      />
      <ReconciliationSummaryModal 
        isOpen={modals.reconciliationSummary} 
        onClose={() => {
            const items = modalData.unlocatedItems;
            const shouldOpenPutAway = !!(items && items.length > 0);
            closeModal('reconciliationSummary');
            if (shouldOpenPutAway) {
                openModal('palletPutAway', { unlocatedItems: items });
            }
        }} 
        result={modalData.reconciliationResult} 
      />
      <InvoiceDetailModal 
        isOpen={modals.invoiceDetail} 
        onClose={() => closeModal('invoiceDetail')} 
        invoice={modalData.activeInvoice}
      />
      <TransferShipmentModal 
        isOpen={modals.transferShipment}
        onClose={() => closeModal('transferShipment')}
        location={modalData.locationToTransfer}
        warehouses={warehouseLayouts}
        onSubmit={(from, to) => {
            transferLocationContents(from, to);
            closeModal('transferShipment');
        }}
      />
      <ManualBarcodeEntryModal 
        isOpen={modals.manualBarcodeEntry}
        onClose={() => closeModal('manualBarcodeEntry')}
        onSubmit={(barcode) => {
            closeModal('manualBarcodeEntry');
            if (modalData.onBarcodeScanned) {
                modalData.onBarcodeScanned(barcode);
            }
        }}
      />
      <LinkUPCModal
        isOpen={modals.linkUPC}
        onClose={() => closeModal('linkUPC')}
        data={modalData.linkUPCData}
      />
      <ResolveLinkModal
        isOpen={modals.resolveLink}
        onClose={() => closeModal('resolveLink')}
        data={modalData.resolveLinkData}
      />
      <PalletPutAwayModal
        isOpen={modals.palletPutAway}
        onClose={() => {
           closeModal('palletPutAway');
        }}
      />
      <LocationPickerModal
        isOpen={modals.locationPicker}
        onClose={() => closeModal('locationPicker')}
      />
      <BarcodeScannerModal
        isOpen={modals.barcodeScanner}
        onClose={() => closeModal('barcodeScanner')}
        onScan={(barcode) => {
          if (modalData.onBarcodeScanned) {
            modalData.onBarcodeScanned(barcode);
          }
        }}
      />
      <DefineFromInvoiceModal
        isOpen={modals.defineFromInvoice}
        onClose={() => closeModal('defineFromInvoice')}
      />
       <AddStockModal
            isOpen={modals.addStock}
            onClose={() => closeModal('addStock')}
            itemToAddStock={modalData.itemToAddStock}
            onSubmit={(product, quantity, notes) => {
                addStockToProduct(product, quantity, notes);
                closeModal('addStock');
            }}
        />
        <BulkImportModal 
            isOpen={modals.bulkImport}
            onClose={() => closeModal('bulkImport')}
            onComplete={handleBulkImportComplete}
        />
    </div>
  );
};

export default App;