
import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { useModal } from '../contexts/ModalContext';
import { type MultiScanItem, type AggregatedProduct } from '../types';
import { MANUAL_ENTRY_PLACEHOLDER } from '../constants';
import { XIcon, CheckIcon, BarcodeIcon, SearchIcon } from './Icons';
import { Spinner } from './Spinner';

interface PhysicalScannerViewProps {
  onCancel: () => void;
  onFinish: (scannedItems: MultiScanItem[]) => void;
  getScanResult: (barcode: string) => Promise<AggregatedProduct | null>;
  title: string;
}

export const PhysicalScannerView: React.FC<PhysicalScannerViewProps> = ({ title, onCancel, onFinish, getScanResult }) => {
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
        return [...prev, { item: item, quantity }];
    });
    inputRef.current?.focus();
  }, []);

  const handleScanResult = useCallback(async (barcode: string) => {
    if (isProcessing || !barcode) return;

    if (unrecognizedBarcodes.has(barcode)) {
      // Avoid re-processing unrecognized barcodes to prevent repeated DB calls
      return;
    }

    setIsProcessing(true);
    const result = await getScanResult(barcode);
    setIsProcessing(false);

    if (result) {
        openModal('quantityPrompt', {
          itemForQuantityPrompt: {
            product: result,
            fromView: 'multiScan',
            onConfirm: (quantity: number) => addScannedItem(result, quantity),
          },
        });
    } else {
      setUnrecognizedBarcodes(prev => new Set(prev).add(barcode));
    }
  }, [getScanResult, isProcessing, openModal, unrecognizedBarcodes, addScannedItem]);
  
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const barcodeToProcess = barcodeInput.trim();
    setBarcodeInput('');
    await handleScanResult(barcodeToProcess);
  };

  const totalScanned = useMemo(() => scannedItems.reduce((acc, i) => acc + i.quantity, 0), [scannedItems]);

  return (
    <div className="w-full h-full flex flex-col items-center bg-gray-100 dark:bg-gray-900">
      <header className="w-full flex-shrink-0 bg-white dark:bg-gray-800 p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
        <h1 className="text-2xl font-bold">{title}</h1>
        <button onClick={onCancel} className="px-4 py-2 rounded-lg font-semibold hover:bg-gray-100 dark:hover:bg-gray-700">Cancel</button>
      </header>
      
      <main className="w-full max-w-2xl mx-auto p-4 sm:p-6 flex-grow flex flex-col">
        <form onSubmit={handleFormSubmit} className="mb-6">
          <label htmlFor="barcode-input" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Scan with physical scanner or enter UPC
          </label>
          <div className="flex gap-2">
            <input
              ref={inputRef}
              id="barcode-input"
              type="text"
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              className="w-full px-4 py-3 bg-white dark:bg-gray-800 rounded-lg border-2 border-gray-300 dark:border-gray-600 focus:outline-none focus:ring-2 focus:ring-primary-500 text-lg"
              placeholder="Waiting for scan..."
              disabled={isProcessing}
              autoFocus
            />
            <button
              type="submit"
              className="px-4 py-2 bg-primary-600 text-white font-semibold rounded-lg shadow-sm hover:bg-primary-700 flex items-center justify-center"
              disabled={isProcessing || !barcodeInput.trim()}
            >
              {isProcessing ? <Spinner className="w-6 h-6" /> : <SearchIcon className="w-6 h-6" />}
            </button>
          </div>
        </form>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md flex-grow flex flex-col overflow-hidden">
          <h3 className="text-lg font-semibold p-4 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
            Scan Results ({totalScanned} units)
          </h3>
          <div className="flex-grow overflow-y-auto space-y-2 p-2">
            {scannedItems.length === 0 && unrecognizedBarcodes.size === 0 && <p className="text-gray-400 text-center pt-8">Scan items to begin...</p>}
            {scannedItems.map(scan => (
              <div key={scan.item.upc} className="flex items-center gap-3 p-2 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                <img src={scan.item.imageUrl === MANUAL_ENTRY_PLACEHOLDER ? undefined : scan.item.imageUrl} alt={scan.item.product} className="w-12 h-12 rounded-md object-cover bg-gray-300 dark:bg-gray-600 flex-shrink-0" />
                <div className="flex-grow text-sm truncate">
                  <p className="font-semibold text-gray-800 dark:text-gray-100">{scan.item.product}</p>
                  <p className="text-gray-500 dark:text-gray-400">{scan.item.brand}</p>
                </div>
                <div className="text-gray-800 dark:text-gray-100 font-bold text-lg">x{scan.quantity}</div>
              </div>
            ))}
            {Array.from(unrecognizedBarcodes).map(barcode => (
              <div key={barcode} onClick={() => openModal('defineProduct', { 
                  barcodeToDefine: barcode, 
                  modalOriginView: 'multiScan',
                  onProductDefined: addScannedItem 
                })} className="flex items-center gap-3 p-2 bg-red-100 dark:bg-red-900/40 rounded-lg cursor-pointer">
                <BarcodeIcon className="w-10 h-10 text-red-400 dark:text-red-300 flex-shrink-0" />
                <div className="flex-grow text-red-600 dark:text-red-200 text-sm">
                  <p className="font-bold">Unrecognized Barcode</p>
                  <p className="font-mono">{barcode}</p>
                </div>
                <div className="text-red-700 dark:text-red-200 font-bold text-sm">Define?</div>
              </div>
            ))}
          </div>
        </div>
      </main>

      <footer className="w-full flex-shrink-0 bg-white dark:bg-gray-800 p-4 border-t border-gray-200 dark:border-gray-700">
        <div className="max-w-2xl mx-auto flex justify-end items-center gap-4">
          <button onClick={onCancel} className="px-6 py-3 text-gray-700 dark:text-gray-200 font-semibold rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center"><XIcon className="h-6 w-6 mr-2" />Cancel</button>
          <button onClick={() => onFinish(scannedItems)} disabled={scannedItems.length === 0} className="px-6 py-3 bg-green-600 text-white font-semibold rounded-lg shadow-lg flex items-center disabled:bg-gray-500 disabled:cursor-not-allowed"><CheckIcon className="h-6 w-6 mr-2" />Finish</button>
        </div>
      </footer>
    </div>
  );
};
