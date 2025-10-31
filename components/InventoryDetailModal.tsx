

import React, { useState, useEffect, useMemo } from 'react';
import * as inventoryService from '../services/inventoryService';
import { useWorkspace } from '../contexts/WorkspaceContext';
import { useUI } from '../contexts/UIContext';
import { type PalletLocation, type AggregatedProduct, type HydratedInventoryItem, type MasterProduct, InventoryItem } from '../types';
import { XMarkIcon, ArchiveBoxIcon, PencilIcon, MinusCircleIcon, PlusCircleIcon } from './Icons';
import { MANUAL_ENTRY_PLACEHOLDER } from '../constants';
import { Spinner } from './Spinner';

interface InventoryDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  productUpc: string | null;
  onEditItem: (item: HydratedInventoryItem) => void;
  onLogExit: (item: AggregatedProduct) => void;
  onAddStock: (item: AggregatedProduct) => void;
  onEditMasterProduct: (product: MasterProduct) => void;
}

export const InventoryDetailModal: React.FC<InventoryDetailModalProps> = ({ isOpen, onClose, productUpc, onEditItem, onLogExit, onAddStock, onEditMasterProduct }) => {
  const { productCatalog } = useWorkspace();
  const { setMainView, setUIState } = useUI();
  const [instances, setInstances] = useState<HydratedInventoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Fetch inventory locations when the modal is opened with a UPC
  useEffect(() => {
    if (isOpen && productUpc) {
        setIsLoading(true);
        inventoryService.getInventoryForProduct(productUpc)
            .then(setInstances)
            .catch(console.error)
            .finally(() => setIsLoading(false));
    } else {
        setInstances([]); // Reset on close
    }
  }, [isOpen, productUpc]);

  // Get the canonical MasterProduct definition from context
  const masterProduct = useMemo(() => {
    return productCatalog.find(p => p.upc === productUpc);
  }, [productCatalog, productUpc]);

  // Create a unified view model for the aggregated product
  const aggregatedItem = useMemo<AggregatedProduct | null>(() => {
    // We need both the master definition and the fetched locations to build the view
    if (!productUpc || !masterProduct) return null;

    const totalQuantity = instances.reduce((sum, item) => sum + item.quantity, 0);
    // Find the first available image from any location, falling back to master product image
    const imageUrl = instances.find(l => {
        const productInfo = productCatalog.find(p => p.upc === l.upc);
        return productInfo?.imageUrl && productInfo.imageUrl !== MANUAL_ENTRY_PLACEHOLDER;
    }) ? productCatalog.find(p => p.upc === instances[0].upc)?.imageUrl || masterProduct.imageUrl || MANUAL_ENTRY_PLACEHOLDER : masterProduct.imageUrl || MANUAL_ENTRY_PLACEHOLDER;

    return {
      ...masterProduct,
      totalQuantity,
      instances: instances as InventoryItem[],
      imageUrl,
    };
  }, [productUpc, masterProduct, instances, productCatalog]);


  if (!isOpen) return null;

  const handleEditClick = (item: HydratedInventoryItem) => {
    onEditItem(item);
    onClose();
  };

  const handleEditMasterClick = () => {
      if (masterProduct) {
        onEditMasterProduct(masterProduct);
        onClose();
      }
  }

  const handleLogExitClick = () => {
      if(aggregatedItem) {
        onLogExit(aggregatedItem);
        onClose();
      }
  }

  const handleAddStockClick = () => {
      if(aggregatedItem) {
        onAddStock(aggregatedItem);
        onClose();
      }
  }
  
  const handleLocationClick = (location: PalletLocation) => {
    const key = `${location.warehouseId}-${location.shelfId}-${location.level}`;
    setUIState({ highlightedLocation: key });
    setMainView('map');
    onClose();
  };

  const formatLocation = (location?: PalletLocation) => {
    if (!location) return <span className="text-gray-400">Unassigned</span>;
    return (
        <button onClick={() => handleLocationClick(location)} className="hover:underline text-left text-blue-600 dark:text-blue-400">
            {location.warehouseId} / {location.shelfId} / L{location.level}
        </button>
    );
  };
  
  const renderContent = () => {
    if (isLoading) {
        return <div className="flex justify-center items-center h-64"><Spinner /></div>;
    }

    if (!aggregatedItem) {
        return (
            <div className="text-center py-16">
                <ArchiveBoxIcon className="mx-auto h-16 w-16 text-gray-300 dark:text-gray-500" />
                <p className="mt-4 text-gray-500 dark:text-gray-400">Product details not found for this UPC.</p>
            </div>
        )
    }
    
    const HeaderContent: React.FC = () => (
         <div className="flex items-center gap-4 mb-6">
            <div className="flex-shrink-0 h-16 w-16 bg-gray-200 dark:bg-gray-600 rounded-md flex items-center justify-center">
                {aggregatedItem.imageUrl && aggregatedItem.imageUrl !== MANUAL_ENTRY_PLACEHOLDER ? (
                    <img src={aggregatedItem.imageUrl} alt={aggregatedItem.product} className="h-16 w-16 object-cover rounded-md" />
                ) : (
                    <ArchiveBoxIcon className="h-10 w-10 text-gray-400 dark:text-gray-500" />
                )}
            </div>
            <div>
                <p className="text-lg font-semibold text-gray-800 dark:text-gray-200">{aggregatedItem.product}</p>
                <p className="font-mono text-gray-500 dark:text-gray-400">{aggregatedItem.upc}</p>
            </div>
        </div>
    );
    
    if (aggregatedItem.totalQuantity === 0) {
        return (
             <div className="text-center py-16">
                <HeaderContent />
                <ArchiveBoxIcon className="mx-auto h-16 w-16 text-gray-300 dark:text-gray-500" />
                <p className="mt-4 text-gray-500 dark:text-gray-400">This product has no inventory.</p>
            </div>
        )
    }

    return (
        <>
            <HeaderContent />

            <div className="mb-6 grid grid-cols-2 gap-4 text-center">
                <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Total Quantity</p>
                    <p className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">{aggregatedItem.totalQuantity.toLocaleString()}</p>
                </div>
                <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Locations</p>
                    <p className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">{aggregatedItem.instances.length}</p>
                </div>
            </div>

            <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4">Location Breakdown</h3>
            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                        <tr>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Location</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider hidden sm:table-cell">Shipment Name</th>
                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Quantity</th>
                            <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                        {instances.map(item => (
                            <tr key={item.id}>
                                <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-800 dark:text-gray-200">
                                    {formatLocation(item.location)}
                                    <div className="sm:hidden text-xs text-gray-400">{item.shipmentName}</div>
                                </td>
                                <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400 hidden sm:table-cell">{item.shipmentName}</td>
                                <td className="px-4 py-4 whitespace-nowrap text-right text-sm font-semibold text-primary-600 dark:text-primary-400">{item.quantity.toLocaleString()}</td>
                                <td className="px-4 py-4 whitespace-nowrap text-center text-sm">
                                    <button 
                                        onClick={() => handleEditClick(item)} 
                                        className="text-primary-600 hover:text-primary-800 dark:text-primary-400 dark:hover:text-primary-200 p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-all duration-150 transform hover:scale-110 active:scale-95"
                                        aria-label={`Edit details for ${item.shipmentName}`}
                                    >
                                        <PencilIcon className="w-5 h-5" />
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </>
    );
  }

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
      aria-modal="true"
      role="dialog"
    >
      <div
        className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[95vh] sm:max-h-[90vh] flex flex-col transform transition-all"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-4 sm:p-6 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-3">
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">{masterProduct?.product || "Loading..."}</h2>
                <button 
                    onClick={handleEditMasterClick} 
                    disabled={!masterProduct}
                    className="text-blue-500 hover:text-blue-700 disabled:text-gray-400 disabled:cursor-not-allowed transition-transform duration-150 hover:scale-110 active:scale-95"
                    title="Edit Master Product Definition"
                >
                    <PencilIcon className="w-5 h-5"/>
                </button>
            </div>
            <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                <XMarkIcon className="h-6 w-6 text-gray-500 dark:text-gray-400" />
            </button>
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto">
            {renderContent()}
        </div>

        <div className="p-4 bg-gray-50 dark:bg-gray-900/50 border-t border-gray-200 dark:border-gray-700 flex justify-between items-center">
             {aggregatedItem && aggregatedItem.totalQuantity >= 0 ? (
                <div className="flex gap-2">
                    <button
                        onClick={handleAddStockClick}
                        className="flex items-center px-4 py-2 bg-green-100 text-green-700 dark:bg-green-900/50 dark:text-green-300 font-semibold rounded-lg shadow-sm hover:bg-green-200 dark:hover:bg-green-900/80 focus:outline-none focus:ring-2 focus:ring-green-500 active:scale-95 transition-transform"
                    >
                        <PlusCircleIcon className="w-5 h-5 mr-2" />
                        Add Stock
                    </button>
                    <button
                        onClick={handleLogExitClick}
                        disabled={aggregatedItem.totalQuantity === 0}
                        className="flex items-center px-4 py-2 bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300 font-semibold rounded-lg shadow-sm hover:bg-red-200 dark:hover:bg-red-900/80 focus:outline-none focus:ring-2 focus:ring-red-500 active:scale-95 transition-transform disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <MinusCircleIcon className="w-5 h-5 mr-2" />
                        Log Exit
                    </button>
                </div>
            ) : (
                <div /> /* Placeholder to keep Close button on the right */
            )}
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