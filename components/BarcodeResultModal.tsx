

import React from 'react';
import { type PalletLocation, type AggregatedProduct, type HydratedInventoryItem, InventoryItem } from '../types';
import { XMarkIcon, ArchiveBoxIcon, PencilIcon, BarcodeIcon, MinusCircleIcon } from './Icons';
import { MANUAL_ENTRY_PLACEHOLDER } from '../constants';

interface BarcodeResultModalProps {
  isOpen: boolean;
  onClose: () => void;
  barcode: string | null;
  result: AggregatedProduct | null;
  onDefine: (barcode: string) => void;
  onLogExit: (item: AggregatedProduct) => void;
}

export const BarcodeResultModal: React.FC<BarcodeResultModalProps> = ({ isOpen, onClose, barcode, result, onDefine, onLogExit }) => {
  if (!isOpen) return null;

  const handleLogExitClick = () => {
      if(result) onLogExit(result);
  }

  const formatLocation = (location?: PalletLocation | null) => {
    if (!location) return <span className="text-gray-400 dark:text-gray-500">Unassigned</span>;
    return `${location.warehouseId}/${location.shelfId}/L${location.level}`;
  };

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
        <div className="flex items-start justify-between p-4 sm:p-6 border-b border-gray-200 dark:border-gray-700">
            <div>
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">Scan Result</h2>
                 <p className="mt-1 text-sm sm:text-base text-gray-500 dark:text-gray-400 font-mono break-all">
                    UPC: {barcode}
                 </p>
            </div>
            <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                <XMarkIcon className="h-6 w-6 text-gray-500 dark:text-gray-400" />
            </button>
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto">
            {result ? (
                <>
                    <div className="flex flex-col sm:flex-row items-start gap-4 mb-6">
                        <div className="flex-shrink-0 h-24 w-24 mx-auto sm:mx-0">
                            {result.imageUrl === MANUAL_ENTRY_PLACEHOLDER ? (
                                <div className="h-24 w-24 bg-gray-200 dark:bg-gray-600 rounded-md flex items-center justify-center">
                                    <ArchiveBoxIcon className="h-12 w-12 text-gray-400 dark:text-gray-500" />
                                </div>
                            ) : (
                                <img className="h-24 w-24 rounded-md object-cover" src={result.imageUrl} alt={result.product} />
                            )}
                        </div>
                        <div className="flex-grow w-full">
                            <h3 className="text-xl font-bold text-gray-900 dark:text-white">{result.product}</h3>
                            <p className="mt-1 text-md text-gray-500 dark:text-gray-400">
                                {result.brand || 'N/A'}
                            </p>
                            <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                                <p><strong>Color:</strong> {result.color}</p>
                                <p><strong>Size:</strong> {result.size}</p>
                                <p><strong>Total Quantity:</strong> <span className="font-bold text-primary-600 dark:text-primary-400">{result.totalQuantity.toLocaleString()}</span></p>
                                <p><strong>Locations:</strong> {result.instances.length}</p>
                                <p className="col-span-2 font-mono text-xs"><strong>Supplier Code:</strong> {result.supplierCode || 'N/A'}</p>
                                <p className="col-span-2 font-mono text-xs"><strong>SKU:</strong> {result.sku || 'N/A'}</p>
                            </div>
                        </div>
                    </div>

                    <h4 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4">Location Breakdown</h4>
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                             <thead className="bg-gray-50 dark:bg-gray-700">
                                <tr>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Location</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase hidden sm:table-cell">Shipment</th>
                                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Quantity</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                {(result.instances as HydratedInventoryItem[]).map((item: HydratedInventoryItem) => (
                                    <tr key={item.id}>
                                        <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-800 dark:text-gray-200">
                                            {formatLocation(item.location)}
                                            <div className="sm:hidden text-xs text-gray-400">{item.shipmentName}</div>
                                        </td>
                                        <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400 hidden sm:table-cell">{item.shipmentName}</td>
                                        <td className="px-4 py-4 whitespace-nowrap text-right text-sm font-semibold">{item.quantity.toLocaleString()}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </>
            ) : (
                <div className="text-center py-16 px-6 bg-gray-50 dark:bg-gray-700/50 rounded-lg border-2 border-dashed border-gray-200 dark:border-gray-600">
                    <BarcodeIcon className="mx-auto h-16 w-16 text-gray-400" />
                    <h3 className="mt-4 text-xl font-medium text-gray-900 dark:text-white">Product Not Found</h3>
                    <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                        No product in your inventory matches this UPC.
                    </p>
                     <button
                        onClick={() => onDefine(barcode!)}
                        className="mt-6 px-6 py-2 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-75 active:scale-95 transition-transform"
                    >
                        Define This UPC
                    </button>
                </div>
            )}
        </div>

        <div className="p-4 bg-gray-50 dark:bg-gray-900/50 border-t border-gray-200 dark:border-gray-700 flex justify-between items-center">
            {result ? (
                <button
                    onClick={handleLogExitClick}
                    className="flex items-center px-4 py-2 bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300 font-semibold rounded-lg shadow-sm hover:bg-red-200 dark:hover:bg-red-900/80 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-opacity-75 active:scale-95 transition-transform"
                >
                    <MinusCircleIcon className="w-5 h-5 mr-2" />
                    Log Exit
                </button>
            ) : <div />}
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