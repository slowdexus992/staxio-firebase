

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { type MultiScanItem, type Warehouse, type PalletLocation, AggregatedProduct, ShipmentType } from '../types';
import { MANUAL_ENTRY_PLACEHOLDER } from '../constants';
import { useWorkspace } from '../contexts/WorkspaceContext';
import { useToast } from '../contexts/ToastContext';
import { SparklesIcon, ChevronDownIcon } from './Icons';

interface MultiAddSummaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: { shipmentName: string; location?: PalletLocation; itemsToAdd: MultiScanItem[]; type?: ShipmentType; }) => void;
  items: MultiScanItem[];
  warehouses: Warehouse[];
  defaultName: string;
}

const selectClassName = "w-full px-4 py-3 bg-gray-100 dark:bg-gray-700 border-2 border-transparent rounded-lg text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed";
const pickerButtonClassName = "w-full px-4 py-3 bg-gray-100 dark:bg-gray-700 border-2 border-transparent rounded-lg text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed flex justify-between items-center text-left";

export const MultiAddSummaryModal: React.FC<MultiAddSummaryModalProps> = ({ isOpen, onClose, onSubmit, items, warehouses, defaultName }) => {
  const { getAiStorageSuggestion } = useWorkspace();
  const { addToast } = useToast();
  const [shipmentName, setShipmentName] = useState(defaultName);
  const [isReturn, setIsReturn] = useState(false);
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string>('');
  const [selectedShelfId, setSelectedShelfId] = useState<string>('');
  const [selectedLevel, setSelectedLevel] = useState<number>(0);
  const [isShelfPickerOpen, setIsShelfPickerOpen] = useState(false);
  const [shelfSearchQuery, setShelfSearchQuery] = useState('');
  const [isSuggestingLocation, setIsSuggestingLocation] = useState(false);
  const [error, setError] = useState('');

  const inputRef = useRef<HTMLInputElement>(null);
  const shelfPickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      setShipmentName(defaultName);
      setIsReturn(false);
      setSelectedWarehouseId('');
      setSelectedShelfId('');
      setSelectedLevel(0);
      setError('');
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen, defaultName]);

  const handleSuggestLocation = async () => {
        setIsSuggestingLocation(true); setError('');
        try {
            const suggestion = await getAiStorageSuggestion();
            if (suggestion === "No empty slots available.") {
                addToast(suggestion, 'info');
                return;
            }
            const [wId, sId, lNum] = suggestion.split(' / ');
            const level = parseInt(lNum.replace('L', ''), 10);
            setSelectedWarehouseId(wId);
            setSelectedShelfId(sId);
            setSelectedLevel(level);
            addToast(`AI suggested location: ${suggestion}`, 'success');
        } catch (e) {
            setError(e instanceof Error ? e.message : 'AI suggestion failed.');
        } finally {
            setIsSuggestingLocation(false);
        }
  };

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
        .map(group => ({
            ...group,
            shelves: group.shelves.filter(shelf => shelf.id.toLowerCase().includes(query))
        }))
        .filter(group => group.shelves.length > 0);
  }, [groupedShelves, shelfSearchQuery]);

  const selectedShelf = selectedWarehouse?.layout
    .flatMap(aisle => [...aisle.row1, ...aisle.row2])
    .find(s => s.id === selectedShelfId);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
        if (shelfPickerRef.current && !shelfPickerRef.current.contains(event.target as Node)) {
            setIsShelfPickerOpen(false);
        }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!shipmentName.trim()) {
      setError('Shipment Name is required.');
      return;
    }
    const location: PalletLocation | undefined = (selectedWarehouseId && selectedShelfId && selectedLevel > 0)
        ? { warehouseId: selectedWarehouseId, shelfId: selectedShelfId, level: selectedLevel }
        : undefined;

    onSubmit({ shipmentName: shipmentName.trim(), location, itemsToAdd: items, type: isReturn ? 'return' : 'standard' });
  };
  
  if (!isOpen) return null;
  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-4" onClick={onClose} aria-modal="true" role="dialog">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-2xl p-6 sm:p-8 transform transition-all max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6 flex-shrink-0">Finalize New Inventory</h2>
        
        <div className="overflow-y-auto pr-2 flex-grow space-y-6">
          <form onSubmit={handleSubmit} className="space-y-6">
             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                 <div>
                    <label htmlFor="shipmentName" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Shipment Name</label>
                    <input id="shipmentName" ref={inputRef} type="text" value={shipmentName} onChange={e => setShipmentName(e.target.value)} className="w-full px-4 py-3 bg-gray-100 dark:bg-gray-700 border-2 border-transparent rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500" placeholder="e.g., Barcode Scan - June 10"/>
                </div>
                 <div className="flex items-end pb-2">
                     <div className="flex items-center h-full">
                        <input id="multi-isReturn" type="checkbox" checked={isReturn} onChange={e => setIsReturn(e.target.checked)} className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500" />
                        <label htmlFor="multi-isReturn" className="ml-2 block text-sm font-medium text-gray-700 dark:text-gray-300">Mark as Product Return (RMA)</label>
                    </div>
                </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-3">
                <h3 className="text-md font-semibold text-gray-800 dark:text-gray-200">Assign Location (Optional)</h3>
                <button type="button" onClick={handleSuggestLocation} disabled={isSuggestingLocation} className="flex items-center justify-center gap-2 px-3 py-1.5 text-xs font-semibold text-purple-700 dark:text-purple-300 bg-purple-100 dark:bg-purple-900/50 rounded-lg hover:bg-purple-200 disabled:opacity-50"><SparklesIcon className="w-4 h-4" />{isSuggestingLocation ? '...' : 'Suggest'}</button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="warehouse-select" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Warehouse</label>
                  <select id="warehouse-select" value={selectedWarehouseId} onChange={e => { setSelectedWarehouseId(e.target.value); setSelectedShelfId(''); setSelectedLevel(0); }} className={selectClassName}>
                      <option value="">Select</option>
                      {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                  </select>
                </div>
                <div className="relative" ref={shelfPickerRef}>
                  <label htmlFor="shelf-picker" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Shelf</label>
                  <button id="shelf-picker" type="button" onClick={() => setIsShelfPickerOpen(!isShelfPickerOpen)} disabled={!selectedWarehouseId} className={pickerButtonClassName}>
                      <span className={selectedShelfId ? '' : 'text-gray-400'}>{selectedShelf?.id || 'Select shelf'}</span>
                      <ChevronDownIcon className="w-5 h-5 text-gray-400" />
                  </button>
                  {isShelfPickerOpen && (
                      <div className="absolute z-20 w-full mt-1 bg-white dark:bg-gray-900 rounded-md shadow-lg max-h-64 flex flex-col ring-1 ring-black ring-opacity-5">
                          <div className="p-2 border-b border-gray-200 dark:border-gray-700"><input type="text" placeholder="Search shelves..." value={shelfSearchQuery} onChange={e => setShelfSearchQuery(e.target.value)} className="w-full px-3 py-2 bg-gray-100 dark:bg-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500" autoFocus/></div>
                          <div className="overflow-y-auto">{filteredGroupedShelves.length > 0 ? filteredGroupedShelves.map(group => (<div key={group.id}><h4 className="px-3 py-2 text-xs font-bold text-gray-500 uppercase bg-gray-50 dark:bg-gray-800">Aisle {group.id}</h4><div className="grid grid-cols-4 gap-2 p-2">{group.shelves.map(shelf => (<button key={shelf.id} type="button" onClick={() => { setSelectedShelfId(shelf.id); setSelectedLevel(0); setIsShelfPickerOpen(false); setShelfSearchQuery(''); }} className={`py-2 text-sm rounded-md transition-colors ${selectedShelfId === shelf.id ? 'bg-primary-600 text-white font-bold' : 'bg-gray-200 dark:bg-gray-700 hover:bg-primary-100 dark:hover:bg-primary-800'}`}>{shelf.id}</button>))}</div></div>)) : <p className="text-center text-gray-500 p-4">No shelves found.</p>}</div>
                      </div>
                  )}
                </div>
                <div>
                  <label htmlFor="level-select" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Level</label>
                  <select id="level-select" value={selectedLevel} onChange={e => setSelectedLevel(Number(e.target.value))} disabled={!selectedShelfId} className={selectClassName}>
                      <option value="0">Select</option>
                      {selectedShelf && Array.from({ length: selectedShelf.levels }, (_, i) => i + 1).map(level => (<option key={level} value={level}>{level}</option>))}
                  </select>
                </div>
              </div>
            </div>
          </form>

          <div>
            <h3 className="text-md font-semibold text-gray-800 dark:text-gray-200 mb-3">
                Scanned Items ({items.length} types, {totalQuantity} total units)
            </h3>
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1 border-t border-b border-gray-200 dark:border-gray-700 py-2">
                {items.map(({ item, quantity }) => (
                     <div key={item.upc} className="flex items-center gap-3 p-2 bg-gray-100 dark:bg-gray-700/80 rounded-lg">
                        <img src={item.imageUrl === MANUAL_ENTRY_PLACEHOLDER ? undefined : item.imageUrl} alt={item.product} className="w-10 h-10 rounded-md object-cover bg-gray-300 dark:bg-gray-600 flex-shrink-0" />
                       <div className="flex-grow text-gray-800 dark:text-gray-200 text-sm truncate">{item.product}</div>
                       <div className="text-gray-800 dark:text-gray-200 font-bold text-lg">x{quantity}</div>
                   </div>
                ))}
            </div>
          </div>
          {error && <p className="text-sm text-center text-red-600 dark:text-red-400">{error}</p>}
        </div>

        <div className="mt-8 flex justify-end space-x-4 flex-shrink-0">
          <button type="button" onClick={onClose} className="px-6 py-2 font-semibold text-gray-700 dark:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-transform duration-200 active:scale-95">Cancel</button>
          <button type="button" onClick={handleSubmit} className="px-6 py-2 bg-primary-600 text-white font-semibold rounded-lg shadow-md hover:bg-primary-700 transition-transform duration-200 hover:scale-105 active:scale-95">Create Shipment</button>
        </div>
      </div>
    </div>
  );
};