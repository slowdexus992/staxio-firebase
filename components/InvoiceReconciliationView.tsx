
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { type ReconciliationItem, type Invoice, type Pallet, type MasterProduct, type Shipment, ReconciliationSessionState, InventoryItem } from '../types';
import { useWorkspace } from '../contexts/WorkspaceContext';
import { useToast } from '../contexts/ToastContext';
import { useUI } from '../contexts/UIContext';
import { useModal } from '../contexts/ModalContext';
import { useAuth } from '../contexts/AuthContext';
import * as gemini from '../services/geminiService';
import * as invoiceService from '../services/invoiceService';
import { Spinner } from './Spinner';
import { PlusIcon, BarcodeIcon, SearchIcon, BoxIcon, CheckCircleIcon, LinkIcon, UploadIcon, DocumentTextIcon, XCircleIcon, XIcon } from './Icons';

interface InvoiceReconciliationViewProps {
  onCancel: () => void;
  onFinish: (createdInventoryItems: InventoryItem[], result: { matched: ReconciliationItem[], missing: ReconciliationItem[], extra: ReconciliationItem[] }) => void;
}

const FileUploadView: React.FC<{
  onInvoiceCreated: (invoice: Invoice) => void;
  onCancel: () => void;
}> = ({ onInvoiceCreated, onCancel }) => {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [fileToUpload, setFileToUpload] = useState<File | null>(null);

  const handleFileSelect = (files: FileList | null) => {
    const file = files?.[0];
    if (file) {
      if (file.size > 4 * 1024 * 1024) { // 4MB limit
        setUploadError("File size cannot exceed 4MB.");
        return;
      }
      setUploadError(null);
      setFileToUpload(file);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.classList.add('border-primary-500', 'bg-gray-50', 'dark:bg-gray-700/50');
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.classList.remove('border-primary-500', 'bg-gray-50', 'dark:bg-gray-700/50');
  };
  
  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.classList.remove('border-primary-500', 'bg-gray-50', 'dark:bg-gray-700/50');
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileSelect(e.dataTransfer.files);
      e.dataTransfer.clearData();
    }
  };

  const handleAnalyzeAndStart = async () => {
    if (!fileToUpload || !user) return;
    setIsUploading(true);
    setUploadError(null);
    try {
      const reader = new FileReader();
      reader.readAsDataURL(fileToUpload);
      reader.onload = async (event) => {
        try {
            const fileDataUrl = event.target?.result as string;
            const base64Data = fileDataUrl.split(',')[1];
            
            addToast('AI is analyzing your invoice...', 'info');
            const items = await gemini.analyzeInvoice({ mimeType: fileToUpload.type, data: base64Data });
            addToast(`AI extracted ${items.length} items from the invoice.`, 'success');

            const newInvoice = await invoiceService.createInvoiceRecord(fileToUpload.name, items, user);
            onInvoiceCreated(newInvoice);
        } catch(e) {
            const message = e instanceof Error ? e.message : "An unknown error occurred during invoice analysis.";
            setUploadError(message);
            addToast(message, 'error');
            setIsUploading(false);
        }
      };
      reader.onerror = () => {
        setIsUploading(false);
        throw new Error("Failed to read the file.");
      }
    } catch(e) {
      const message = e instanceof Error ? e.message : "An unknown error occurred.";
      setUploadError(message);
      addToast(message, 'error');
      setIsUploading(false);
    }
  };

  return (
    <div className="w-full h-full flex flex-col bg-gray-100 dark:bg-gray-900 overflow-hidden">
      <header className="flex-shrink-0 bg-white dark:bg-gray-800 p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
        <div><h1 className="text-2xl font-bold">Invoice Reconciliation</h1></div>
        <button onClick={onCancel} className="px-4 py-2 rounded-lg font-semibold hover:bg-gray-100 dark:hover:bg-gray-700">Cancel</button>
      </header>
      <main className="flex-grow flex items-center justify-center p-4">
        <div className="w-full max-w-2xl text-center">
            <div className="bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700">
                <DocumentTextIcon className="mx-auto h-16 w-16 text-primary-500" />
                <h2 className="text-2xl font-bold mt-4">Reconcile New Invoice</h2>
                <p className="text-gray-500 dark:text-gray-400 mt-2 mb-6">Upload an invoice or packing slip file (PDF, JPG, PNG) to begin.</p>
                
                <div 
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-8 transition-colors duration-200"
                >
                  <input type="file" id="invoice-upload" className="hidden" onChange={(e) => handleFileSelect(e.target.files)} accept="image/*,application/pdf" />
                  <label htmlFor="invoice-upload" className="cursor-pointer flex flex-col items-center">
                    <UploadIcon className="w-10 h-10 text-gray-400 dark:text-gray-500" />
                    <span className="mt-2 text-sm font-semibold text-primary-600 dark:text-primary-400">Click to upload</span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">or drag and drop</span>
                  </label>
                </div>

                {fileToUpload && (
                    <div className="mt-4 text-left p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg flex items-center justify-between">
                        <span className="text-sm font-medium truncate">{fileToUpload.name}</span>
                        <button onClick={() => setFileToUpload(null)} className="text-sm text-red-500 hover:text-red-700 font-semibold">Remove</button>
                    </div>
                )}
                
                {uploadError && <p className="mt-4 text-sm text-red-600 dark:text-red-400">{uploadError}</p>}
                
                <button 
                  onClick={handleAnalyzeAndStart}
                  disabled={!fileToUpload || isUploading} 
                  className="mt-6 w-full flex items-center justify-center gap-2 px-4 py-3 bg-primary-600 text-white font-bold rounded-lg shadow-md hover:bg-primary-700 disabled:bg-primary-400 disabled:cursor-wait"
                >
                  {isUploading ? <><Spinner className="w-5 h-5" /> Analyzing Invoice...</> : "Analyze and Start"}
                </button>
            </div>
        </div>
      </main>
    </div>
  );
}

