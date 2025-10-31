
import React, { useState, useEffect, useRef } from 'react';
import { XIcon, SearchIcon } from './Icons';

interface ManualBarcodeEntryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (barcode: string) => void;
}

export const ManualBarcodeEntryModal: React.FC<ManualBarcodeEntryModalProps> = ({ isOpen, onClose, onSubmit }) => {
  const [barcode, setBarcode] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setBarcode('');
      // Focus the input when the modal opens
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (barcode.trim()) {
      onSubmit(barcode.trim());
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-4" onClick={onClose} aria-modal="true" role="dialog">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md p-6 sm:p-8" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Manual Barcode Lookup</h2>
          <button onClick={onClose} className="p-2 -m-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
            <XIcon className="h-6 w-6 text-gray-500" />
          </button>
        </div>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
          Your browser does not support camera-based barcode scanning. Please enter the UPC manually below.
        </p>
        <form onSubmit={handleSubmit}>
          <div>
            <label htmlFor="manual-barcode-input" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Enter UPC Code
            </label>
            <input
              ref={inputRef}
              id="manual-barcode-input"
              type="text"
              value={barcode}
              onChange={e => setBarcode(e.target.value)}
              className="w-full px-4 py-3 bg-gray-100 dark:bg-gray-700 border-2 border-transparent rounded-lg text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="e.g., 123456789012"
            />
          </div>
          <div className="mt-8 flex justify-end gap-4">
             <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 font-semibold text-gray-700 dark:text-gray-200 bg-transparent rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!barcode.trim()}
              className="px-6 py-2 bg-primary-600 text-white font-semibold rounded-lg shadow-md hover:bg-primary-700 flex items-center gap-2 disabled:bg-primary-400"
            >
              <SearchIcon className="w-5 h-5" />
              Lookup
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
