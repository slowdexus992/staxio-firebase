
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useUI } from '../contexts/UIContext';
import { useWorkspace } from '../contexts/WorkspaceContext';
import { useLanguage } from '../contexts/LanguageContext';
import { type ExtractedProduct } from '../types';
import { BoxIcon, CheckCircleIcon, ExclamationTriangleIcon } from './Icons';
import { useToast } from '../contexts/ToastContext';
import { Spinner } from './Spinner';

const CHUNK_SIZE = 50;

type ProgressState = {
    processed: number;
    total: number;
    message: string;
    isError: boolean;
    isPaused: boolean;
};

export const ProductStagingView: React.FC = () => {
    const { viewState, setUIState, setMainView } = useUI();
    const { batchCreateMasterProducts, isOnline } = useWorkspace();
    const { t } = useLanguage();
    const { addToast } = useToast();

    const [progress, setProgress] = useState<ProgressState | null>(null);
    const [isComplete, setIsComplete] = useState(false);
    
    // Using a ref for the queue to prevent re-renders on every chunk processed
    const queueRef = useRef<ExtractedProduct[]>([]);
    
    const stagedProducts = viewState.productStaging?.stagedProducts;

    const processNextChunk = useCallback(async () => {
        if (queueRef.current.length === 0) {
            setIsComplete(true);
            setProgress(null);
            addToast(t('bulkImport.allProductsCreated'), 'success');
            setUIState(prev => ({ ...prev, viewState: { ...prev.viewState, productStaging: { stagedProducts: [] } } }));
            return;
        }

        if (!isOnline) {
            setProgress(prev => prev ? { ...prev, isPaused: true, isError: true, message: "Connection lost. Paused..." } : null);
            return;
        }

        const chunk = queueRef.current.slice(0, CHUNK_SIZE);

        try {
            await batchCreateMasterProducts(chunk);
            
            // Success, update progress and queue
            queueRef.current.splice(0, CHUNK_SIZE);
            setProgress(prev => prev ? {
                ...prev,
                processed: prev.processed + chunk.length,
                message: 'Creating...',
                isError: false,
                isPaused: false,
            } : null);
            
            // Process next chunk after a short delay to allow UI to update
            setTimeout(processNextChunk, 50);

        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
            const isNetworkError = errorMessage.toLowerCase().includes('connection failed') || errorMessage.toLowerCase().includes('network-request-failed');
            
            if (isNetworkError) {
                setProgress(prev => prev ? { ...prev, isPaused: true, isError: true, message: "Connection lost. Paused..." } : null);
            } else {
                 setProgress(prev => prev ? { ...prev, isError: true, isPaused: true, message: `An error occurred: ${errorMessage}. Paused.` } : null);
                 addToast(`An error occurred: ${errorMessage}`, 'error');
            }
        }
    }, [batchCreateMasterProducts, isOnline, addToast, t, setUIState]);

    // Effect to resume when connection is restored
    useEffect(() => {
        if (progress?.isPaused && isOnline) {
            setProgress(p => p ? { ...p, isPaused: false, isError: false, message: "Connection restored. Resuming..." } : null);
            processNextChunk();
        }
    }, [isOnline, progress, processNextChunk]);

    const handleCreateAll = () => {
        if (!stagedProducts || stagedProducts.length === 0) return;
        
        queueRef.current = [...stagedProducts];
        setIsComplete(false);
        setProgress({
            processed: 0,
            total: stagedProducts.length,
            message: 'Starting...',
            isError: false,
            isPaused: false
        });
        
        processNextChunk();
    };
    
    if (isComplete) {
        return (
            <div className="w-full h-full flex flex-col items-center justify-center text-center p-8 bg-gray-50 dark:bg-gray-900">
                <div className="bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-xl">
                    <CheckCircleIcon className="w-16 h-16 text-green-500 mx-auto" />
                    <h2 className="mt-4 text-2xl font-bold text-gray-900 dark:text-white">
                        {t('bulkImport.allProductsCreated')}
                    </h2>
                    <p className="mt-2 text-gray-500 dark:text-gray-400">
                        {t('bulkImport.allProductsCreatedDescription')}
                    </p>
                    <button
                        onClick={() => setMainView('list')}
                        className="mt-6 px-6 py-2 bg-primary-600 text-white font-semibold rounded-lg shadow-md hover:bg-primary-700"
                    >
                        Return to Catalog
                    </button>
                </div>
            </div>
        )
    }

    if (!stagedProducts) {
        return (
            <div className="w-full h-full flex flex-col items-center justify-center text-center p-8">
                <Spinner />
                <p className="mt-4 text-gray-500">Loading staged products...</p>
            </div>
        );
    }
    
    if (stagedProducts.length === 0 && !progress) {
        return (
             <div className="w-full h-full flex flex-col items-center justify-center text-center p-8 bg-gray-50 dark:bg-gray-900">
                <div className="bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-xl">
                    <BoxIcon className="w-16 h-16 text-gray-400 mx-auto" />
                    <h2 className="mt-4 text-2xl font-bold text-gray-900 dark:text-white">
                        Nothing to Stage
                    </h2>
                    <p className="mt-2 text-gray-500 dark:text-gray-400">
                        Import a CSV file from the Product Catalog to stage new products.
                    </p>
                    <button
                        onClick={() => setMainView('list')}
                        className="mt-6 px-6 py-2 bg-primary-600 text-white font-semibold rounded-lg shadow-md hover:bg-primary-700"
                    >
                        Go to Catalog
                    </button>
                </div>
            </div>
        )
    }

    return (
        <div className="w-full h-full p-4 sm:p-6 lg:p-8 bg-gray-50 dark:bg-gray-900 overflow-y-auto">
            <header className="mb-8">
                <h2 className="text-3xl font-bold text-gray-900 dark:text-white">{t('bulkImport.stagingTitle')}</h2>
                <p className="text-gray-500 dark:text-gray-400 mt-1">{t('bulkImport.stagingDescription')}</p>
            </header>
            
            <div className="mb-6 text-center max-w-2xl mx-auto">
                 {progress ? (
                    <div className="space-y-3">
                        <div className="flex justify-between items-baseline">
                             <span className={`text-sm font-semibold ${progress.isError ? 'text-red-500' : 'text-gray-600 dark:text-gray-300'}`}>
                                {progress.message}
                            </span>
                            <span className="text-sm font-bold text-gray-800 dark:text-gray-200">
                                {progress.processed} / {progress.total}
                            </span>
                        </div>
                        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-4 overflow-hidden">
                            <div
                                className={`h-4 rounded-full transition-all duration-500 ${progress.isError ? 'bg-red-500' : 'bg-primary-600'}`}
                                style={{ width: `${(progress.processed / progress.total) * 100}%` }}
                            />
                        </div>
                    </div>
                ) : (
                    <button
                        onClick={handleCreateAll}
                        className="px-8 py-3 bg-primary-600 text-white font-semibold rounded-lg shadow-lg hover:bg-primary-700 flex items-center justify-center w-full max-w-md mx-auto"
                    >
                        <BoxIcon className="w-6 h-6 mr-2" />
                        {t('bulkImport.addAllToCatalog', { count: stagedProducts.length })}
                    </button>
                )}
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md">
                <h3 className="text-lg font-semibold p-4 border-b border-gray-200 dark:border-gray-700">
                    {t('bulkImport.itemsToCreate')} ({stagedProducts.length})
                </h3>
                <div className="max-h-[60vh] overflow-y-auto">
                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                        <thead className="bg-gray-50 dark:bg-gray-700 sticky top-0">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Product</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Brand</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Supplier Code</th>
                            </tr>
                        </thead>
                         <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                            {stagedProducts.map((product, index) => (
                                <tr key={`${product.supplierCode}-${product.product}-${index}`}>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="text-sm font-medium text-gray-900 dark:text-white">{product.product}</div>
                                        <div className="text-xs text-gray-500 dark:text-gray-400">{product.color}, {product.size}</div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{product.brand}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400 font-mono">{product.supplierCode || 'N/A'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};
