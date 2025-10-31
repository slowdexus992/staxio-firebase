

import React, { useMemo } from 'react';
import { useWorkspace } from '../contexts/WorkspaceContext';
import { type MasterProduct, type Shipment } from '../types';
import { MagnifyingGlassIcon, XMarkIcon } from './Icons';

interface SearchResultsViewProps {
  isOpen: boolean;
  onClose: () => void;
  query: string;
  onViewDetails: (upc: string) => void;
}

export const SearchResultsView: React.FC<SearchResultsViewProps> = ({ isOpen, onClose, query, onViewDetails }) => {
  const { productCatalog, shipments, productSummaries } = useWorkspace();
  const lowerCaseQuery = query.toLowerCase();

  const filteredProducts = useMemo(() => {
    if (!query) return [];
    return productCatalog.filter(item =>
      item.product.toLowerCase().includes(lowerCaseQuery) ||
      (item.brand || '').toLowerCase().includes(lowerCaseQuery) ||
      (item.upc || '').toLowerCase().includes(lowerCaseQuery)
    );
  }, [query, productCatalog]);

  const filteredShipments = useMemo(() => {
    if (!query) return [];
    return shipments.filter(shipment =>
      shipment.name.toLowerCase().includes(lowerCaseQuery)
    );
  }, [query, shipments]);

  const summaryMap = useMemo(() => new Map(productSummaries.map(s => [s.id, s.totalQuantity])), [productSummaries]);
  const hasResults = filteredProducts.length > 0 || filteredShipments.length > 0;

  if (!isOpen) {
    return null;
  }

  return (
     <div 
        className="fixed inset-0 bg-black bg-opacity-60 z-50 flex flex-col items-center justify-start pt-16 sm:pt-24 p-4"
        onClick={onClose}
        aria-modal="true"
        role="dialog"
    >
      <div 
        className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[80vh] flex flex-col transform transition-all"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-start justify-between p-6 border-b border-gray-200 dark:border-gray-700">
            <div>
                 <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                    Search Results for "{query}"
                </h2>
            </div>
            <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                <XMarkIcon className="h-6 w-6 text-gray-500 dark:text-gray-400" />
            </button>
        </div>
        <div className="flex-grow overflow-y-auto p-6">
          {hasResults ? (
            <div className="space-y-8">
              {filteredProducts.length > 0 && (
                <section>
                  <h3 className="text-xl font-semibold mb-4 text-gray-800 dark:text-gray-200">Products ({filteredProducts.length})</h3>
                  <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg shadow-inner">
                     <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                        <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                            {filteredProducts.map(item => (
                                <tr key={item.upc} onClick={() => onViewDetails(item.upc)} className="hover:bg-gray-100 dark:hover:bg-gray-700/50 cursor-pointer">
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="text-sm font-medium text-gray-900 dark:text-white">{item.product}</div>
                                        <div className="text-xs text-gray-500 dark:text-gray-400">{item.brand}</div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400 font-mono">{item.upc}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-semibold text-primary-600 dark:text-primary-400">
                                        {(summaryMap.get(item.upc) || 0).toLocaleString()} units
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                     </table>
                  </div>
                </section>
              )}

              {filteredShipments.length > 0 && (
                <section>
                  <h3 className="text-xl font-semibold mb-4 text-gray-800 dark:text-gray-200">Shipments ({filteredShipments.length})</h3>
                   <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg shadow-inner">
                     <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                        <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                            {filteredShipments.map(shipment => (
                                <tr key={shipment.id} className="hover:bg-gray-100 dark:hover:bg-gray-700/50">
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="text-sm font-medium text-gray-900 dark:text-white">{shipment.name}</div>
                                        <div className="text-xs text-gray-500 dark:text-gray-400">{new Date(shipment.createdAt).toLocaleDateString()}</div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">Items: {shipment.itemsReceived.length}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">Total Qty: {shipment.itemsReceived.reduce((acc, item) => acc + item.quantity, 0).toLocaleString()}</td>
                                </tr>
                            ))}
                        </tbody>
                     </table>
                  </div>
                </section>
              )}
            </div>
          ) : (
            <div className="text-center py-16 flex-grow flex flex-col items-center justify-center">
              <MagnifyingGlassIcon className="mx-auto h-16 w-16 text-gray-400" />
              <h3 className="mt-4 text-xl font-medium text-gray-900 dark:text-white">No Results Found</h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Your search for "{query}" did not match any products or shipments.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};