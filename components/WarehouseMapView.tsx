

import React, { useState, useMemo, useEffect } from 'react';
import { type LocationSummaryDoc, type Warehouse, type Shelf, type PalletLocation } from '../types';
import { useWorkspace } from '../contexts/WorkspaceContext';
import { useUI } from '../contexts/UIContext';
import { AddShelfModal } from './AddShelfModal';
import { PalletDetailModal } from './PalletDetailModal';
import { PencilIcon, PlusIcon, ArrowsRightLeftIcon } from './Icons';
import { useModal } from '../contexts/ModalContext';

interface WarehouseMapViewProps {
    onViewDetails: (upc: string) => void;
}

const createLocationMap = (summaries: LocationSummaryDoc[]) => {
    const map = new Map<string, LocationSummaryDoc>();
    summaries.forEach(summary => {
        map.set(summary.id, summary);
    });
    return map;
};

const ShelfComponent: React.FC<{ 
    shelf: Shelf; 
    warehouseId: string; 
    locationMap: Map<string, LocationSummaryDoc>; 
    onSelectLevel: (location: PalletLocation) => void;
    highlightedLocation: string | null;
}> = ({ shelf, warehouseId, locationMap, onSelectLevel, highlightedLocation }) => {
    return (
        <div className="flex flex-col items-center">
            <div className="font-bold text-sm mb-1 text-gray-600 dark:text-gray-300 py-1">
                {shelf.id}
            </div>
            <div className="flex flex-col-reverse gap-1.5">
                {Array.from({ length: shelf.levels }, (_, i) => i + 1).map(level => {
                    const key = `${warehouseId}-${shelf.id}-${level}`;
                    const summary = locationMap.get(key);
                    const isOccupied = !!summary && summary.itemCount > 0;
                    const isHighlighted = highlightedLocation === key;

                    return (
                        <button
                            key={level}
                            onClick={() => onSelectLevel({ warehouseId, shelfId: shelf.id, level })}
                            className={`w-12 h-8 sm:w-14 sm:h-9 rounded flex items-center justify-center text-xs font-mono transition-all duration-200 ${
                                isHighlighted 
                                    ? 'bg-yellow-400 text-black shadow-lg ring-4 ring-offset-2 ring-yellow-400 dark:ring-offset-gray-800 animate-pulse'
                                    : isOccupied
                                    ? 'bg-primary-500 hover:bg-primary-400 text-white shadow-md cursor-pointer'
                                    : 'bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600'
                            }`}
                             aria-label={`Level ${level}, ${isOccupied ? `contains ${summary.itemCount} items` : 'empty'}, click to view details`}
                        >
                            L{level}
                        </button>
                    );
                })}
            </div>
        </div>
    );
};

