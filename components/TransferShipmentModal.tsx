
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { type Warehouse, type PalletLocation } from '../types';
import { XIcon, ArrowsRightLeftIcon } from './Icons';
import { useWorkspace } from '../contexts/WorkspaceContext';

interface TransferShipmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (from: PalletLocation, to: PalletLocation) => void;
  location: PalletLocation | null;
  warehouses: Warehouse[];
}

const selectClassName = "w-full px-4 py-3 bg-gray-100 dark:bg-gray-700 border-2 border-transparent rounded-lg text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed";
const pickerButtonClassName = "w-full px-4 py-3 bg-gray-100 dark:bg-gray-700 border-2 border-transparent rounded-lg text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed flex justify-between items-center text-left";
const ChevronDownIcon = ({ className }: { className?: string }) => <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" /></svg>;

export const TransferShipmentModal: React.FC<TransferShipmentModalProps> = ({ isOpen, onClose, onSubmit, location: fromLocation, warehouses }) => {
    const { locationSummaries } = useWorkspace();
    const [selectedWarehouseId, setSelectedWarehouseId] = useState('');
    const [selectedShelfId, setSelectedShelfId] = useState('');
    const [selectedLevel, setSelectedLevel] = useState(0);
    const [isShelfPickerOpen, setIsShelfPickerOpen] = useState(false);
    const [shelfSearchQuery, setShelfSearchQuery] = useState('');
    const [error, setError] = useState('');
    
    const shelfPickerRef = useRef<HTMLDivElement>(null);

    const occupiedLocations = useMemo(() => new Set(locationSummaries.map(l => l.id)), [locationSummaries]);

    useEffect(() => {
        if (isOpen) {
            setSelectedWarehouseId('');
            setSelectedShelfId('');
            setSelectedLevel(0);
            setError('');
        }
    }, [isOpen]);

    const selectedWarehouse = warehouses.find(w => w.id === selectedWarehouseId);
    
    const groupedShelves = useMemo(() => {
        if (!selectedWarehouse) return [];
        return selectedWarehouse.layout.map(aisle => ({
            id: aisle.id,
            shelves: [...aisle.row1, ...aisle.row2].sort((a,b) => a.id.localeCompare(b.id, undefined, {numeric: true}))
        })).filter(g => g.shelves.length > 0);
    }, [selectedWarehouse]);

    const filteredGroupedShelves = useMemo(() => {
        if (!shelfSearchQuery) return groupedShelves;
        const query = shelfSearchQuery.trim().toLowerCase();
        return groupedShelves.map(g => ({ ...g, shelves: g.shelves.filter(s => s.id.toLowerCase().includes(query))})).filter(g => g.shelves.length > 0);
    }, [groupedShelves, shelfSearchQuery]);

    const selectedShelf = selectedWarehouse?.layout.flatMap(a => [...a.row1, ...a.row2]).find(s => s.id === selectedShelfId);
    
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (shelfPickerRef.current && !shelfPickerRef.current.contains(event.target as Node)) setIsShelfPickerOpen(false);
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    if (!isOpen || !fromLocation) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        if (!selectedWarehouseId || !selectedShelfId || !selectedLevel) {
            setError('Please select a complete new location (Warehouse, Shelf, and Level).');
            return;
        }
        
        const toLocation: PalletLocation = {
            warehouseId: selectedWarehouseId,
            shelfId: selectedShelfId,
            level: selectedLevel
        };
        
        if (fromLocation.warehouseId === toLocation.warehouseId && fromLocation.shelfId === toLocation.shelfId && fromLocation.level === toLocation.level) {
            setError('The new location cannot be the same as the current location.');
            return;
        }

        if (occupiedLocations.has(`${toLocation.warehouseId}-${toLocation.shelfId}-${toLocation.level}`)) {
            setError('The selected destination is already occupied.');
            return;
        }

        onSubmit(fromLocation, toLocation);
    };
    
    const fromLocationString = `${fromLocation.warehouseId} / ${fromLocation.shelfId} / L${fromLocation.level}`;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-4" onClick={onClose}>
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-lg p-6 sm:p-8" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-start mb-4">
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Transfer Contents</h2>
                    <button onClick={onClose} className="p-2 -mt-2 -mr-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
                        <XIcon className="h-6 w-6 text-gray-500" />
                    </button>
                </div>
                
                <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                    <p className="text-sm text-gray-500 dark:text-gray-400">Current Location:</p>
                    <p className="font-bold text-lg text-gray-800 dark:text-gray-100">{fromLocationString}</p>
                </div>
                
                <form onSubmit={handleSubmit} className="space-y-4">
                     <div>
                        <h3 className="text-md font-semibold text-gray-800 dark:text-gray-200 mb-2">New Location</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <div>
                                <label htmlFor="warehouse-select" className="block text-sm font-medium mb-1">Warehouse</label>
                                <select id="warehouse-select" value={selectedWarehouseId} onChange={e => { setSelectedWarehouseId(e.target.value); setSelectedShelfId(''); setSelectedLevel(0); }} className={selectClassName}>
                                    <option value="">Select</option>
                                    {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                                </select>
                            </div>
                            <div className="relative" ref={shelfPickerRef}>
                                <label htmlFor="shelf-picker" className="block text-sm font-medium mb-1">Shelf</label>
                                <button id="shelf-picker" type="button" onClick={() => setIsShelfPickerOpen(!isShelfPickerOpen)} disabled={!selectedWarehouseId} className={pickerButtonClassName}>
                                    <span className={selectedShelfId ? '' : 'text-gray-400'}>{selectedShelf?.id || 'Select'}</span>
                                    <ChevronDownIcon className="w-5 h-5" />
                                </button>
                                {isShelfPickerOpen && (
                                    <div className="absolute z-20 w-full mt-1 bg-white dark:bg-gray-900 rounded-md shadow-lg max-h-60 flex flex-col ring-1 ring-black/5">
                                        <div className="p-2 border-b"><input type="text" placeholder="Search..." value={shelfSearchQuery} onChange={e => setShelfSearchQuery(e.target.value)} className="w-full px-3 py-2 bg-gray-100 dark:bg-gray-700 rounded-lg text-sm" autoFocus /></div>
                                        <div className="overflow-y-auto">{filteredGroupedShelves.map(g => <div key={g.id}><h4 className="px-3 py-2 text-xs font-bold uppercase bg-gray-50 dark:bg-gray-800">Aisle {g.id}</h4><div className="grid grid-cols-4 gap-1 p-2">{g.shelves.map(s => <button key={s.id} type="button" onClick={() => { setSelectedShelfId(s.id); setSelectedLevel(0); setIsShelfPickerOpen(false); setShelfSearchQuery(''); }} className={`py-2 text-xs rounded-md ${selectedShelfId === s.id ? 'bg-primary-600 text-white' : 'bg-gray-200 dark:bg-gray-700'}`}>{s.id}</button>)}</div></div>)}</div>
                                    </div>
                                )}
                            </div>
                            <div>
                                <label htmlFor="level-select" className="block text-sm font-medium mb-1">Level</label>
                                <select id="level-select" value={selectedLevel} onChange={e => setSelectedLevel(Number(e.target.value))} disabled={!selectedShelfId} className={selectClassName}>
                                    <option value="0">Select</option>
                                    {selectedShelf && Array.from({ length: selectedShelf.levels }, (_, i) => i + 1).map(l => <option key={l} value={l}>{l}</option>)}
                                </select>
                            </div>
                        </div>
                    </div>
                     {error && <p className="mt-2 text-sm text-center text-red-600 dark:text-red-400">{error}</p>}
                    <div className="mt-8 flex justify-end space-x-4">
                        <button type="button" onClick={onClose} className="px-6 py-2 font-semibold rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700">Cancel</button>
                        <button type="submit" className="px-6 py-2 bg-primary-600 text-white font-semibold rounded-lg shadow-md flex items-center gap-2">
                           <ArrowsRightLeftIcon className="w-5 h-5" />
                           Confirm Transfer
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
