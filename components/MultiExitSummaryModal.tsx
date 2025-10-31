

import React, { useState, useEffect, useMemo } from 'react';
import { type MultiScanItem, type PalletLocation, type AggregatedProduct } from '../types';
import { ArchiveBoxIcon, XMarkIcon } from './Icons';
import { MANUAL_ENTRY_PLACEHOLDER } from '../constants';

interface MultiExitSummaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (products: AggregatedProduct[], exitQuantities: { [itemId: string]: number }, notes: string) => void;
  items: MultiScanItem[];
}

export const MultiExitSummaryModal: React.FC<MultiExitSummaryModalProps> = ({ isOpen, onClose, onSubmit, items }) => {
  const [locationExits, setLocationExits] = useState<{ [itemId: string]: number | '' }>({});
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      const initialExits: { [itemId: string]: number | '' } = {};
      items.forEach(scanItem => {
        let remainingToAssign = scanItem.quantity;
        // Pre-fill quantities from oldest stock first (FIFO suggestion)
        const sortedLocations = [...scanItem.item.instances].sort((a,b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
        
        sortedLocations.forEach(loc => {
          if(remainingToAssign > 0) {
            const qtyToTake = Math.min(loc.quantity, remainingToAssign);
            initialExits[loc.id] = qtyToTake;
            remainingToAssign -= qtyToTake;
          }
        });
      });
      setLocationExits(initialExits);
      setNotes('');
      setError('');
    }
  }, [isOpen, items]);

  const validateAndSubmit = () => {
    setError('');
    let validationError = '';
    const finalExits: { [itemId: string]: number } = {};
    let totalExited = 0;

    // Validate totals per scanned item
    for (const scanItem of items) {
      let totalExitedForItem = 0;
      scanItem.item.instances.forEach(loc => {
        totalExitedForItem += Number(locationExits[loc.id] || 0);
      });
      if (totalExitedForItem !== scanItem.quantity) {
        validationError = `Total exit for "${scanItem.item.product}" must be ${scanItem.quantity}, but you've assigned ${totalExitedForItem}.`;
        break;
      }
    }
    
    if (validationError) {
      setError(validationError);
      return;
    }

    // Prepare final data
    for (const itemId in locationExits) {
        const qty = Number(locationExits[itemId]);
        if (qty > 0) {
            finalExits[itemId] = qty;
            totalExited += qty;
        }
    }
    
    if (totalExited === 0) {
        setError('Please enter a quantity greater than zero to exit.');
        return;
    }
    onSubmit(items.map(i => i.item), finalExits, notes.trim());
  };

  const handleQuantityChange = (itemId: string, value: string, maxQuantity: number) => {
    const numValue = value === '' ? '' : Number(value);
    if (numValue === '' || (!isNaN(numValue) && numValue >= 0 && numValue <= maxQuantity)) {
        setLocationExits(prev => ({ ...prev, [itemId]: numValue }));
        setError('');
    }
  };

  const formatLocation = (location?: PalletLocation | null) => {
    if (!location) return <span className="text-gray-400">Unassigned</span>;
    return `${location.warehouseId}/${location.shelfId}/L${location.level}`;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-4" onClick={onClose} aria-modal="true" role="dialog">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-4xl p-6 sm:p-8 transform transition-all max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex items-start justify-between mb-6 flex-shrink-0">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Log Exits Summary</h2>
            <button onClick={onClose} className="p-2 -mt-2 -mr-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                <XMarkIcon className="h-6 w-6 text-gray-500 dark:text-gray-400" />
            </button>
        </div>
        
        <div className="overflow-y-auto pr-2 flex-grow space-y-6">
            {items.map(({ item, quantity }) => {
                 const totalAssignedForItem = item.instances.reduce((acc, loc) => acc + Number(locationExits[loc.id] || 0), 0);
                 const isItemQtyCorrect = totalAssignedForItem === quantity;

                return (
                <div key={item.upc} className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                    <div className="flex items-start gap-4 mb-3">
                        <img src={item.imageUrl === MANUAL_ENTRY_PLACEHOLDER ? undefined : item.imageUrl} alt={item.product} className="w-16 h-16 rounded-md object-cover bg-gray-300" />
                        <div>
                            <h3 className="text-lg font-bold text-gray-900 dark:text-white">{item.product}</h3>
                            <p className="text-sm text-gray-500 dark:text-gray-400">{item.brand} | {item.upc}</p>
                            <p className={`text-sm font-semibold mt-1 ${isItemQtyCorrect ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                                Total to Exit: {quantity} (Assigned: {totalAssignedForItem})
                            </p>
                        </div>
                    </div>
                    {item.instances.length > 0 && (
                         <table className="min-w-full text-sm mt-2">
                             <thead className="text-left">
                                 <tr>
                                     <th className="p-2 font-medium text-gray-500 dark:text-gray-400">Location</th>
                                     <th className="p-2 font-medium text-gray-500 dark:text-gray-400 text-right">Available</th>
                                     <th className="p-2 font-medium text-gray-500 dark:text-gray-400 text-right">Exit Qty</th>
                                 </tr>
                             </thead>
                             <tbody>
                                 {item.instances.map(loc => (
                                     <tr key={loc.id} className="border-t border-gray-200 dark:border-gray-600">
                                         <td className="p-2 text-gray-700 dark:text-gray-200">{formatLocation(loc.location)}</td>
                                         <td className="p-2 text-gray-500 dark:text-gray-400 text-right">{loc.quantity}</td>
                                         <td className="p-2 w-28">
                                             <input 
                                                type="number" 
                                                value={locationExits[loc.id] || ''}
                                                onChange={(e) => handleQuantityChange(loc.id, e.target.value, loc.quantity)}
                                                className="w-full px-2 py-1 bg-gray-200 dark:bg-gray-800 rounded-md text-right focus:outline-none focus:ring-2 focus:ring-primary-500"
                                                placeholder="0"
                                             />
                                         </td>
                                     </tr>
                                 ))}
                             </tbody>
                         </table>
                    )}
                </div>
            )})}
            <section>
                <label htmlFor="notes" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Notes (Optional)</label>
                <textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className="w-full px-4 py-3 bg-gray-100 dark:bg-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500" placeholder="e.g., Fulfilling order #54321" />
            </section>
            {error && <p className="text-sm text-center text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-900/50 py-2 px-4 rounded-lg">{error}</p>}
        </div>

        <div className="mt-8 flex justify-end space-x-4 flex-shrink-0">
          <button type="button" onClick={onClose} className="px-6 py-2 font-semibold text-gray-700 dark:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-all duration-200 active:scale-95">Cancel</button>
          <button type="button" onClick={validateAndSubmit} className="px-6 py-2 bg-primary-600 text-white font-semibold rounded-lg shadow-md hover:bg-primary-700 transition-all duration-200 hover:scale-105 active:scale-95">Confirm All Exits</button>
        </div>
      </div>
    </div>
  );
};