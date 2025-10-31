

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { type AggregatedProduct, type PalletLocation } from '../types';
import { ArchiveBoxIcon, XMarkIcon } from './Icons';
import { MANUAL_ENTRY_PLACEHOLDER } from '../constants';

interface LogExitModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (item: AggregatedProduct, exitQuantities: { [itemId: string]: number }, notes: string) => void;
  itemToLog: AggregatedProduct | null;
}

export const LogExitModal: React.FC<LogExitModalProps> = ({ isOpen, onClose, onSubmit, itemToLog }) => {
  const [locationExits, setLocationExits] = useState<{ [itemId: string]: number | '' }>({});
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const firstInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setLocationExits({});
      setNotes('');
      setError('');
      setTimeout(() => firstInputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  const totalExitQuantity = useMemo(() => {
    return Object.values(locationExits).reduce((sum: number, qty) => sum + Number(qty || 0), 0);
  }, [locationExits]);

  if (!isOpen || !itemToLog) return null;

  const handleLocationQuantityChange = (itemId: string, value: string, maxQuantity: number) => {
    const numValue = value === '' ? '' : Number(value);
    
    // Allow empty string for clearing input, otherwise validate
    if (numValue === '' || (typeof numValue === 'number' && !isNaN(numValue) && numValue >= 0 && numValue <= maxQuantity)) {
        setLocationExits(prev => ({ ...prev, [itemId]: numValue }));
        setError('');
    } else {
        setError(`Quantity must be between 0 and available (${maxQuantity}).`);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (Number(totalExitQuantity) <= 0) {
      setError('Please enter a quantity greater than zero to exit.');
      return;
    }
    
    if (Number(totalExitQuantity) > itemToLog.totalQuantity) {
      setError(`Total exit quantity (${totalExitQuantity}) cannot exceed available stock (${itemToLog.totalQuantity}).`);
      return;
    }

    const finalExits: { [itemId: string]: number } = {};
    for (const itemId in locationExits) {
        const qty = Number(locationExits[itemId]);
        if (qty > 0) {
            finalExits[itemId] = qty;
        }
    }

    if (Object.keys(finalExits).length === 0) {
         setError('Please enter a quantity greater than zero to exit.');
         return;
    }
    
    onSubmit(itemToLog, finalExits, notes.trim());
  };
  
  const inputClass = "w-full px-4 py-2 bg-gray-100 dark:bg-gray-700 border-2 border-gray-200 dark:border-gray-600 rounded-lg text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent";

  const formatLocation = (location?: PalletLocation | null) => {
    if (!location) return <span className="text-gray-400 dark:text-gray-500">Unassigned</span>;
    return `${location.warehouseId}/${location.shelfId}/L${location.level}`;
  };

  const isMultiLocation = itemToLog.instances.length > 1;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-2 sm:p-4" onClick={onClose} aria-modal="true" role="dialog">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-2xl p-4 sm:p-6 lg:p-8 transform transition-all max-h-[95vh] sm:max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex items-start justify-between mb-6 flex-shrink-0">
            <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">Log Product Exit</h2>
            <button onClick={onClose} className="p-2 -mt-2 -mr-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                <XMarkIcon className="h-6 w-6 text-gray-500 dark:text-gray-400" />
            </button>
        </div>
        
        <div className="flex items-start gap-4 mb-6 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg flex-shrink-0">
            <div className="flex-shrink-0 h-16 w-16">
                {itemToLog.imageUrl === MANUAL_ENTRY_PLACEHOLDER ? (
                    <div className="h-16 w-16 bg-gray-200 dark:bg-gray-600 rounded-md flex items-center justify-center">
                        <ArchiveBoxIcon className="h-10 w-10 text-gray-400 dark:text-gray-500" />
                    </div>
                ) : (
                    <img className="h-16 w-16 rounded-md object-cover" src={itemToLog.imageUrl} alt={itemToLog.product} />
                )}
            </div>
            <div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">{itemToLog.product}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">{itemToLog.brand} | {itemToLog.upc}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    Total Available: <span className="font-semibold text-gray-700 dark:text-gray-300">{itemToLog.totalQuantity.toLocaleString()}</span>
                </p>
            </div>
        </div>
        
        <form onSubmit={handleSubmit} className="overflow-y-auto pr-2 flex-grow space-y-6">
            <section>
                <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-3">Exit Details</h3>
                {isMultiLocation ? (
                    <div className="space-y-3">
                        <p className="text-sm text-gray-500 dark:text-gray-400">This product is in multiple locations. Specify the quantity to exit from each.</p>
                        <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
                           <table className="min-w-full">
                                <thead className="bg-gray-50 dark:bg-gray-700/50">
                                    <tr>
                                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Location</th>
                                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase hidden sm:table-cell">Available</th>
                                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Exit Qty</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-600">
                                    {itemToLog.instances.map((locItem, index) => (
                                    <tr key={locItem.id}>
                                        <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-200">{formatLocation(locItem.location)}
                                          <div className="sm:hidden text-xs text-gray-400">Avail: {locItem.quantity.toLocaleString()}</div>
                                        </td>
                                        <td className="px-4 py-3 text-sm text-right text-gray-500 dark:text-gray-400 hidden sm:table-cell">{locItem.quantity.toLocaleString()}</td>
                                        <td className="px-4 py-3">
                                            <input 
                                            ref={index === 0 ? firstInputRef : null}
                                            type="number"
                                            value={locationExits[locItem.id] || ''}
                                            onChange={(e) => handleLocationQuantityChange(locItem.id, e.target.value, locItem.quantity)}
                                            className={inputClass + " text-right"}
                                            placeholder="0"
                                            />
                                        </td>
                                    </tr>
                                    ))}
                                </tbody>
                           </table>
                        </div>
                        <div className="flex justify-end items-center text-sm font-semibold">
                            <span>Total Exiting: </span>
                            <span className={`ml-2 px-2 py-1 rounded ${Number(totalExitQuantity) > itemToLog.totalQuantity ? 'bg-red-200 dark:bg-red-800 text-red-800 dark:text-red-100' : 'bg-gray-200 dark:bg-gray-600'}`}>
                                {totalExitQuantity.toLocaleString()} / {itemToLog.totalQuantity.toLocaleString()}
                            </span>
                        </div>
                    </div>
                ) : (
                    <div>
                        <label htmlFor="exit-quantity" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Exit Quantity <span className="text-red-500">*</span></label>
                        <input 
                            ref={firstInputRef}
                            id="exit-quantity"
                            type="number"
                            value={locationExits[itemToLog.instances[0].id] || ''}
                            onChange={(e) => handleLocationQuantityChange(itemToLog.instances[0].id, e.target.value, itemToLog.totalQuantity)}
                            min="1"
                            max={itemToLog.totalQuantity}
                            className={inputClass}
                            placeholder={`e.g., 50 (max ${itemToLog.totalQuantity})`}
                        />
                    </div>
                )}
            </section>
             <section>
                <label htmlFor="notes" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Notes (Optional)</label>
                <textarea 
                    id="notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={3}
                    className={inputClass + " min-h-[80px]"}
                    placeholder="e.g., Order #12345, damaged stock, etc."
                />
            </section>
           {error && <p className="mt-2 text-sm text-center text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-900/50 py-2 px-4 rounded-lg">{error}</p>}
        </form>
        <div className="mt-8 flex justify-end space-x-4 flex-shrink-0">
          <button type="button" onClick={onClose} className="px-6 py-2 font-semibold text-gray-700 dark:text-gray-200 bg-transparent rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-400 active:scale-95 transition-transform">Cancel</button>
          <button type="button" onClick={handleSubmit} className="px-6 py-2 bg-primary-600 text-white font-semibold rounded-lg shadow-md hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-opacity-75 active:scale-95 transition-transform">Confirm Exit</button>
        </div>
      </div>
    </div>
  );
};