const InvoiceReconciliationView: React.FC<InvoiceReconciliationViewProps> = ({ onCancel, onFinish }) => {
  const { productCatalog, startReconciliation, saveMasterProduct } = useWorkspace();
  const { addToast } = useToast();
  const { activeInvoice, reconciliationSession, setUIState } = useUI();
  const { openModal } = useModal();
  const { user } = useAuth();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [scannedBarcode, setScannedBarcode] = useState('');
  
  const productMap = useMemo(() => new Map<string, MasterProduct>(productCatalog.map(p => [p.upc, p])), [productCatalog]);

  const updateSession = useCallback((updater: (session: ReconciliationSessionState) => Partial<ReconciliationSessionState>) => {
    setUIState(prevUIState => {
      if (!prevUIState.reconciliationSession) {
        console.error("updateSession called but no reconciliation session exists in state.");
        return {}; // Return empty object to not change state
      }
      return {
        reconciliationSession: { ...prevUIState.reconciliationSession, ...updater(prevUIState.reconciliationSession) }
      };
    });
  }, [setUIState]);

  // This effect initializes or restores the session state.
  useEffect(() => {
    if (activeInvoice && (!reconciliationSession || reconciliationSession.invoiceId !== activeInvoice.id)) {
      
      const initialItems: ReconciliationItem[] = activeInvoice.items.map((item, index) => ({
        ...item,
        scannedQuantity: 0,
        _tempId: `${activeInvoice.id}-${index}`
      }));

      const initializeSession = (processedItems: ReconciliationItem[]) => {
          const firstPallet: Pallet = { id: 'P1', name: 'Pallet 1', status: 'active', items: [] };
          const newSession: ReconciliationSessionState = {
              invoiceId: activeInvoice.id,
              pallets: [firstPallet],
              activePalletId: firstPallet.id,
              invoiceItems: processedItems,
              extraItems: [], // Extra items will be derived
              itemQuantities: {},
          };
          setUIState({ reconciliationSession: newSession });
          startReconciliation(activeInvoice.id);
      };

      const itemsToLink = initialItems.filter(item => !item.upc);
      if (itemsToLink.length > 0 && productCatalog.length > 0) {
        addToast("Attempting to auto-link invoice items...", 'info');
        
        const directMatches = new Map<string, string>();
        const itemsNeedingAiMatch = [];
        const candidatesPerItem = new Map<string, MasterProduct[]>();

        // Step 1: Handle matches based on supplier code.
        for (const item of itemsToLink) {
            let handled = false;
            if (item.supplierCode) {
                const supplierMatches = productCatalog.filter(p => p.supplierCode === item.supplierCode);
                if (supplierMatches.length === 1) {
                    // Unambiguous match: only one product has this supplier code.
                    directMatches.set(item._tempId, supplierMatches[0].upc);
                    handled = true;
                } else if (supplierMatches.length > 1) {
                    // Ambiguous match: multiple products share this supplier code.
                    // These are strong candidates for the AI to disambiguate.
                    candidatesPerItem.set(item._tempId, supplierMatches);
                }
            }
            if (!handled) {
                itemsNeedingAiMatch.push(item);
            }
        }

        // Step 2: For remaining items, find candidates using keyword matching.
        for (const item of itemsNeedingAiMatch) {
            const existingCandidates = candidatesPerItem.get(item._tempId) || [];
            const keywords = item.productName.toLowerCase().split(/[\s,/-]+/).filter(k => k.length > 1);
            if (keywords.length > 0) {
                const keywordCandidates = productCatalog.filter(p =>
                    keywords.some(kw => p.product_lowercase?.includes(kw) || p.brand.toLowerCase().includes(kw))
                );
                // Combine with any supplier-code-based candidates and remove duplicates
                const allCandidates = [...existingCandidates, ...keywordCandidates];
                const uniqueCandidates = Array.from(new Map(allCandidates.map(c => [c.upc, c])).values());
                if (uniqueCandidates.length > 0) {
                    candidatesPerItem.set(item._tempId, uniqueCandidates);
                }
            }
        }
        
        // Step 3: Prepare and run the AI matching for items that have candidates.
        const itemsForAi = itemsToLink.filter(item => candidatesPerItem.has(item._tempId) && !directMatches.has(item._tempId));
        const aiCandidateCatalog = Array.from(new Set(itemsForAi.flatMap(item => candidatesPerItem.get(item._tempId) || [])));
        
        const aiPromise = itemsForAi.length > 0 && aiCandidateCatalog.length > 0
            ? gemini.matchInvoiceItemsToCatalog(itemsForAi, aiCandidateCatalog)
            : Promise.resolve([]);
        
        aiPromise.then(aiMatches => {
            const aiMatchesMap = new Map(aiMatches.map(m => [m._tempId, m.matchedUpc]));
            const allMatches = new Map([...directMatches.entries(), ...aiMatchesMap.entries()]);
            let linkedCount = allMatches.size;

            const processedItems = initialItems.map(item => {
                if (item.upc) return item;
                const matchedUpc = allMatches.get(item._tempId);
                return matchedUpc ? { ...item, upc: matchedUpc, isAutoLinked: true } : item;
            });

            if (linkedCount > 0) {
                addToast(`${linkedCount} item(s) were automatically linked.`, 'success');
            } else {
                addToast("Could not find any high-confidence matches automatically.", 'info');
            }
            initializeSession(processedItems);
        }).catch(err => {
            console.error(err);
            addToast("AI auto-linking failed. Please proceed manually.", "error");
            initializeSession(initialItems);
        });

      } else {
        initializeSession(initialItems);
      }
    }
  }, [activeInvoice, reconciliationSession, startReconciliation, setUIState, productCatalog, addToast]);
  
  const processedSessionState = useMemo(() => {
    if (!reconciliationSession) {
        return { pallets: [] as Pallet[], invoiceItems: [] as ReconciliationItem[], extraItems: [] as ReconciliationItem[], itemQuantities: {} as { [key: string]: number | '' }, activePalletId: '' };
    }

    const { pallets, invoiceItems: originalInvoiceItems, itemQuantities, activePalletId } = reconciliationSession;

    const scannedTotalsByUpc = new Map<string, number>();
    for (const pallet of pallets) {
        for (const item of pallet.items) {
            const currentQty = scannedTotalsByUpc.get(item.upc) || 0;
            scannedTotalsByUpc.set(item.upc, currentQty + item.quantity);
        }
    }

    const linkedUpcs = new Set<string>();
    const updatedInvoiceItems = originalInvoiceItems.map(item => {
        const scannedQuantity = item.upc ? (scannedTotalsByUpc.get(item.upc) || 0) : 0;
        if(item.upc) linkedUpcs.add(item.upc);
        return { ...item, scannedQuantity };
    });

    const updatedExtraItems: ReconciliationItem[] = [];
    for (const [upc, quantity] of scannedTotalsByUpc.entries()) {
        if (!linkedUpcs.has(upc)) {
            const productInfo = productMap.get(upc);
            updatedExtraItems.push({
                _tempId: `extra-${upc}`, productName: productInfo?.product || 'Unrecognized Product', product: productInfo?.product || 'Unrecognized Product',
                upc, supplierCode: productInfo?.supplierCode, quantity: 0, scannedQuantity: quantity, status: 'unlinked'
            });
        }
    }
    
    return { pallets, invoiceItems: updatedInvoiceItems, extraItems: updatedExtraItems, itemQuantities, activePalletId };
  }, [reconciliationSession, productMap]);

  const { pallets, activePalletId, invoiceItems, extraItems, itemQuantities } = processedSessionState;
  
  const filteredInvoiceItems = useMemo(() => {
    if (!searchTerm) return invoiceItems;
    const lowerSearchTerm = searchTerm.toLowerCase();
    return invoiceItems.filter(item =>
      item.productName.toLowerCase().includes(lowerSearchTerm) ||
      (item.upc || '').toLowerCase().includes(lowerSearchTerm) ||
      (item.supplierCode || '').toLowerCase().includes(lowerSearchTerm)
    );
  }, [invoiceItems, searchTerm]);

  const addItemToPallet = useCallback((upc: string, quantity: number) => {
    updateSession(session => {
        const newPallets = session.pallets.map(p => {
            if (p.id !== session.activePalletId) return p;
            const newItems = [...p.items];
            const existingPalletItem = newItems.find(i => i.upc === upc);
            if (existingPalletItem) {
                existingPalletItem.quantity += quantity;
            } else {
                newItems.push({ upc, quantity });
            }
            return { ...p, items: newItems };
        });
        return { pallets: newPallets };
    });
  }, [updateSession]);

  const handleLinkSubmit = useCallback(async ({ upc, linkedItem, unitsPerBox }: { upc: string; linkedItem: ReconciliationItem; unitsPerBox: number }) => {
    const newMasterProduct: MasterProduct = { upc, product: linkedItem.product, brand: linkedItem.brand || 'N/A', supplierCode: linkedItem.supplierCode, unitsPerBox: unitsPerBox, color: 'N/A', size: 'N/A' };
    const createdProduct = await saveMasterProduct(newMasterProduct);
    if (!createdProduct) throw new Error("Failed to save the new product link in the database.");
    
    updateSession(session => ({
        invoiceItems: session.invoiceItems.map(item => item._tempId === linkedItem._tempId ? { ...item, upc, isAutoLinked: false } : item)
    }));
    
    addItemToPallet(upc, unitsPerBox);
    addToast(`Linked UPC ${upc} to "${linkedItem.productName}".`, "success");
  }, [saveMasterProduct, addToast, updateSession, addItemToPallet]);

  const handleLinkProductToInvoiceItem = useCallback((productToLink: MasterProduct, itemToLink: ReconciliationItem) => {
    updateSession(session => ({
        invoiceItems: session.invoiceItems.map(item => item._tempId === itemToLink._tempId ? { ...item, upc: productToLink.upc, isAutoLinked: false } : item)
    }));

    addItemToPallet(productToLink.upc, productToLink.unitsPerBox || 1);
    addToast(`Linked ${productToLink.product} to invoice item.`, 'success');
  }, [addToast, updateSession, addItemToPallet]);

  const processScan = useCallback((barcode: string) => {
    if (!reconciliationSession) return;
    addToast(`Scanned: ${barcode}`, 'info');

    const invoiceMatch = reconciliationSession.invoiceItems.find(i => i.upc === barcode);
    const productInfo = productMap.get(barcode);

    if (invoiceMatch || productInfo) {
      addItemToPallet(barcode, productInfo?.unitsPerBox || 1);
      return;
    }
    
    const unlinkedItems = reconciliationSession.invoiceItems.filter(item => !item.upc);
    if (unlinkedItems.length > 0) {
      openModal('linkUPC', { linkUPCData: { upcToLink: barcode, itemsToLink: unlinkedItems, onLinkSubmit: handleLinkSubmit } });
    } else {
      addItemToPallet(barcode, 1);
    }
  }, [reconciliationSession, productMap, addItemToPallet, handleLinkSubmit, addToast, openModal]);

  const handleManualScanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (scannedBarcode.trim()) {
      processScan(scannedBarcode.trim());
      setScannedBarcode('');
    }
  };

  const handleManualAdd = (item: ReconciliationItem, quantityStr: number | '' | string) => {
    const quantity = Number(quantityStr);
    if (isNaN(quantity) || quantity <= 0) {
      addToast("Please enter a valid quantity.", "error"); return; 
    }
    if (!item.upc) { addToast("This item must be linked to a UPC first. Scan its barcode.", "error"); return; }
    
    addItemToPallet(item.upc, quantity);
    updateSession(s => ({ itemQuantities: { ...s.itemQuantities, [item._tempId]: '' }}));
    const activePallet = pallets.find(p => p.id === activePalletId);
    addToast(`${quantity} x ${item.productName} added to ${activePallet?.name || 'pallet'}.`, 'success');
  };

  const handleNewPallet = () => {
    updateSession(session => {
        const newPalletId = `P${session.pallets.length + 1}`;
        const newActivePallet: Pallet = { id: newPalletId, name: `Pallet ${session.pallets.length + 1}`, status: 'active', items: [] };
        return { pallets: [...session.pallets, newActivePallet], activePalletId: newPalletId };
    });
  };

  const handleSetActivePallet = (palletId: string) => {
    updateSession(() => ({ activePalletId: palletId }));
  };
  
  const handleUnlinkItem = (itemToUnlink: ReconciliationItem) => {
    if (!itemToUnlink.upc) return;
    updateSession(session => ({
        invoiceItems: session.invoiceItems.map(item => item._tempId === itemToUnlink._tempId ? { ...item, upc: undefined, isAutoLinked: undefined } : item)
    }));
    addToast('Item unlinked. Scanned quantity is now considered "extra".', 'info');
  };

  const handleFinish = async () => {
    if (!activeInvoice || !user || !reconciliationSession) return;

    try {
        const finalResult = {
            matched: [] as ReconciliationItem[],
            missing: [] as ReconciliationItem[],
            extra: [...extraItems]
        };

        invoiceItems.forEach(item => {
            if (item.scannedQuantity === 0 && item.quantity > 0) {
                finalResult.missing.push(item);
            } else if (item.scannedQuantity > 0) {
                const matchedQty = Math.min(item.scannedQuantity, item.quantity);
                if(matchedQty > 0) finalResult.matched.push({ ...item, quantity: matchedQty });
                
                if (item.scannedQuantity < item.quantity) {
                    finalResult.missing.push({ ...item, quantity: item.quantity - item.scannedQuantity });
                } else if (item.scannedQuantity > item.quantity) {
                    const overage = item.scannedQuantity - item.quantity;
                    const existingExtra = finalResult.extra.find(e => e.upc === item.upc);
                    if (existingExtra) {
                        existingExtra.scannedQuantity += overage;
                    } else {
                        finalResult.extra.push({ ...item, quantity: 0, scannedQuantity: overage });
                    }
                }
            }
        });
        
        const createdInventoryItems = await invoiceService.createInventoryFromReconciliation(pallets, productCatalog, activeInvoice.id, finalResult, user);
        onFinish(createdInventoryItems, finalResult);

    } catch(e) {
        addToast(e instanceof Error ? e.message : "Failed to finish reconciliation.", "error");
    }
  };
  
  if (!activeInvoice) {
    return <FileUploadView onInvoiceCreated={(inv) => setUIState({ activeInvoice: inv })} onCancel={onCancel} />;
  }

  if (!reconciliationSession) {
    return <div className="w-full h-full flex justify-center items-center"><Spinner /></div>;
  }
  
  return (
    <div className="w-full h-full flex flex-col bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-gray-100 overflow-hidden">
      <header className="flex-shrink-0 bg-white dark:bg-gray-800 p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center z-20">
        <div>
          <h1 className="text-2xl font-bold">Invoice Reconciliation</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">{activeInvoice.fileName}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={onCancel} className="px-4 py-2 rounded-lg font-semibold hover:bg-gray-100 dark:hover:bg-gray-700">Cancel</button>
          <button onClick={handleFinish} className="px-4 py-2 rounded-lg font-semibold bg-primary-600 text-white hover:bg-primary-700 shadow-md">Finish Reconciliation</button>
        </div>
      </header>
      
      <main className="flex-grow flex flex-col gap-4 p-4 sm:p-6 overflow-hidden">
        <div className="flex-shrink-0 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm p-4 rounded-xl shadow-md z-10">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <form onSubmit={handleManualScanSubmit}>
              <label htmlFor="barcode-input" className="block text-sm font-medium mb-1">Scan or Enter UPC</label>
              <div className="flex gap-2">
                <input
                  id="barcode-input"
                  type="text"
                  autoFocus
                  value={scannedBarcode}
                  onChange={(e) => setScannedBarcode(e.target.value)}
                  className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-700 rounded-lg border border-gray-300 dark:border-gray-600 focus:outline-none focus:ring-2 focus:ring-primary-500"
                  placeholder="Input from physical scanner..."
                />
                <button type="submit" className="px-4 py-2 bg-primary-600 text-white font-semibold rounded-lg shadow-sm hover:bg-primary-700">Add</button>
              </div>
            </form>
            <div>
              <label htmlFor="search-input" className="block text-sm font-medium mb-1">Search Invoice Items</label>
              <div className="relative">
                <input id="search-input" type="text" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder="Filter by name, UPC, Supplier Code..." className="w-full pl-10 pr-4 py-2 bg-gray-50 dark:bg-gray-700 rounded-lg border border-gray-300 dark:border-gray-600 focus:outline-none focus:ring-2 focus:ring-primary-500" />
                <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              </div>
            </div>
          </div>
        </div>

        <div className="flex-grow overflow-y-auto space-y-3 pr-2">
          {filteredInvoiceItems.map(item => {
            const remaining = item.quantity - item.scannedQuantity;
            const isComplete = remaining <= 0;
            const progress = item.quantity > 0 ? (item.scannedQuantity / item.quantity) * 100 : (item.scannedQuantity > 0 ? 100 : 0);
            return (
              <div key={item._tempId} className={`p-4 rounded-xl shadow-md transition-all ${isComplete ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800' : 'bg-white dark:bg-gray-800'}`}>
                <div className="flex justify-between items-start gap-4">
                  <div className="flex-grow">
                    <p className={`font-bold ${isComplete ? 'text-green-800 dark:text-green-200' : 'text-gray-900 dark:text-white'}`}>{item.brand ? `${item.brand} - ${item.product}` : item.product}</p>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-xs text-gray-500 dark:text-gray-400">
                      {item.color && <span>{item.color}</span>}
                      {item.size && <span>{item.size}</span>}
                      {item.upc && <p className="font-mono">UPC: {item.upc}</p>}
                      {item.supplierCode && <p className="font-mono">Supplier: {item.supplierCode}</p>}
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-lg font-bold"><span className={isComplete ? 'text-green-600' : 'text-primary-600 dark:text-primary-400'}>{item.scannedQuantity}</span><span className="text-gray-400 dark:text-gray-500"> / {item.quantity}</span></p>
                    <div className="mt-1">
                      {isComplete ? 
                        <span className="inline-flex items-center gap-1.5 px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"><CheckCircleIcon className="w-3.5 h-3.5"/>Complete</span> :
                        item.upc ? 
                           (item.isAutoLinked) ? 
                          <span className="inline-flex items-center gap-1.5 px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">Auto-Linked</span> :
                          <span className="inline-flex items-center gap-1.5 px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">Linked</span> :
                        <span className="inline-flex items-center gap-1.5 px-2 py-1 text-xs font-medium rounded-full bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"><LinkIcon className="w-3.5 h-3.5"/>Not Linked</span>
                      }
                    </div>
                  </div>
                </div>
                {!isComplete && (
                  <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700/50 flex items-center justify-end gap-2">
                    {!!item.upc && (
                       <button onClick={() => handleUnlinkItem(item)} className="p-2 text-red-500 hover:text-red-700 rounded-full hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors" title="Unlink this UPC">
                        <XIcon className="w-4 h-4" />
                      </button>
                    )}
                    <input type="number" value={itemQuantities[item._tempId] || ''} onChange={(e) => updateSession(s => ({ ...s, itemQuantities: { ...s.itemQuantities, [item._tempId]: e.target.value === '' ? '' : Number(e.target.value) }}))} placeholder="Qty" className="w-20 px-2 py-1.5 bg-gray-100 dark:bg-gray-700 rounded-md text-center focus:ring-2 focus:ring-primary-500 focus:outline-none" min="1" max={remaining}/>
                    <button onClick={() => handleManualAdd(item, itemQuantities[item._tempId] || 1)} disabled={!item.upc} className="px-3 py-1.5 bg-primary-600 text-white text-sm font-semibold rounded-md hover:bg-primary-700 disabled:opacity-50">Add to Pallet</button>
                  </div>
                )}
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1 mt-3">
                  <div className={`${isComplete ? 'bg-green-600' : 'bg-primary-600'} h-1 rounded-full transition-all`} style={{ width: `${progress}%` }}></div>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      <footer className="flex-shrink-0 bg-white dark:bg-gray-800 border-t-2 border-gray-200 dark:border-gray-700 p-4 shadow-[0_-10px_20px_-10px_rgba(0,0,0,0.1)] z-10">
        <div className="flex items-center gap-4">
          <div className="flex-grow overflow-x-auto">
              <div className="flex items-center gap-4 pb-2">
              {pallets.map(pallet => {
                  const totalItems = pallet.items.reduce((acc, item) => acc + item.quantity, 0);
                  const itemTypes = pallet.items.length;
                  const isActive = pallet.id === activePalletId;
                  
                  return (
                      <button
                          key={pallet.id}
                          onClick={() => handleSetActivePallet(pallet.id)}
                          className={`flex-shrink-0 w-56 p-3 rounded-lg shadow-md transition-all duration-200 text-left ${isActive ? 'bg-primary-600 text-white ring-2 ring-offset-2 ring-offset-white dark:ring-offset-gray-800 ring-primary-500' : 'bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600'}`}
                      >
                        <div className="flex justify-between items-center">
                          <h4 className="font-bold truncate">{pallet.name}</h4>
                          {isActive && <div className="text-xs font-bold uppercase px-2 py-0.5 rounded-full bg-white/20">Active</div>}
                        </div>
                        <p className={`text-xs mt-1 ${isActive ? 'text-primary-100' : 'text-gray-500 dark:text-gray-400'}`}>{totalItems} units, {itemTypes} types</p>
                      </button>
                  );
              })}
            </div>
          </div>
          <button onClick={handleNewPallet} className="flex-shrink-0 flex items-center justify-center w-12 h-12 bg-primary-600 text-white rounded-full shadow-lg hover:bg-primary-700 transition-transform hover:scale-105 active:scale-95" title="Add New Pallet">
              <PlusIcon className="w-6 h-6" />
          </button>
        </div>
      </footer>
    </div>
  );
};

export default InvoiceReconciliationView;
