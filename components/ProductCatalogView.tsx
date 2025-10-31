import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import type { DocumentSnapshot } from '@firebase/firestore';
import { useVirtualizer } from '@tanstack/react-virtual';
import { type MasterProduct } from '../types';
import * as productService from '../services/productService';
import { ArchiveBoxIcon, MagnifyingGlassIcon, PencilIcon, TrashIcon, EyeIcon, ArrowDownTrayIcon } from './Icons';
import { Spinner } from './Spinner';
import { MANUAL_ENTRY_PLACEHOLDER } from '../constants';
import { useWorkspace } from '../contexts/WorkspaceContext';
import { useUI } from '../contexts/UIContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useModal } from '../contexts/ModalContext';

const PAGE_SIZE = 50;

interface ProductCatalogViewProps {
  onViewDetails: (upc: string) => void;
  onEditMasterProduct: (product: MasterProduct | null) => void;
  onDeleteMasterProduct: (upc: string) => void;
}

export const ProductCatalogView: React.FC<ProductCatalogViewProps> = ({ onViewDetails, onEditMasterProduct, onDeleteMasterProduct }) => {
    const { productSummaries } = useWorkspace();
    const { openModal } = useModal();
    const { t } = useLanguage();
    const { viewState } = useUI();
    
    const [products, setProducts] = useState<MasterProduct[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [debouncedQuery, setDebouncedQuery] = useState('');

    const [isLoading, setIsLoading] = useState(true);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [lastVisibleDoc, setLastVisibleDoc] = useState<DocumentSnapshot | null>(null);
    const [hasMore, setHasMore] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [filter, setFilter] = useState(viewState.list?.filter || 'all');
    
    const summaryMap = useMemo(() => new Map(productSummaries.map(s => [s.id, s.totalQuantity])), [productSummaries]);

    const parentRef = useRef<HTMLDivElement>(null);
    const rowVirtualizer = useVirtualizer({
      count: hasMore ? products.length + 1 : products.length,
      getScrollElement: () => parentRef.current,
      estimateSize: () => 73, // Height of a row
      overscan: 5,
    });

    const fetcher = useCallback(async (query: string, currentFilter: string, loadMore = false) => {
        if (loadMore && !hasMore) return;

        if (!loadMore) {
            setIsLoading(true);
        } else {
            setIsLoadingMore(true);
        }
        setError(null);

        try {
            const result = await productService.getPaginatedMasterProducts({
                limit: PAGE_SIZE,
                searchQuery: query,
                startAfterDoc: loadMore ? lastVisibleDoc! : undefined,
            });
            
            let finalProducts = result.products;
            if (currentFilter === 'low_stock') {
                finalProducts = result.products.filter(p => {
                    const qty = summaryMap.get(p.upc) || 0;
                    return p.lowStockThreshold && qty > 0 && qty <= p.lowStockThreshold;
                });
            }

            setProducts(prev => loadMore ? [...prev, ...finalProducts] : finalProducts);
            setLastVisibleDoc(result.lastVisible);
            setHasMore(result.products.length === PAGE_SIZE);

        } catch (err) {
            console.error("Error fetching products:", err);
            setError("Failed to load products. Ensure the 'product_lowercase' field and index have been created in Firestore.");
        } finally {
            setIsLoading(false);
            setIsLoadingMore(false);
        }
    }, [lastVisibleDoc, hasMore, summaryMap]);
    
    // Effect for handling search query and filter changes
    useEffect(() => {
        setProducts([]);
        setLastVisibleDoc(null);
        setHasMore(true);
        fetcher(debouncedQuery, filter, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [debouncedQuery, filter]);

    const handleLoadMore = useCallback(() => {
        if (!isLoadingMore && hasMore) {
            fetcher(debouncedQuery, filter, true);
        }
    }, [isLoadingMore, hasMore, fetcher, debouncedQuery, filter]);

    useEffect(() => {
        const [lastItem] = [...rowVirtualizer.getVirtualItems()].reverse();
        if (!lastItem) return;

        if (lastItem.index >= products.length - 1 && hasMore && !isLoadingMore) {
            handleLoadMore();
        }
    }, [rowVirtualizer.getVirtualItems(), products.length, hasMore, isLoadingMore, handleLoadMore]);

    // Debounce search input
    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedQuery(searchQuery);
        }, 300); 
        return () => clearTimeout(handler);
    }, [searchQuery]);
    

    const handleDelete = (product: MasterProduct) => {
        if (window.confirm(`Are you sure you want to delete "${product.product}" from the catalog? This cannot be undone and may affect historical data.`)) {
            onDeleteMasterProduct(product.upc);
        }
    };

    return (
      <div className="w-full h-full p-4 sm:p-6 flex flex-col bg-gray-50 dark:bg-gray-900">
            <header className="flex-shrink-0 mb-6">
                 <div className="flex flex-wrap justify-between items-center gap-4">
                    <div>
                        <h2 className="text-3xl font-bold text-gray-900 dark:text-white">{t('nav.catalog')}</h2>
                        <p className="text-gray-500 dark:text-gray-400 mt-1">Search and manage all master product definitions.</p>
                    </div>
                     <button
                        onClick={() => openModal('bulkImport')}
                        className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700"
                    >
                        <ArrowDownTrayIcon className="w-5 h-5"/>
                        {t('bulkImport.importProducts')}
                    </button>
                </div>
                <div className="mt-4 relative">
                    <input
                        type="text"
                        placeholder="Search by product name..."
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 rounded-lg border border-gray-300 dark:border-gray-600 focus:outline-none focus:ring-2 focus:ring-primary-500"
                        aria-label="Search products"
                    />
                     <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
                    </div>
                </div>
            </header>

            <main className="flex-grow overflow-hidden flex flex-col">
                 {isLoading ? (
                    <div className="flex-grow flex justify-center items-center"><Spinner /></div>
                 ) : error ? (
                    <div className="text-center py-16 px-6 flex-grow flex flex-col justify-center items-center bg-white dark:bg-gray-800 rounded-lg shadow-md">
                        <ArchiveBoxIcon className="mx-auto h-16 w-16 text-red-400" />
                        <h3 className="mt-4 text-xl font-medium text-red-600 dark:text-red-400">Error Loading Products</h3>
                        <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{error}</p>
                    </div>
                 ) : products.length === 0 ? (
                    <div className="text-center py-16 px-6 flex-grow flex flex-col justify-center items-center bg-white dark:bg-gray-800 rounded-lg shadow-md">
                         <ArchiveBoxIcon className="mx-auto h-16 w-16 text-gray-400" />
                         <h3 className="mt-4 text-xl font-medium text-gray-900 dark:text-white">No Products Found</h3>
                         <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                             {debouncedQuery ? "No products match your search." : "Your catalog is empty. Add a product to get started."}
                         </p>
                    </div>
                 ) : (
                    <div ref={parentRef} className="overflow-auto bg-white dark:bg-gray-800 rounded-lg shadow-md h-full">
                        <table className="min-w-full relative">
                            <thead className="bg-gray-50 dark:bg-gray-700 sticky top-0 z-10">
                                <tr className="flex w-full">
                                    <th scope="col" className="px-4 py-3 w-16 flex-shrink-0"><span className="sr-only">Image</span></th>
                                    <th scope="col" className="px-4 py-3 flex-1 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Product</th>
                                    <th scope="col" className="px-4 py-3 w-32 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Brand</th>
                                    <th scope="col" className="px-4 py-3 w-32 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">SKU</th>
                                    <th scope="col" className="px-4 py-3 w-40 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">UPC</th>
                                    <th scope="col" className="px-4 py-3 w-32 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Supplier Code</th>
                                    <th scope="col" className="px-4 py-3 w-24 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Total Qty</th>
                                    <th scope="col" className="px-4 py-3 w-32 text-center text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white dark:bg-gray-800" style={{ height: `${rowVirtualizer.getTotalSize()}px`, position: 'relative' }}>
                                {rowVirtualizer.getVirtualItems().map(virtualItem => {
                                    const isLoaderRow = virtualItem.index > products.length - 1;
                                    const product = products[virtualItem.index];

                                    if (isLoaderRow) {
                                      return hasMore ? (
                                        <tr key="loader" style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: `${virtualItem.size}px`, transform: `translateY(${virtualItem.start}px)` }} className="flex items-center justify-center w-full">
                                          <td colSpan={8} className="p-4 text-center"><Spinner /></td>
                                        </tr>
                                      ) : null;
                                    }
                                    
                                    return (
                                    <tr key={product.upc} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: `${virtualItem.size}px`, transform: `translateY(${virtualItem.start}px)` }} className="flex w-full items-center border-b border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                                        <td className="px-4 py-3 w-16 flex-shrink-0">
                                            {product.imageUrl && product.imageUrl !== MANUAL_ENTRY_PLACEHOLDER ? (
                                                <img src={product.imageUrl} alt={product.product} className="h-10 w-10 rounded-md object-cover" />
                                            ) : (
                                                <div className="h-10 w-10 rounded-md bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
                                                    <ArchiveBoxIcon className="h-6 w-6 text-gray-400" />
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 flex-1 whitespace-nowrap min-w-0">
                                            <div className="text-sm font-medium text-gray-900 dark:text-white truncate" title={product.product}>{product.product}</div>
                                            <div className="text-xs text-gray-500 dark:text-gray-400 truncate">{product.color}, {product.size}</div>
                                        </td>
                                        <td className="px-4 py-3 w-32 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400 truncate">
                                            {product.brand}
                                        </td>
                                        <td className="px-4 py-3 w-32 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400 font-mono truncate">
                                            {product.sku || 'N/A'}
                                        </td>
                                        <td className="px-4 py-3 w-40 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400 font-mono truncate">
                                            {product.upc}
                                        </td>
                                        <td className="px-4 py-3 w-32 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400 font-mono truncate">
                                            {product.supplierCode || 'N/A'}
                                        </td>
                                        <td className="px-4 py-3 w-24 whitespace-nowrap text-right text-sm font-semibold text-primary-600 dark:text-primary-400">
                                            {(summaryMap.get(product.upc) || 0).toLocaleString()}
                                        </td>
                                        <td className="px-4 py-3 w-32 whitespace-nowrap text-center text-sm font-medium">
                                            <button onClick={() => onViewDetails(product.upc)} className="text-gray-500 hover:text-primary-700 dark:text-gray-400 dark:hover:text-primary-300 p-2 transition-colors" title="View Details">
                                                <EyeIcon className="w-5 h-5"/>
                                            </button>
                                            <button onClick={() => onEditMasterProduct(product)} className="text-gray-500 hover:text-blue-700 dark:text-gray-400 dark:hover:text-blue-400 p-2 ml-2 transition-colors" title="Edit Master Product">
                                                <PencilIcon className="w-5 h-5" />
                                            </button>
                                            <button onClick={() => handleDelete(product)} className="text-gray-500 hover:text-red-700 dark:text-gray-400 dark:hover:text-red-400 p-2 ml-2 transition-colors" title="Delete Master Product">
                                                <TrashIcon className="w-5 h-5" />
                                            </button>
                                        </td>
                                    </tr>
                                )})}
                            </tbody>
                        </table>
                    </div>
                 )}
            </main>
      </div>
    );
};