

import React, { useState, useMemo } from 'react';
import { useModal } from '../contexts/ModalContext';
import { useWorkspace } from '../contexts/WorkspaceContext';
import { type Shipment, type Warehouse, type Shelf, type PalletLocation } from '../types';
import { XIcon } from './Icons';

export const LocationPickerModal: React.FC<{ isOpen: boolean; onClose: () => void; }> = ({ isOpen, onClose }) => {
    const { shipments, warehouseLayouts } = useWorkspace();
    const { locationPickerCallback } = useModal();
    
    const [selectedWarehouseId, setSelectedWarehouseId] = useState(warehouseLayouts[0]?.id || '');
    const [selectedLocation, setSelectedLocation] = useState<PalletLocation | null>(null);

    const locationMap = useMemo(() => {
        const map = new Map<string, Shipment>();
        shipments.forEach(shipment => {
            if (shipment.location) {
                const key = `${shipment.location.warehouseId}-${shipment.location.shelfId}-${shipment.location.level}`;
                map.set(key, shipment);
            }
        });
        return map;
    }, [shipments]);

    const warehouse = warehouseLayouts.find(w => w.id === selectedWarehouseId);

    const handleSelectLocation = (location: PalletLocation) => {
        setSelectedLocation(location);
    };

    const handleConfirm = () => {
        if (selectedLocation && locationPickerCallback) {
            locationPickerCallback(selectedLocation);
        }
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 z-50 flex items-center justify-center p-4" onClick={onClose}>
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-5xl h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
                <header className="flex-shrink-0 flex justify-between items-center p-4 border-b border-gray-200 dark:border-gray-700">
                     <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Select an Empty Location</h2>
                     <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
                        <XIcon className="h-6 w-6 text-gray-500" />
                    </button>
                </header>

                <div className="flex-shrink-0 p-4 border-b border-gray-200 dark:border-gray-700">
                     <div className="bg-gray-100 dark:bg-gray-700 rounded-lg p-1 inline-flex">
                        {warehouseLayouts.map(w => (
                             <button
                                key={w.id}
                                onClick={() => setSelectedWarehouseId(w.id)}
                                className={`w-full px-4 py-2 text-sm font-semibold rounded-md transition-colors duration-200 ${selectedWarehouseId === w.id ? 'bg-white dark:bg-gray-900 text-primary-600 shadow' : 'text-gray-600 dark:text-gray-300 hover:bg-white/50 dark:hover:bg-gray-800/50'}`}
                            >
                                {w.name}
                            </button>
                        ))}
                    </div>
                </div>

                <main className="flex-grow p-4 overflow-auto space-y-6">
                    {warehouse?.layout.map(aisle => (
                        <div key={aisle.id} className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                            <h3 className="text-xl font-bold text-center mb-4 text-gray-800 dark:text-gray-200">Aisle {aisle.id}</h3>
                            <div className="flex justify-between items-start gap-2">
                                <div className="flex-1 flex flex-wrap gap-x-3 gap-y-6 justify-center p-2">
                                {[...aisle.row1].sort((a,b) => a.id.localeCompare(b.id, undefined, {numeric: true})).map(shelf => (
                                    <div key={shelf.id} className="flex flex-col items-center">
                                        <p className="font-bold text-sm mb-1">{shelf.id}</p>
                                        <div className="flex flex-col-reverse gap-1.5">
                                            {Array.from({ length: shelf.levels }, (_, i) => i + 1).map(level => {
                                                const key = `${warehouse.id}-${shelf.id}-${level}`;
                                                const isOccupied = locationMap.has(key);
                                                const location = { warehouseId: warehouse.id, shelfId: shelf.id, level };
                                                const isSelected = selectedLocation && selectedLocation.warehouseId === location.warehouseId && selectedLocation.shelfId === location.shelfId && selectedLocation.level === location.level;

                                                return (
                                                    <button
                                                        key={level}
                                                        onClick={() => handleSelectLocation(location)}
                                                        className={`w-14 h-9 rounded flex items-center justify-center text-xs font-mono transition-all duration-200 ${
                                                            isSelected ? 'bg-green-500 text-white ring-2 ring-offset-2 ring-green-500' :
                                                            isOccupied ? 'bg-blue-200 dark:bg-blue-900/50 text-blue-800 dark:text-blue-200 hover:bg-blue-300 dark:hover:bg-blue-900' :
                                                            'bg-gray-200 dark:bg-gray-700 hover:bg-primary-200'
                                                        }`}
                                                    >L{level}</button>
                                                )
                                            })}
                                        </div>
                                    </div>
                                ))}
                                </div>
                                <div className="w-1 bg-yellow-400 dark:bg-yellow-500 rounded-full my-4 self-stretch"></div>
                                <div className="flex-1 flex flex-wrap gap-x-3 gap-y-6 justify-center p-2">
                                 {[...aisle.row2].sort((a,b) => a.id.localeCompare(b.id, undefined, {numeric: true})).map(shelf => (
                                    <div key={shelf.id} className="flex flex-col items-center">
                                        <p className="font-bold text-sm mb-1">{shelf.id}</p>
                                        <div className="flex flex-col-reverse gap-1.5">
                                            {Array.from({ length: shelf.levels }, (_, i) => i + 1).map(level => {
                                                const key = `${warehouse.id}-${shelf.id}-${level}`;
                                                const isOccupied = locationMap.has(key);
                                                const location = { warehouseId: warehouse.id, shelfId: shelf.id, level };
                                                 const isSelected = selectedLocation && selectedLocation.warehouseId === location.warehouseId && selectedLocation.shelfId === location.shelfId && selectedLocation.level === location.level;

                                                return (
                                                     <button
                                                        key={level}
                                                        onClick={() => handleSelectLocation(location)}
                                                        className={`w-14 h-9 rounded flex items-center justify-center text-xs font-mono transition-all duration-200 ${
                                                            isSelected ? 'bg-green-500 text-white ring-2 ring-offset-2 ring-green-500' :
                                                            isOccupied ? 'bg-blue-200 dark:bg-blue-900/50 text-blue-800 dark:text-blue-200 hover:bg-blue-300 dark:hover:bg-blue-900' :
                                                            'bg-gray-200 dark:bg-gray-700 hover:bg-primary-200'
                                                        }`}
                                                    >L{level}</button>
                                                )
                                            })}
                                        </div>
                                    </div>
                                ))}
                                </div>
                            </div>
                        </div>
                    ))}
                </main>

                <footer className="flex-shrink-0 flex justify-end items-center gap-4 p-4 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
                    <p className="text-sm text-gray-600 dark:text-gray-300 mr-auto">
                        Selected: {selectedLocation ? `${selectedLocation.warehouseId}/${selectedLocation.shelfId}/L${selectedLocation.level}` : 'None'}
                    </p>
                    <button onClick={onClose} className="px-6 py-2 rounded-lg font-semibold hover:bg-gray-100 dark:hover:bg-gray-700">Cancel</button>
                    <button onClick={handleConfirm} disabled={!selectedLocation} className="px-6 py-2 rounded-lg font-semibold bg-primary-600 text-white hover:bg-primary-700 disabled:bg-gray-400">Confirm Selection</button>
                </footer>
            </div>
        </div>
    );
};