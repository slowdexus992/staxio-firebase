import React, { useState, useEffect, useRef } from 'react';
import { type AggregatedProduct } from '../types';
import { BoxIcon, XIcon, PlusCircleIcon } from './Icons';
import { MANUAL_ENTRY_PLACEHOLDER } from '../constants';

interface AddStockModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (product: AggregatedProduct, quantity: number, notes: string) => void;
  itemToAddStock: AggregatedProduct | null;
}

export const AddStockModal: React.FC<AddStockModalProps> = ({ isOpen, onClose, onSubmit, itemToAddStock }) => {
  const [quantity, setQuantity] = useState<number | ''>('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuantity('');
      setNotes('');
      setError('');
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  if (!isOpen || !itemToAddStock) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const numQuantity = Number(quantity);
    if (!numQuantity || numQuantity <= 0) {
      setError('Please enter a quantity greater than zero.');
      return;
    }
    
    onSubmit(itemToAddStock, numQuantity, notes.trim());
  };
  
  const inputClass = "w-full px-4 py-2 bg-gray-100 dark:bg-gray-700 border-2 border-gray-200 dark:border-gray-600 rounded-lg text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent";

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-2 sm:p-4" onClick={onClose} aria-modal="true" role="dialog">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-lg p-4 sm:p-6 lg:p-8 transform transition-all flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex items-start justify-between mb-6 flex-shrink-0">
            <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">Add Stock</h2>
            <button onClick={onClose} className="p-2 -mt-2 -mr-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                <XIcon className="h-6 w-6 text-gray-500 dark:text-gray-400" />
            </button>
        </div>
        
        <div className="flex items-start gap-4 mb-6 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg flex-shrink-0">
            <div className="flex-shrink-0 h-16 w-16">
                {itemToAddStock.imageUrl === MANUAL_ENTRY_PLACEHOLDER ? (
                    <div className="h-16 w-16 bg-gray-200 dark:bg-gray-600 rounded-md flex items-center justify-center">
                        <BoxIcon className="h-10 w-10 text-gray-400 dark:text-gray-500" />
                    </div>
                ) : (
                    <img className="h-16 w-16 rounded-md object-cover" src={itemToAddStock.imageUrl} alt={itemToAddStock.product} />
                )}
            </div>
            <div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">{itemToAddStock.product}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">{itemToAddStock.brand} | {itemToAddStock.upc}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    Current Stock: <span className="font-semibold text-gray-700 dark:text-gray-300">{itemToAddStock.totalQuantity.toLocaleString()}</span>
                </p>
            </div>
        </div>
        
        <form onSubmit={handleSubmit} className="flex-grow space-y-6">
            <section>
                <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-3">Addition Details</h3>
                <div>
                    <label htmlFor="add-quantity" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Quantity to Add <span className="text-red-500">*</span></label>
                    <input 
                        ref={inputRef}
                        id="add-quantity"
                        type="number"
                        value={quantity}
                        onChange={(e) => setQuantity(e.target.value === '' ? '' : Number(e.target.value))}
                        min="1"
                        className={inputClass}
                        placeholder="e.g., 50"
                    />
                </div>
            </section>
             <section>
                <label htmlFor="notes" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Notes (Optional)</label>
                <textarea 
                    id="notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={3}
                    className={inputClass + " min-h-[80px]"}
                    placeholder="e.g., Stock count correction, Found extra inventory, etc."
                />
            </section>
           {error && <p className="mt-2 text-sm text-center text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-900/50 py-2 px-4 rounded-lg">{error}</p>}
        </form>
        <div className="mt-8 flex justify-end space-x-4 flex-shrink-0">
          <button type="button" onClick={onClose} className="px-6 py-2 font-semibold text-gray-700 dark:text-gray-200 bg-transparent rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-400 active:scale-95 transition-transform">Cancel</button>
          <button type="button" onClick={handleSubmit} className="px-6 py-2 bg-primary-600 text-white font-semibold rounded-lg shadow-md hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-opacity-75 active:scale-95 transition-transform">
            Confirm Addition
          </button>
        </div>
      </div>
    </div>
  );
};
