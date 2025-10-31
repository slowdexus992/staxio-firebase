
import React, { useState, useEffect } from 'react';
import { type ReconciliationItem, type MasterProduct } from '../types';
import { LinkIcon } from './Icons';

interface ResolveLinkData {
  productToLink: MasterProduct;
  ambiguousItems: ReconciliationItem[];
  onResolve: (selectedItem: ReconciliationItem) => void;
}

interface ResolveLinkModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: ResolveLinkData | null;
}

export const ResolveLinkModal: React.FC<ResolveLinkModalProps> = ({ isOpen, onClose, data }) => {
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedItemId(null);
    }
  }, [isOpen]);

  if (!isOpen || !data) return null;

  const { productToLink, ambiguousItems, onResolve } = data;

  const handleConfirm = () => {
    if (selectedItemId) {
      const selectedItem = ambiguousItems.find(item => item._tempId === selectedItemId);
      if (selectedItem) {
        onResolve(selectedItem);
        onClose();
      }
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-lg p-6 sm:p-8" onClick={e => e.stopPropagation()}>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Resolve Ambiguous Link</h2>
        <p className="mt-2 text-gray-500 dark:text-gray-400">The scanned product could match multiple items on your invoice. Please select the correct one.</p>

        <div className="my-6 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
          <p className="text-sm font-semibold text-gray-500 dark:text-gray-400">Scanned Product:</p>
          <p className="font-bold text-lg text-gray-800 dark:text-gray-100">{productToLink.product}</p>
          <p className="font-mono text-sm text-gray-600 dark:text-gray-300">UPC: {productToLink.upc}</p>
        </div>
        
        <div className="space-y-4">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Link to which invoice item?
          </label>
          <div className="max-h-48 overflow-y-auto space-y-2 p-3 bg-gray-50 dark:bg-gray-900/50 rounded-lg">
            {ambiguousItems.map(item => (
              <div key={item._tempId} className="flex items-center">
                <input
                  id={`resolve-item-${item._tempId}`}
                  name="resolve-item"
                  type="radio"
                  checked={selectedItemId === item._tempId}
                  onChange={() => setSelectedItemId(item._tempId)}
                  className="h-4 w-4 text-primary-600 border-gray-300 focus:ring-primary-500"
                />
                <label htmlFor={`resolve-item-${item._tempId}`} className="ml-3 block text-sm font-medium text-gray-800 dark:text-gray-200 cursor-pointer">
                  {item.productName} (Qty: {item.quantity})
                </label>
              </div>
            ))}
          </div>
        </div>
        
        <div className="mt-8 flex justify-end space-x-4">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2 font-semibold text-gray-700 dark:text-gray-200 bg-transparent rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!selectedItemId}
            className="px-6 py-2 bg-primary-600 text-white font-semibold rounded-lg shadow-md hover:bg-primary-700 disabled:bg-primary-400 disabled:cursor-not-allowed flex items-center justify-center w-36"
          >
            <LinkIcon className="w-5 h-5 mr-2" />
            Confirm Link
          </button>
        </div>
      </div>
    </div>
  );
};