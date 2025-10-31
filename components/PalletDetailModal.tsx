

import React, { useMemo, useState, useEffect } from 'react';
import { type InventoryItem, type PalletLocation, type MasterProduct } from '../types';
import { useModal } from '../contexts/ModalContext';
import { useWorkspace } from '../contexts/WorkspaceContext';
import { XMarkIcon, ArchiveBoxIcon, ArrowsRightLeftIcon } from './Icons';
import { MANUAL_ENTRY_PLACEHOLDER } from '../constants';
import * as inventoryService from '../services/inventoryService';
import { Spinner } from './Spinner';

interface PalletDetailModalProps {
  location: PalletLocation | null;
  onClose: () => void;
  onViewDetails: (upc: string) => void;
  onTransfer: (location: PalletLocation) => void;
}

export const PalletDetailModal: React.FC<PalletDetailModalProps> = ({ location, onClose, onViewDetails, onTransfer }) => {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { productCatalog } = useWorkspace();

  const productMap = useMemo(() => new Map(productCatalog.map(p => [p.upc, p])), [productCatalog]);

  useEffect(() => {
    if (location) {
        setIsLoading(true);
        const locationKey = `${location.warehouseId}-${location.shelfId}-${location.level}`;
        inventoryService.getItemsAtLocation(locationKey)
          .then(setItems)
          .catch(console.error)
          .finally(() => setIsLoading(false));
    }
  }, [location]);

  if (!location) return null;

  const handleTransferClick = () => {
    onTransfer(location);
  };

  const handleItemClick = (upc: string) => {
    onViewDetails(upc);
    onClose();
  }
  
  const locationName = `${location.warehouseId} / ${location.shelfId} / Level ${location.level}`;
  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-4"
      onClick={onClose}
      aria-modal="true"
      role="dialog"
    >
      <div
        className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col transform transition-all"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-start justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Location Contents</h2>
            <p className="mt-1 text-md font-semibold text-primary-600 dark:text-primary-400">
              {locationName}
            </p>
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
            <XMarkIcon className="h-6 w-6 text-gray-500 dark:text-gray-400" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto">
            <div className="mb-6 grid grid-cols-2 gap-4 text-center">
                <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Total Qty</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">{totalQuantity.toLocaleString()}</p>
                </div>
                <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Product Variety</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">{items.length}</p>
                </div>
            </div>

            <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4">Items at this Location ({items.length})</h3>
            {isLoading ? <div className="flex justify-center items-center py-8"><Spinner /></div> : (
              <div className="space-y-4">
                  {items.map(item => {
                      const productInfo = productMap.get(item.upc);
                      if (!productInfo) return null;

                      return (
                      <button 
                        key={item.id} 
                        onClick={() => handleItemClick(item.upc)}
                        className="w-full text-left flex items-start p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                      >
                          {productInfo.imageUrl === MANUAL_ENTRY_PLACEHOLDER ? (
                              <div className="w-20 h-20 bg-gray-200 dark:bg-gray-600 rounded-md mr-4 flex items-center justify-center flex-shrink-0">
                                  <ArchiveBoxIcon className="w-10 h-10 text-gray-400 dark:text-gray-500" />
                              </div>
                          ) : (
                              <img src={productInfo.imageUrl} alt={productInfo.product} className="w-20 h-20 object-cover rounded-md mr-4 border border-gray-200 dark:border-gray-600 flex-shrink-0" />
                          )}
                          <div className="flex-grow grid grid-cols-2 gap-x-4 gap-y-1">
                              <p className="font-bold text-gray-800 dark:text-gray-100 col-span-2">{productInfo.product}</p>
                              <p className="text-sm text-gray-600 dark:text-gray-300">Brand: <span className="font-medium text-gray-800 dark:text-gray-100">{productInfo.brand || 'N/A'}</span></p>
                              <p className="text-sm text-gray-600 dark:text-gray-300">Color: <span className="font-medium text-gray-800 dark:text-gray-100">{productInfo.color}</span></p>
                              <p className="text-sm text-gray-600 dark:text-gray-300">Size: <span className="font-medium text-gray-800 dark:text-gray-100">{productInfo.size || 'N/A'}</span></p>
                              <p className="text-sm text-gray-600 dark:text-gray-300">UPC: <span className="font-medium text-gray-800 dark:text-gray-100">{item.upc || 'N/A'}</span></p>
                          </div>
                          <div className="text-right flex-shrink-0 ml-4">
                              <p className="text-lg font-bold text-primary-600 dark:text-primary-400">{item.quantity.toLocaleString()}</p>
                              <p className="text-sm text-gray-500 dark:text-gray-400">units</p>
                          </div>
                      </button>
                  )})}
              </div>
            )}
        </div>

        <div className="p-4 bg-gray-50 dark:bg-gray-900/50 border-t border-gray-200 dark:border-gray-700 flex justify-between items-center">
             <button
                onClick={handleTransferClick}
                className="flex items-center px-4 py-2 bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300 font-semibold rounded-lg shadow-sm hover:bg-blue-200 dark:hover:bg-blue-900/80 focus:outline-none focus:ring-2 focus:ring-blue-500 active:scale-95 transition-transform"
            >
                <ArrowsRightLeftIcon className="w-5 h-5 mr-2" />
                Transfer Contents
            </button>
            <button
                onClick={onClose}
                className="px-6 py-2 bg-primary-600 text-white font-semibold rounded-lg shadow-md hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-opacity-75 active:scale-95 transition-transform"
            >
                Close
            </button>
        </div>
      </div>
    </div>
  );
};