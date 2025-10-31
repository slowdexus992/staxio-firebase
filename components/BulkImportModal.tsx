
import React, { useState, useCallback } from 'react';
import { useUI } from '../contexts/UIContext';
import { useModal } from '../contexts/ModalContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useToast } from '../contexts/ToastContext';
import { type ExtractedProduct } from '../types';
import { Spinner } from './Spinner';
import { XIcon, UploadIcon, ArrowDownTrayIcon } from './Icons';
import Papa from 'papaparse';

export const BulkImportModal: React.FC<{ 
    isOpen: boolean; 
    onClose: () => void; 
    onComplete: (products: ExtractedProduct[]) => void;
}> = ({ isOpen, onClose, onComplete }) => {
    const { addToast } = useToast();
    const { t } = useLanguage();
    const [isProcessing, setIsProcessing] = useState(false);
    const [fileName, setFileName] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const handleFileSelect = (files: FileList | null) => {
        const file = files?.[0];
        if (file) {
            setFileName(file.name);
            setError(null);
            setIsProcessing(true);

            Papa.parse<ExtractedProduct>(file, {
                header: true,
                skipEmptyLines: true,
                transformHeader: (header) => header.trim().replace(/^\uFEFF/, ''),
                complete: (results) => {
                    const requiredHeaders = ['product', 'brand', 'color', 'size', 'supplierCode'];
                    const actualHeaders = results.meta.fields || [];

                    const missingHeaders = requiredHeaders.filter(h => !actualHeaders.includes(h));

                    if (missingHeaders.length > 0) {
                        setError(`CSV file is missing required headers: ${missingHeaders.join(', ')}`);
                        setIsProcessing(false);
                        return;
                    }
                    
                    if (results.errors.length > 0) {
                        setError(`Error parsing row ${results.errors[0].row}: ${results.errors[0].message}`);
                        setIsProcessing(false);
                        return;
                    }

                    addToast(`Successfully parsed ${results.data.length} products.`, 'success');
                    onComplete(results.data);
                    setIsProcessing(false);
                },
                error: (err) => {
                    setError(err.message);
                    setIsProcessing(false);
                }
            });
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
        handleDragLeave(e);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            handleFileSelect(e.dataTransfer.files);
            e.dataTransfer.clearData();
        }
    };
    
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-4" onClick={onClose}>
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-lg p-6 sm:p-8" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-start">
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{t('bulkImport.title')}</h2>
                    <button onClick={onClose} className="p-2 -mt-2 -mr-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
                        <XIcon className="h-6 w-6 text-gray-500" />
                    </button>
                </div>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">{t('bulkImport.description')}</p>
                
                <a 
                    href="/data/master-product-list.csv" 
                    download="product_template.csv"
                    className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-primary-600 dark:text-primary-400 hover:underline"
                >
                    <ArrowDownTrayIcon className="w-4 h-4" />
                    {t('bulkImport.downloadTemplate')}
                </a>

                <div className="mt-6">
                    <div 
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop}
                        className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-8 transition-colors duration-200 text-center"
                    >
                        <input type="file" id="csv-upload" className="hidden" onChange={(e) => handleFileSelect(e.target.files)} accept=".csv" />
                        <label htmlFor="csv-upload" className="cursor-pointer flex flex-col items-center">
                            {isProcessing ? (
                                <>
                                    <Spinner className="w-10 h-10" />
                                    <span className="mt-2 text-sm font-semibold text-primary-600 dark:text-primary-400">{t('bulkImport.processing')}</span>
                                </>
                            ) : (
                                <>
                                    <UploadIcon className="w-10 h-10 text-gray-400 dark:text-gray-500" />
                                    <span className="mt-2 text-sm font-semibold text-primary-600 dark:text-primary-400">{t('bulkImport.uploadInstruction')}</span>
                                </>
                            )}
                        </label>
                    </div>
                     {fileName && !isProcessing && (
                        <div className="mt-4 text-center text-sm font-medium">{fileName}</div>
                    )}
                </div>

                {error && <p className="mt-4 text-sm text-red-600 dark:text-red-400 text-center">{error}</p>}
            </div>
        </div>
    )
}
