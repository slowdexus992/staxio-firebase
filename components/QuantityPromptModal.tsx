
import React, { useState, useEffect, useRef } from 'react';
import { type MasterProduct, type AggregatedProduct, MultiScanItem } from '../types';

type PromptableProduct = (MasterProduct | AggregatedProduct) & {
    imageUrl?: string;
};

interface QuantityPromptModalProps {
  isOpen: boolean;
  onClose: () => void;
  promptData: { product: PromptableProduct, fromView: string, onConfirm?: (quantity: number) => void } | null;
}

export const QuantityPromptModal: React.FC<QuantityPromptModalProps> = ({ isOpen, onClose, promptData }) => {
  const [quantity, setQuantity] = useState<number | ''>(1);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen && promptData) {
      // For adding new items, default to 1 or last value. For exiting, prompt empty.
      const isAdding = promptData.fromView === 'scanToAdd' || promptData.fromView === 'defineProduct';
      setQuantity(isAdding ? 1 : '');
      setTimeout(() => inputRef.current?.select(), 100);
    }
  }, [isOpen, promptData]);

  if (!isOpen || !promptData) return null;
  const { onConfirm } = promptData;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quantity || quantity <= 0) return;
    
    if (onConfirm) {
        onConfirm(Number(quantity));
    }
    
    onClose();
  };

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-70 z-50 flex items-center justify-center p-4"
      aria-modal="true"
      role="dialog"
    >
      <div
        className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-sm p-6 sm:p-8 transform transition-all"
        onClick={e => e.stopPropagation()}
      >
        <form onSubmit={handleSubmit}>
            <div className="text-center">
                 <h2 className="text-lg font-bold text-gray-900 dark:text-white">Enter Quantity</h2>
                 <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{promptData.product.product}</p>
                 <p className="text-xs text-gray-400 dark:text-gray-500">{promptData.product.brand} | {promptData.product.upc}</p>
            </div>
          <div className="my-6">
            <label htmlFor="quantity" className="sr-only">Quantity</label>
            <input
              id="quantity"
              ref={inputRef}
              type="number"
              value={quantity}
              onChange={e => setQuantity(e.target.value === '' ? '' : Number(e.target.value))}
              className="w-full text-center px-4 py-3 text-2xl font-bold bg-gray-100 dark:bg-gray-700 border-2 border-transparent rounded-lg text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="e.g., 50"
              min="1"
            />
          </div>
          <div className="flex justify-center space-x-4">
            <button
              type="button"
              onClick={onClose}
              className="px-8 py-2 font-semibold text-gray-700 dark:text-gray-200 bg-transparent rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!quantity || quantity <= 0}
              className="px-8 py-2 bg-primary-600 text-white font-semibold rounded-lg shadow-md hover:bg-primary-700 disabled:bg-primary-400 disabled:cursor-not-allowed"
            >
              Confirm
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
