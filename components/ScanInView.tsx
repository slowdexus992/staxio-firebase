
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useModal } from '../contexts/ModalContext';
import { type MultiScanItem, type AggregatedProduct, MasterProduct } from '../types';
import { MANUAL_ENTRY_PLACEHOLDER } from '../constants';
import { Spinner } from './Spinner';
import { XIcon, CheckIcon, BarcodeIcon, PlusCircleIcon, MinusCircleIcon, TrashIcon } from './Icons';

interface ScanInViewProps {
  onCancel: () => void;
  onFinish: (scannedItems: MultiScanItem[]) => void;
  getScanResult: (barcode: string) => Promise<AggregatedProduct | null>;
  title: string;
}

const ScannedItemCard: React.FC<{
    scanItem: MultiScanItem;
    onUpdateQuantity: (upc: string, newQuantity: number) => void;
}> = React.memo(({ scanItem, onUpdateQuantity }) => {
    const { item, quantity } = scanItem;
    return (
        <div className="flex items-center gap-4 p-3 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
            <img src={item.imageUrl === MANUAL_ENTRY_PLACEHOLDER ? undefined : item.imageUrl} alt={item.product} className="w-16 h-16 rounded-md object-cover bg-gray-300 dark:bg-gray-600 flex-shrink-0" />
            <div className="flex-grow min-w-0">
                <p className="font-bold text-gray-900 dark:text-white truncate">{item.product}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400 truncate">{item.brand}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 font-mono truncate">{item.upc}</p>
            </div>
            <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
                <button onClick={() => onUpdateQuantity(item.upc, Math.max(1, quantity - 1))} className="p-1 rounded-full text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-600"><MinusCircleIcon className="w-6 h-6"/></button>
                <span className="text-lg font-bold w-10 text-center">{quantity}</span>
                <button onClick={() => onUpdateQuantity(item.upc, quantity + 1)} className="p-1 rounded-full text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-600"><PlusCircleIcon className="w-6 h-6"/></button>
                <button onClick={() => onUpdateQuantity(item.upc, 0)} className="p-1 rounded-full text-red-500 hover:bg-red-100 dark:hover:bg-red-800"><TrashIcon className="w-6 h-6"/></button>
            </div>
        </div>
    );
});

const UnrecognizedItemCard: React.FC<{
    barcode: string;
    onDefine: (barcode: string) => void;
}> = React.memo(({ barcode, onDefine }) => (
    <div className="flex items-center gap-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-300 dark:border-yellow-800">
        <BarcodeIcon className="w-8 h-8 text-yellow-500 flex-shrink-0" />
        <div className="flex-grow min-w-0">
            <p className="font-bold text-yellow-800 dark:text-yellow-200">Unrecognized Barcode</p>
            <p className="font-mono text-sm text-yellow-600 dark:text-yellow-300">{barcode}</p>
        </div>
        <button onClick={() => onDefine(barcode)} className="px-3 py-1.5 text-sm font-semibold bg-blue-600 text-white rounded-lg shadow-sm hover:bg-blue-700">Define</button>
    </div>
));


