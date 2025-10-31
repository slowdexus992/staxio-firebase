import React, { useState, useEffect } from 'react';
import { type ReconciliationItem, type LinkUPCData } from '../types';
import { Spinner } from './Spinner';

interface LinkUPCModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: LinkUPCData | null;
}

export const LinkUPCModal: React.FC<LinkUPCModalProps> = ({ isOpen, onClose, data }) => {
  const [selectedItem, setSelectedItem] = useState<ReconciliationItem | null>(null);
  const [unitsPerBox, setUnitsPerBox] = useState<number | ''>('');
  const [error, setError] = useState('');
  
  // Reset internal state whenever the modal is opened
  useEffect(() => {
    if (isOpen) {
      setError('');
      setSelectedItem(null);
      setUnitsPerBox('');
    }
  }, [isOpen]);

  if (!isOpen || !data) return null;

  const { upcToLink, itemsToLink, onLinkSubmit } = data;

  const handleSubmit = () => {
    setError('');
    if (!selectedItem) {
      setError('Please select a product from the invoice to link.');
      return;
    }
    if (!unitsPerBox || Number(unitsPerBox) <= 0) {
      setError('Please enter a valid number for units per box (must be 1 or greater).');
      return;
    }
    
    // Fire-and-forget. The parent component will handle success/error notifications.
    onLinkSubmit({
      upc: upcToLink,
      linkedItem: selectedItem,
      unitsPerBox: Number(unitsPerBox)
    });
    
    // Close the modal immediately.
    onClose();
  };
  
  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-4" 
      onClick={onClose}
    >
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-lg p-6 sm:p-8" onClick={e => e.stopPropagation()}>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Link New UPC</h2>
        <p className="font-mono mt-1 text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-900/50 inline-block px-2 py-1 rounded-md">{upcToLink}</p>
        
        <div className="mt-6 space-y-6">
            <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    1. Select Invoice Product to Link
                </label>
                <div className="max-h-48 overflow-y-auto space-y-2 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                    {itemsToLink.length > 0 ? itemsToLink.map((item, index) => (
                        <div key={item._tempId || index} className="flex items-center">
                            <input
                                id={`link-item-${index}`}
                                name="link-item"
                                type="radio"
                                onChange={() => setSelectedItem(item)}
                                className="h-4 w-4 text-primary-600 border-gray-300 focus:ring-primary-500"
                            />
                            <label htmlFor={`link-item-${index}`} className="ml-3 block text-sm font-medium text-gray-800 dark:text-gray-200">
                                {item.productName} (Qty: {item.quantity})
                            </label>
                        </div>
                    )) : (
                        <p className="text-sm text-center text-gray-500">No unlinked items available.</p>
                    )}
                </div>
            </div>

            <div>
                <label htmlFor="unitsPerBox" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    2. How many units per box/case for this UPC?
                </label>
                <input
                    id="unitsPerBox"
                    type="number"
                    value={unitsPerBox}
                    onChange={(e) => setUnitsPerBox(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full px-4 py-2 bg-gray-100 dark:bg-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                    placeholder="e.g., 12"
                    min="1"
                />
            </div>
        </div>
        
        {error && <p className="mt-4 text-sm text-red-600 dark:text-red-400 text-center">{error}</p>}
        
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
                onClick={handleSubmit}
                disabled={!selectedItem || !unitsPerBox}
                className="px-6 py-2 bg-primary-600 text-white font-semibold rounded-lg shadow-md hover:bg-primary-700 disabled:bg-primary-400 disabled:cursor-not-allowed flex items-center justify-center w-32"
            >
                Save & Link
            </button>
        </div>
      </div>
    </div>
  );
};