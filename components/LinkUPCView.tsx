
import React, { useState, useMemo, useCallback } from 'react';
import { useWorkspace } from '../contexts/WorkspaceContext';
import { useToast } from '../contexts/ToastContext';
import { BarcodeIcon, SearchIcon, LinkIcon, CheckCircleIcon } from './Icons';
import { Spinner } from './Spinner';
import { type MasterProduct } from '../types';

export const LinkUPCView: React.FC = () => {
    const { productCatalog, linkUpcToProduct } = useWorkspace();
    const { addToast } = useToast();

    const [scannedUpc, setScannedUpc] = useState<string>('');
    const [upcInput, setUpcInput] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedProduct, setSelectedProduct] = useState<MasterProduct | null>(null);
    const [unitsPerBox, setUnitsPerBox] = useState<number | ''>('');
    const [isLoading, setIsLoading] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);

    const handleUpcSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (upcInput.trim()) {
            // Check if this UPC already exists
            if (productCatalog.some(p => p.upc === upcInput.trim())) {
                addToast('This UPC already exists in the product catalog.', 'error');
                return;
            }
            setScannedUpc(upcInput.trim());
            setIsSuccess(false);
        }
    };
    
    const filteredProducts = useMemo(() => {
        if (!searchQuery.trim() || !scannedUpc) return [];
        const lowerQuery = searchQuery.toLowerCase();
        return productCatalog.filter(p => 
            p.product.toLowerCase().includes(lowerQuery) ||
            p.brand.toLowerCase().includes(lowerQuery) ||
            p.upc.toLowerCase().includes(lowerQuery) ||
            (p.supplierCode || '').toLowerCase().includes(lowerQuery)
        ).slice(0, 50); // Limit results for performance
    }, [searchQuery, productCatalog, scannedUpc]);

    const handleConfirmLink = async () => {
        if (!scannedUpc || !selectedProduct || !unitsPerBox || Number(unitsPerBox) <= 0) {
            addToast('Please enter a valid number of units per box (1 or more).', 'error');
            return;
        }
        setIsLoading(true);
        try {
            await linkUpcToProduct(scannedUpc, selectedProduct, Number(unitsPerBox));
            setIsSuccess(true);
            setTimeout(() => {
                resetState();
            }, 2000);
        } catch (e) {
            addToast(e instanceof Error ? e.message : 'Failed to link UPC', 'error');
        } finally {
            setIsLoading(false);
        }
    };

    const resetState = () => {
        setScannedUpc('');
        setUpcInput('');
        setSearchQuery('');
        setSelectedProduct(null);
        setUnitsPerBox('');
        setIsSuccess(false);
    };

    const renderStep1 = () => (
        <div>
            <h3 className="text-xl font-semibold mb-2 text-center">Step 1: Scan New UPC</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 text-center mb-4">Scan or enter the new barcode you want to add as an alias to an existing product.</p>
            <form onSubmit={handleUpcSubmit} className="flex gap-2">
                <input
                    type="text"
                    value={upcInput}
                    onChange={e => setUpcInput(e.target.value)}
                    placeholder="Scan or type UPC here..."
                    className="w-full px-4 py-3 bg-white dark:bg-gray-700 border-2 border-gray-300 dark:border-gray-600 rounded-lg text-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                    autoFocus
                />
                <button type="submit" className="p-4 bg-primary-600 text-white rounded-lg shadow-sm hover:bg-primary-700 disabled:bg-gray-400" disabled={!upcInput.trim()}>
                    <SearchIcon className="w-6 h-6" />
                </button>
            </form>
        </div>
    );
    
    const renderStep2 = () => (
        <div>
            <div className="mb-4 p-4 bg-green-50 dark:bg-green-900/20 border-l-4 border-green-500 rounded-r-lg">
                <p className="text-sm text-green-700 dark:text-green-300">New UPC to link:</p>
                <p className="font-mono text-lg font-bold text-green-800 dark:text-green-200">{scannedUpc}</p>
            </div>
            <h3 className="text-xl font-semibold mb-2">Step 2: Find Product to Link</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Search for the master product you want to associate this new UPC with.</p>
            <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search for existing product by name, brand, or UPC..."
                className="w-full px-4 py-3 bg-white dark:bg-gray-700 border-2 border-gray-300 dark:border-gray-600 rounded-lg text-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                autoFocus
            />
            <div className="mt-4 max-h-60 overflow-y-auto border border-gray-200 dark:border-gray-700 rounded-lg">
                {filteredProducts.map(p => (
                    <button
                        key={p.upc}
                        onClick={() => setSelectedProduct(p)}
                        className="w-full text-left p-3 hover:bg-gray-100 dark:hover:bg-gray-700/50 border-b border-gray-200 dark:border-gray-700 last:border-b-0"
                    >
                        <p className="font-semibold">{p.product}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{p.brand} / {p.upc}</p>
                    </button>
                ))}
            </div>
        </div>
    );

    const renderStep3 = () => (
        <div>
            <h3 className="text-xl font-semibold mb-4 text-center">Step 3: Confirm Link</h3>
            <div className="space-y-4 text-center">
                <div className="p-3 bg-gray-100 dark:bg-gray-700 rounded-lg">
                    <p className="text-sm text-gray-500">New UPC</p>
                    <p className="font-mono font-bold text-primary-600">{scannedUpc}</p>
                </div>
                <div className="text-2xl font-bold text-gray-400">&darr;</div>
                <div className="p-3 bg-gray-100 dark:bg-gray-700 rounded-lg">
                    <p className="text-sm text-gray-500">Links To Existing Product</p>
                    <p className="font-semibold text-primary-600">{selectedProduct?.product}</p>
                    <p className="text-xs font-mono">{selectedProduct?.brand} / {selectedProduct?.upc}</p>
                </div>
            </div>
            
            <div className="mt-6">
                <label htmlFor="unitsPerBox" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 text-center">
                    Units per Box/Case for this new UPC <span className="text-red-500">*</span>
                </label>
                <input
                    id="unitsPerBox"
                    type="number"
                    value={unitsPerBox}
                    onChange={(e) => setUnitsPerBox(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full px-4 py-3 bg-gray-100 dark:bg-gray-900 border-2 border-transparent rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                    placeholder="e.g., 12"
                    min="1"
                    required
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 text-center">If this UPC represents a case of 12 items, enter 12.</p>
            </div>

            <div className="mt-8 flex justify-center gap-4">
                <button onClick={() => setSelectedProduct(null)} className="px-6 py-2 rounded-lg bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-100 font-semibold">
                    Back to Search
                </button>
                <button
                    onClick={handleConfirmLink}
                    className="px-6 py-2 rounded-lg bg-green-600 text-white font-semibold flex items-center gap-2"
                    disabled={isLoading || !unitsPerBox || Number(unitsPerBox) <= 0}
                >
                    {isLoading ? <Spinner className="w-5 h-5"/> : <LinkIcon className="w-5 h-5"/>}
                    Confirm Link
                </button>
            </div>
        </div>
    );
    
    const renderSuccess = () => (
        <div className="text-center transition-opacity duration-500">
            <CheckCircleIcon className="w-24 h-24 text-green-500 mx-auto animate-pulse"/>
            <h3 className="text-2xl font-bold mt-4 text-gray-900 dark:text-white">Link Created!</h3>
            <p className="text-gray-600 dark:text-gray-400 mt-2">UPC <span className="font-mono">{scannedUpc}</span> is now linked to <span className="font-semibold">{selectedProduct?.product}</span>.</p>
        </div>
    );

    let content;
    if (isSuccess) {
        content = renderSuccess();
    } else if (selectedProduct) {
        content = renderStep3();
    } else if (scannedUpc) {
        content = renderStep2();
    } else {
        content = renderStep1();
    }

    return (
        <div className="w-full h-full p-4 sm:p-6 lg:p-8 flex flex-col bg-gray-50 dark:bg-gray-900">
            <header className="flex-shrink-0 mb-8 flex items-center gap-4">
                <div className="p-3 bg-primary-100 dark:bg-primary-900/50 rounded-full">
                    <LinkIcon className="w-8 h-8 text-primary-600 dark:text-primary-400" />
                </div>
                <div>
                    <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Link UPC to Product</h2>
                    <p className="text-gray-500 dark:text-gray-400 mt-1">Create a new barcode alias for an existing product in your catalog.</p>
                </div>
            </header>
            <main className="flex-grow flex items-center justify-center">
                <div className="w-full max-w-xl bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-xl">
                    {content}
                </div>
            </main>
        </div>
    );
};
