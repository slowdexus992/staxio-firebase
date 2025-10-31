

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { type PalletLocation, type Warehouse, type InventoryItem } from '../types';
import { ChevronDownIcon } from './Icons';

interface EditProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    itemId: string;
    location?: PalletLocation;
    itemData: Partial<Omit<InventoryItem, 'id' | 'price'>>;
  }) => void;
  itemToEdit: InventoryItem | null;
  warehouses: Warehouse[];
}

const selectClassName = "w-full px-4 py-3 bg-gray-100 dark:bg-gray-700 border-2 border-transparent rounded-lg text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed";
const pickerButtonClassName = "w-full px-4 py-3 bg-gray-100 dark:bg-gray-700 border-2 border-transparent rounded-lg text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed flex justify-between items-center text-left";

export const EditProductModal: React.FC<EditProductModalProps> = ({ isOpen, onClose, onSubmit, itemToEdit, warehouses }) => {
    // This modal now only edits the location of an inventory item.
    // Other details are managed via the MasterProduct.
    const [selectedWarehouseId, setSelectedWarehouseId] = useState<string>('');
    const [selectedShelfId, setSelectedShelfId] = useState<string>('');
    const [selectedLevel, setSelectedLevel] = useState<number>(0);

    const [isShelfPickerOpen, setIsShelfPickerOpen] = useState(false);
    const [shelfSearchQuery, setShelfSearchQuery] = useState('');
    const [error, setError] = useState('');
    const shelfPickerRef = useRef<HTMLDivElement>(null);
    
    useEffect(() => {
        if (isOpen && itemToEdit) {
            setSelectedWarehouseId(itemToEdit.location?.warehouseId || '');
            setSelectedShelfId(itemToEdit.location?.shelfId || '');
            setSelectedLevel(itemToEdit.location?.level || 0);
            
            setError('');
            setIsShelfPickerOpen(false);
            setShelfSearchQuery('');
        }
    }, [isOpen, itemToEdit]);
    
    const selectedWarehouse = warehouses.find(w => w.id === selectedWarehouseId);
    
    const groupedShelves = useMemo(() => {
        if (!selectedWarehouse) return [];
        return selectedWarehouse.layout.map(aisle => ({
            id: aisle.id,
            shelves: [...aisle.row1, ...aisle.row2].sort((a,b) => a.id.localeCompare(b.id, undefined, {numeric: true}))
        })).filter(group => group.shelves.length > 0);
    }, [selectedWarehouse]);

    const filteredGroupedShelves = useMemo(() => {
        if (!shelfSearchQuery) return groupedShelves;
        const query = shelfSearchQuery.trim().toLowerCase();
        return groupedShelves
            .map(group => ({ ...group, shelves: group.shelves.filter(shelf => shelf.id.toLowerCase().includes(query)) }))
            .filter(group => group.shelves.length > 0);
    }, [groupedShelves, shelfSearchQuery]);

    const selectedShelf = selectedWarehouse?.layout.flatMap(aisle => [...aisle.row1, ...aisle.row2]).find(s => s.id === selectedShelfId);
    
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (shelfPickerRef.current && !shelfPickerRef.current.contains(event.target as Node)) {
                setIsShelfPickerOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);


    if (!isOpen || !itemToEdit) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        const location: PalletLocation | undefined = (selectedWarehouseId && selectedShelfId && selectedLevel > 0)
            ? { warehouseId: selectedWarehouseId, shelfId: selectedShelfId, level: selectedLevel }
            : undefined;

        onSubmit({
            itemId: itemToEdit.id,
            location,
            itemData: {}, // No other item data is editable here now
        });
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-40 flex items-center justify-center p-2 sm:p-4" onClick={onClose} aria-modal="true" role="dialog">
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-lg p-4 sm:p-6 lg:p-8 transform transition-all" onClick={e => e.stopPropagation()}>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6 flex-shrink-0">Edit Item Location</h2>
                
                <form onSubmit={handleSubmit} className="space-y-6">
                    <section>
                        <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-3 border-b border-gray-200 dark:border-gray-700 pb-2">Location</h3>
                         <div className="space-y-4">
                             <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div>
                                    <label htmlFor="edit-warehouse-select" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Warehouse</label>
                                    <select id="edit-warehouse-select" value={selectedWarehouseId} onChange={e => { setSelectedWarehouseId(e.target.value); setSelectedShelfId(''); setSelectedLevel(0); }} className={selectClassName}>
                                        <option value="">(Unassigned)</option>
                                        {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                                    </select>
                                </div>
                                <div className="relative" ref={shelfPickerRef}>
                                    <label htmlFor="edit-shelf-picker" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Shelf</label>
                                    <button id="edit-shelf-picker" type="button" onClick={() => setIsShelfPickerOpen(!isShelfPickerOpen)} disabled={!selectedWarehouseId} className={pickerButtonClassName}>
                                        <span className={selectedShelfId ? '' : 'text-gray-400'}>{selectedShelf?.id || 'Select'}</span>
                                        <ChevronDownIcon className="w-5 h-5 text-gray-400" />
                                    </button>
                                    {isShelfPickerOpen && (
                                        <div className="absolute z-20 w-full mt-1 bg-white dark:bg-gray-900 rounded-md shadow-lg max-h-60 flex flex-col ring-1 ring-black ring-opacity-5">
                                            <div className="p-2 border-b border-gray-200 dark:border-gray-700"><input type="text" placeholder="Search..." value={shelfSearchQuery} onChange={e => setShelfSearchQuery(e.target.value)} className="w-full px-3 py-2 bg-gray-100 dark:bg-gray-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" autoFocus /></div>
                                            <div className="overflow-y-auto">{filteredGroupedShelves.length > 0 ? filteredGroupedShelves.map(group => (
                                                <div key={group.id}><h4 className="px-3 py-2 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase bg-gray-50 dark:bg-gray-800">Aisle {group.id}</h4><div className="grid grid-cols-4 gap-1 p-2">{group.shelves.map(shelf => (
                                                    <button key={shelf.id} type="button" onClick={() => { setSelectedShelfId(shelf.id); setSelectedLevel(0); setIsShelfPickerOpen(false); setShelfSearchQuery(''); }} className={`py-2 text-xs rounded-md ${selectedShelfId === shelf.id ? 'bg-primary-600 text-white font-bold' : 'bg-gray-200 dark:bg-gray-700 hover:bg-primary-100'}`}>{shelf.id}</button>
                                                ))}</div></div>
                                            )) : <p className="text-center text-gray-500 p-4 text-sm">No shelves found.</p>}</div>
                                        </div>
                                    )}
                                </div>
                                <div>
                                    <label htmlFor="edit-level-select" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Level</label>
                                    <select id="edit-level-select" value={selectedLevel} onChange={e => setSelectedLevel(Number(e.target.value))} disabled={!selectedShelfId} className={selectClassName}>
                                        <option value="0">Select</option>
                                        {selectedShelf && Array.from({ length: selectedShelf.levels }, (_, i) => i + 1).map(level => <option key={level} value={level}>{level}</option>)}
                                    </select>
                                </div>
                            </div>
                         </div>
                    </section>
                     {error && <p className="mt-2 text-sm text-center text-red-600 dark:text-red-400">{error}</p>}
                </form>

                <div className="mt-8 flex justify-end space-x-4 flex-shrink-0">
                    <button type="button" onClick={onClose} className="px-6 py-2 font-semibold text-gray-700 dark:text-gray-200 bg-transparent rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-400 active:scale-95 transition-transform">Cancel</button>
                    <button type="button" onClick={handleSubmit} className="px-6 py-2 bg-primary-600 text-white font-semibold rounded-lg shadow-md hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-opacity-75 active:scale-95 transition-transform">
                        Save Changes
                    </button>
                </div>
            </div>
        </div>
    );
};