export const ScanInView: React.FC<ScanInViewProps> = ({ title, onCancel, onFinish, getScanResult }) => {
    const { openModal } = useModal();
    const inputRef = useRef<HTMLInputElement>(null);

    const [barcodeInput, setBarcodeInput] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);
    const [scannedItems, setScannedItems] = useState<MultiScanItem[]>([]);
    const [unrecognizedBarcodes, setUnrecognizedBarcodes] = useState<Set<string>>(new Set());
    
    useEffect(() => {
        inputRef.current?.focus();
    }, []);

    const addScannedItem = useCallback((item: AggregatedProduct, quantity: number) => {
        setScannedItems(prev => {
            const existing = prev.find(i => i.item.upc === item.upc);
            if (existing) {
                return prev.map(i => i.item.upc === item.upc ? { ...i, quantity: i.quantity + quantity } : i);
            }
            return [{ item, quantity }, ...prev]; // Add to top of the list
        });
        setUnrecognizedBarcodes(prev => {
            const newSet = new Set(prev);
            newSet.delete(item.upc);
            return newSet;
        });
        inputRef.current?.focus();
    }, []);

    const updateScannedItemQuantity = useCallback((upc: string, newQuantity: number) => {
        setScannedItems(prev => {
            if (newQuantity <= 0) {
                return prev.filter(i => i.item.upc !== upc);
            }
            return prev.map(i => i.item.upc === upc ? { ...i, quantity: newQuantity } : i);
        });
    }, []);
    
    const onProductDefined = useCallback((product: AggregatedProduct, quantity: number) => {
        addScannedItem(product, quantity);
    }, [addScannedItem]);

    const handleDefineProduct = useCallback((barcode: string) => {
        openModal('defineProduct', { 
            barcodeToDefine: barcode, 
            modalOriginView: 'scanToAdd',
            onProductDefined: onProductDefined
        });
    }, [openModal, onProductDefined]);
    
    const processScan = useCallback(async (barcode: string) => {
        if (isProcessing || !barcode) return;

        // Prevent re-processing known unrecognized barcodes
        if (unrecognizedBarcodes.has(barcode)) return;
        
        // If already scanned, increment quantity and return
        const existingItem = scannedItems.find(i => i.item.upc === barcode);
        if (existingItem) {
             const quantityToAdd = existingItem.item.unitsPerBox || 1;
             updateScannedItemQuantity(barcode, existingItem.quantity + quantityToAdd);
             return;
        }

        setIsProcessing(true);
        const result = await getScanResult(barcode);
        setIsProcessing(false);

        if (result) {
            const quantityToAdd = result.unitsPerBox || 1;
            addScannedItem(result, quantityToAdd);
        } else {
            setUnrecognizedBarcodes(prev => new Set(prev).add(barcode));
        }
    }, [isProcessing, getScanResult, addScannedItem, unrecognizedBarcodes, scannedItems, updateScannedItemQuantity]);

    const handleFormSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const barcodeToProcess = barcodeInput.trim();
        if (barcodeToProcess) {
            setBarcodeInput('');
            await processScan(barcodeToProcess);
        }
    };

    const handleCameraScan = useCallback(() => {
        openModal('barcodeScanner', { onBarcodeScanned: processScan });
    }, [openModal, processScan]);

    const totalScannedItems = useMemo(() => scannedItems.length, [scannedItems]);
    const totalScannedUnits = useMemo(() => scannedItems.reduce((acc, i) => acc + i.quantity, 0), [scannedItems]);

    return (
        <div className="w-full h-full flex flex-col bg-gray-100 dark:bg-gray-900 overflow-hidden">
            <header className="flex-shrink-0 bg-white dark:bg-gray-800 p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center z-10">
                <h1 className="text-2xl font-bold">{title}</h1>
                <button onClick={onCancel} className="px-4 py-2 rounded-lg font-semibold hover:bg-gray-100 dark:hover:bg-gray-700">Cancel</button>
            </header>
            
            <div className="flex-grow p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-2 gap-6 overflow-hidden">
                {/* Left Panel: Input and Unrecognized */}
                <div className="flex flex-col gap-6 overflow-y-auto pr-2">
                    <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-md">
                        <label htmlFor="barcode-input" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Scan with physical scanner or enter UPC</label>
                        <form onSubmit={handleFormSubmit} className="flex gap-2">
                            <div className="relative flex-grow">
                                <input
                                    ref={inputRef}
                                    id="barcode-input"
                                    type="text"
                                    value={barcodeInput}
                                    onChange={(e) => setBarcodeInput(e.target.value)}
                                    className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 rounded-lg border border-gray-300 dark:border-gray-600 focus:outline-none focus:ring-2 focus:ring-primary-500 text-lg"
                                    placeholder="Waiting for scan..."
                                    disabled={isProcessing}
                                    autoFocus
                                />
                                {isProcessing && <div className="absolute right-3 top-1/2 -translate-y-1/2"><Spinner className="w-6 h-6"/></div>}
                            </div>
                            <button
                                type="button"
                                onClick={handleCameraScan}
                                className="p-4 bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 font-semibold rounded-lg shadow-sm hover:bg-gray-300 dark:hover:bg-gray-600 flex items-center justify-center"
                                disabled={isProcessing}
                                title="Scan with Camera"
                            >
                                <BarcodeIcon className="w-6 h-6" />
                            </button>
                        </form>
                    </div>

                    {unrecognizedBarcodes.size > 0 && (
                        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-md">
                            <h3 className="text-lg font-semibold text-yellow-600 dark:text-yellow-400 mb-2">Unrecognized ({unrecognizedBarcodes.size})</h3>
                            <div className="space-y-2">
                                {Array.from(unrecognizedBarcodes).map(barcode => (
                                    <UnrecognizedItemCard key={barcode} barcode={barcode} onDefine={handleDefineProduct} />
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Right Panel: Scanned Items */}
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md flex flex-col overflow-hidden">
                    <h3 className="text-lg font-semibold p-4 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
                        Shipment Items ({totalScannedItems} Types, {totalScannedUnits} Units)
                    </h3>
                    <div className="flex-grow overflow-y-auto p-2 space-y-2">
                        {scannedItems.length === 0 ? (
                            <div className="flex flex-col items-center justify-center h-full text-center text-gray-400">
                                <BarcodeIcon className="w-16 h-16"/>
                                <p className="mt-2 font-semibold">Scan items to add them here</p>
                            </div>
                        ) : (
                           scannedItems.map(scan => (
                               <ScannedItemCard key={scan.item.upc} scanItem={scan} onUpdateQuantity={updateScannedItemQuantity} />
                           ))
                        )}
                    </div>
                </div>
            </div>

            <footer className="flex-shrink-0 w-full bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm p-4 border-t border-gray-200 dark:border-gray-700 shadow-[0_-10px_20px_-10px_rgba(0,0,0,0.1)]">
                <div className="max-w-7xl mx-auto flex justify-end items-center gap-4">
                    <button onClick={onCancel} className="px-6 py-3 text-gray-700 dark:text-gray-200 font-semibold rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center"><XIcon className="h-6 w-6 mr-2" />Cancel</button>
                    <button onClick={() => onFinish(scannedItems)} disabled={scannedItems.length === 0} className="px-6 py-3 bg-green-600 text-white font-semibold rounded-lg shadow-lg flex items-center disabled:bg-gray-400 disabled:cursor-not-allowed"><CheckIcon className="h-6 w-6 mr-2" />Review Shipment</button>
                </div>
            </footer>
        </div>
    );
}