export const WarehouseMapView: React.FC<WarehouseMapViewProps> = ({ onViewDetails }) => {
    const { locationSummaries, warehouseLayouts, saveLayouts } = useWorkspace();
    const { highlightedLocation, setUIState } = useUI();
    const { openModal } = useModal();

    const [selectedWarehouseId, setSelectedWarehouseId] = useState(warehouseLayouts[0]?.id || '');
    const [isEditMode, setIsEditMode] = useState(false);
    const [editableLayouts, setEditableLayouts] = useState<Warehouse[] | null>(null);
    
    const [isAddShelfModalOpen, setAddShelfModalOpen] = useState(false);
    const [shelfTarget, setShelfTarget] = useState<{ aisleId: string, row: 'row1' | 'row2' } | null>(null);
    
    const [selectedLocation, setSelectedLocation] = useState<PalletLocation | null>(null);

    const locationMap = useMemo(() => createLocationMap(locationSummaries), [locationSummaries]);

    useEffect(() => {
        let timer: ReturnType<typeof setTimeout>;
        if (highlightedLocation) {
            timer = setTimeout(() => {
                setUIState({ highlightedLocation: null });
            }, 3000); // Highlight for 3 seconds
        }
        return () => clearTimeout(timer);
    }, [highlightedLocation, setUIState]);
    
    const activeLayouts = isEditMode && editableLayouts ? editableLayouts : warehouseLayouts;
    const warehouse = activeLayouts.find(w => w.id === selectedWarehouseId);

    const handleEditClick = () => {
        setIsEditMode(true);
        setEditableLayouts(JSON.parse(JSON.stringify(warehouseLayouts)));
    };

    const handleCancelEdit = () => {
        setIsEditMode(false);
        setEditableLayouts(null);
    };

    const handleSaveChanges = () => {
        if (editableLayouts) {
            saveLayouts(editableLayouts);
            setIsEditMode(false);
            setEditableLayouts(null);
        }
    };
    
    const handleOpenAddShelf = (aisleId: string, row: 'row1' | 'row2') => {
        setShelfTarget({ aisleId, row });
        setAddShelfModalOpen(true);
    };

    const handleSelectLevel = (location: PalletLocation) => {
        setSelectedLocation(location);
    };

    const handleAddShelf = (newShelf: { id: string, levels: number }) => {
        if (!editableLayouts || !shelfTarget) return;

        const newLayouts = [...editableLayouts];
        const warehouseToUpdate = newLayouts.find(w => w.id === selectedWarehouseId);
        if (!warehouseToUpdate) return;
        
        const aisleToUpdate = warehouseToUpdate.layout.find(a => a.id === shelfTarget.aisleId);
        if (!aisleToUpdate) return;
        
        aisleToUpdate[shelfTarget.row].push({ id: newShelf.id, levels: newShelf.levels });
        
        setEditableLayouts(newLayouts);
        setAddShelfModalOpen(false);
        setShelfTarget(null);
    };
    
    const getExistingShelfIdsForAisle = () => {
        if (!warehouse || !shelfTarget) return [];
        const aisle = warehouse.layout.find(a => a.id === shelfTarget.aisleId);
        if (!aisle) return [];
        return [...aisle.row1.map(s => s.id), ...aisle.row2.map(s => s.id)];
    };
    
    const handleTransferClick = (location: PalletLocation) => {
        setSelectedLocation(null);
        openModal('transferShipment', { locationToTransfer: location });
    }

    const renderAisleRow = (shelves: Shelf[], aisleId: string, row: 'row1' | 'row2') => (
        <div className="flex-1 flex flex-col items-center min-w-0">
            <div className="flex flex-wrap gap-x-3 gap-y-6 justify-center p-2">
                 {shelves.length > 0 ? (
                    shelves.map(shelf => <ShelfComponent key={shelf.id} shelf={shelf} warehouseId={warehouse!.id} locationMap={locationMap} onSelectLevel={handleSelectLevel} highlightedLocation={highlightedLocation} />)
                 ) : <div className="w-full h-16 flex items-center justify-center text-gray-400 dark:text-gray-500">-</div>}
            </div>
            {isEditMode && (
                <button 
                    onClick={() => handleOpenAddShelf(aisleId, row)}
                    className="mt-2 flex items-center px-3 py-1 bg-green-100 text-green-800 text-xs font-semibold rounded-full hover:bg-green-200"
                >
                    <PlusIcon className="w-4 h-4 mr-1" />
                    Add Shelf
                </button>
            )}
        </div>
    );

    if (!warehouse) {
        return (
            <div className="w-full h-full flex items-center justify-center text-gray-500">
                Please select a warehouse. If none are available, the admin may need to configure them.
            </div>
        );
    }

    return (
        <div className="w-full h-full p-2 sm:p-6 overflow-auto">
            <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
                <div className="flex-grow flex justify-center sm:justify-start">
                    <div className="bg-gray-200 dark:bg-gray-700 rounded-lg p-1 inline-flex">
                        {activeLayouts.map(w => (
                             <button
                                key={w.id}
                                onClick={() => setSelectedWarehouseId(w.id)}
                                className={`w-full px-3 sm:px-4 py-2 text-sm font-semibold rounded-md transition-colors duration-200 ${selectedWarehouseId === w.id ? 'bg-white dark:bg-gray-900 text-primary-600 shadow' : 'text-gray-600 dark:text-gray-300 hover:bg-white/50 dark:hover:bg-gray-800/50'}`}
                            >
                                {w.name}
                            </button>
                        ))}
                    </div>
                </div>
                <div className="flex-shrink-0 w-full sm:w-auto flex justify-center">
                    {!isEditMode ? (
                        <button onClick={handleEditClick} className="flex items-center text-sm font-semibold px-4 py-2 bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 rounded-lg hover:bg-blue-200 dark:hover:bg-blue-800/70 transition-colors">
                            <PencilIcon className="w-4 h-4 mr-2" />
                            Edit Layout
                        </button>
                    ) : (
                        <div className="flex items-center space-x-2">
                            <button onClick={handleCancelEdit} className="px-4 py-2 text-sm font-semibold rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700">Cancel</button>
                            <button onClick={handleSaveChanges} className="px-4 py-2 text-sm font-semibold text-white bg-primary-600 rounded-lg hover:bg-primary-700">Save Changes</button>
                        </div>
                    )}
                </div>
            </div>


            {/* Warehouse Layout */}
            <div className="space-y-8">
                {warehouse.layout.map(aisle => (
                     <div key={aisle.id} className="p-2 sm:p-4 bg-white dark:bg-gray-800/50 rounded-lg shadow-sm">
                        <h3 className="text-xl font-bold text-center mb-4 text-gray-800 dark:text-gray-200">Aisle {aisle.id}</h3>
                        <div className="flex justify-between items-start gap-1 sm:gap-2">
                            {renderAisleRow(aisle.row1, aisle.id, 'row1')}
                            <div className="w-1 bg-yellow-400 dark:bg-yellow-500 rounded-full my-4 self-stretch"></div> {/* Aisle line */}
                            {renderAisleRow(aisle.row2, aisle.id, 'row2')}
                        </div>
                    </div>
                ))}
            </div>
            
            <PalletDetailModal
                location={selectedLocation}
                onClose={() => setSelectedLocation(null)}
                onViewDetails={onViewDetails}
                onTransfer={handleTransferClick}
            />

            <AddShelfModal 
                isOpen={isAddShelfModalOpen}
                onClose={() => setAddShelfModalOpen(false)}
                onAddShelf={handleAddShelf}
                existingShelfIds={getExistingShelfIdsForAisle()}
            />
        </div>
    );
};