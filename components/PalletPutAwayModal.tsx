
import React, { useEffect, useReducer, useMemo } from 'react';
import { useUI } from '../contexts/UIContext';
import { useModal } from '../contexts/ModalContext';
import { useWorkspace } from '../contexts/WorkspaceContext';
import { useToast } from '../contexts/ToastContext';
import { type InventoryItem, type PalletLocation, MasterProduct } from '../types';
import { BoxIcon, MapIcon, XIcon } from './Icons';

interface PalletPutAwayModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type GroupedItems = {
    [key: string]: { // Key is shipmentId
        name: string;
        items: InventoryItem[];
    }
};

type ReducerState = {
  groupedItems: GroupedItems;
  groupKeys: string[];
  currentIndex: number;
  isInitialized: boolean;
};

type ReducerAction =
  | { type: 'INIT'; payload: { grouped: GroupedItems, keys: string[]} }
  | { type: 'NEXT_GROUP' }
  | { type: 'RESET' };

const initialState: ReducerState = {
  groupedItems: {},
  groupKeys: [],
  currentIndex: 0,
  isInitialized: false,
};

const reducer = (state: ReducerState, action: ReducerAction): ReducerState => {
  switch (action.type) {
    case 'INIT':
      return {
        groupedItems: action.payload.grouped,
        groupKeys: action.payload.keys,
        currentIndex: 0,
        isInitialized: true,
      };
    case 'NEXT_GROUP':
      if (!state.isInitialized) return state;
      return {
        ...state,
        currentIndex: state.currentIndex + 1,
      };
    case 'RESET':
      return initialState;
    default:
      return state;
  }
};


export const PalletPutAwayModal: React.FC<PalletPutAwayModalProps> = ({ isOpen, onClose }) => {
  const { assignLocationToItems, shipments, productCatalog } = useWorkspace();
  const { unlocatedItems } = useModal();
  const { openModal } = useModal();
  const { addToast } = useToast();
  
  const [state, dispatch] = useReducer(reducer, initialState);
  const { groupedItems, groupKeys, currentIndex, isInitialized } = state;

  const currentGroupKey = useMemo(() => groupKeys[currentIndex], [groupKeys, currentIndex]);
  const currentGroup = useMemo(() => groupedItems[currentGroupKey], [groupedItems, currentGroupKey]);
  const productMap = useMemo(() => new Map(productCatalog.map(p => [p.upc, p])), [productCatalog]);

  // Effect to initialize or reset state based on modal visibility
  useEffect(() => {
    if (isOpen && unlocatedItems && unlocatedItems.length > 0 && !isInitialized) {
      const shipmentMap = new Map(shipments.map(s => [s.id, s.name]));
      const grouped = unlocatedItems.reduce((acc, item) => {
        const key = item.shipmentId;
        if (!acc[key]) {
            acc[key] = { name: shipmentMap.get(key) || `Shipment ${key.slice(0,5)}`, items: [] };
        }
        acc[key].items.push(item);
        return acc;
      }, {} as GroupedItems);

      dispatch({ type: 'INIT', payload: { grouped, keys: Object.keys(grouped) } });

    } else if (!isOpen && isInitialized) {
      dispatch({ type: 'RESET' });
    }
  }, [isOpen, unlocatedItems, isInitialized, shipments]);
  
  // Effect to handle the completion of the put-away process.
  useEffect(() => {
    if (isInitialized && groupKeys.length > 0 && currentIndex >= groupKeys.length) {
      addToast('All received items have been processed.', 'success');
      onClose();
    }
  }, [currentIndex, groupKeys, isInitialized, onClose, addToast]);

  const handleAssignLocation = () => {
    if (!currentGroup) return;

    const locationPickerCallback = (location: PalletLocation) => {
      const itemIdsToUpdate = currentGroup.items.map(item => item.id);
      assignLocationToItems(itemIdsToUpdate, location)
        .then(() => {
          addToast(`Location assigned to items from ${currentGroup.name}.`, 'success');
          dispatch({ type: 'NEXT_GROUP' });
        })
        .catch(err => {
          addToast(err instanceof Error ? err.message : 'Failed to assign location.', 'error');
        });
    };

    openModal('locationPicker', { locationPickerCallback });
  };

  const handleSkip = () => {
    addToast(`Items from ${currentGroup.name} remain unlocated.`, 'info');
    dispatch({ type: 'NEXT_GROUP' });
  };
  
  if (!isOpen || !currentGroup) {
    return null;
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-lg p-6 sm:p-8" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-start mb-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Put-Away Items</h2>
            <p className="text-gray-500 dark:text-gray-400">Assigning Batch {currentIndex + 1} of {groupKeys.length}</p>
          </div>
          <button onClick={onClose} className="p-2 -mt-2 -mr-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
            <XIcon className="h-6 w-6 text-gray-500" />
          </button>
        </div>

        <div className="my-6 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
            <p className="text-sm text-center text-gray-500 dark:text-gray-400">From Shipment:</p>
            <p className="font-bold text-xl text-center text-gray-800 dark:text-gray-100">{currentGroup.name}</p>
            <div className="mt-4 max-h-40 overflow-y-auto space-y-2 pr-2">
                {currentGroup.items.map(item => {
                    const productInfo = productMap.get(item.upc);
                    return (
                        <div key={item.id} className="text-sm flex justify-between items-center">
                            <span className="text-gray-700 dark:text-gray-200 truncate pr-2">{productInfo?.product || 'Unknown Product'}</span>
                            <span className="font-semibold text-gray-800 dark:text-gray-100 flex-shrink-0">x {item.quantity}</span>
                        </div>
                    );
                })}
            </div>
        </div>

        <div className="space-y-4">
            <button
                onClick={handleAssignLocation}
                className="w-full flex items-center justify-center gap-3 px-4 py-3 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 transition-transform transform hover:scale-105 active:scale-100"
            >
                <MapIcon className="w-6 h-6" />
                Assign Shelf Location
            </button>
            <button
                onClick={handleSkip}
                className="w-full px-4 py-3 bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-100 font-semibold rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500"
            >
                Leave Unlocated (Skip)
            </button>
        </div>
      </div>
    </div>
  );
};
