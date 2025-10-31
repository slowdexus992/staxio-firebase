

import React from 'react';
import { useModal } from '../contexts/ModalContext';
import { type InvoiceItem, type MasterProduct } from '../types';
import { BarcodeIcon, DocumentTextIcon, XIcon } from './Icons';

export const DefineFromInvoiceModal: React.FC<{ isOpen: boolean; onClose: () => void; }> = ({ isOpen, onClose }) => {
    const { openModal, closeModal, itemsToDefine } = useModal();
    
    const handleDefine = (item: InvoiceItem) => {
        const prefill = (barcode: string) => {
            closeModal('barcodeScanner');
            const prefilledData: Partial<MasterProduct> = {
                upc: barcode,
                product: item.productName,
                supplierCode: item.supplierCode,
                sku: item.sku,
                brand: item.brand,
                color: item.color,
                size: item.size,
            };
            openModal('editMasterProduct', { 
                masterProductToEdit: prefilledData,
                isCreating: true
            });
        };

        if (item.upc) {
            prefill(item.upc);
        } else {
            openModal('barcodeScanner', { onBarcodeScanned: prefill });
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-4" onClick={onClose}>
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
                <header className="flex-shrink-0 flex justify-between items-center p-6 border-b border-gray-200 dark:border-gray-700">
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Define Products from Invoice</h2>
                    <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
                        <XIcon className="h-6 w-6 text-gray-500" />
                    </button>
                </header>
                <main className="flex-grow p-6 overflow-y-auto">
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                        The following products from the invoice were not found in your catalog. Scan their barcodes to define them.
                    </p>
                    {(itemsToDefine && itemsToDefine.length > 0) ? (
                        <ul className="space-y-3">
                            {itemsToDefine.map((item, index) => (
                                <li key={`${item.productName}-${index}`} className="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg flex justify-between items-center gap-4">
                                    <div>
                                        <p className="font-semibold text-gray-800 dark:text-gray-100">{item.productName}</p>
                                        <div className="text-xs text-gray-500 dark:text-gray-400 font-mono mt-1">
                                            {item.supplierCode && <span>Supplier: {item.supplierCode}</span>}
                                            {item.sku && <span className="ml-2">SKU: {item.sku}</span>}
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => handleDefine(item)}
                                        className="ml-4 flex-shrink-0 flex items-center gap-2 px-3 py-1.5 text-sm bg-blue-600 text-white font-semibold rounded-lg shadow-sm hover:bg-blue-700 transition-colors"
                                    >
                                        <BarcodeIcon className="w-4 h-4" />
                                        Define
                                    </button>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <div className="text-center py-10 px-4">
                            <DocumentTextIcon className="w-12 h-12 mx-auto text-gray-400" />
                            <h4 className="mt-2 font-semibold text-gray-800 dark:text-gray-100">No products to define.</h4>
                        </div>
                    )}
                </main>
                <footer className="flex-shrink-0 flex justify-end p-4 bg-gray-50 dark:bg-gray-900/50 border-t border-gray-200 dark:border-gray-700">
                     <button
                        onClick={onClose}
                        className="px-6 py-2 bg-primary-600 text-white font-semibold rounded-lg shadow-md hover:bg-primary-700"
                    >
                        Done
                    </button>
                </footer>
            </div>
        </div>
    );
};
