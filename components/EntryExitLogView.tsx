

import React, { useState, useMemo, useRef } from 'react';
import { useWorkspace } from '../contexts/WorkspaceContext';
import { type ActivityLogEntry, type ActivityLogType } from '../types';
import { ArrowsRightLeftIcon } from './Icons';
import { Spinner } from './Spinner';
import { useVirtualizer } from '@tanstack/react-virtual';

const FilterInput: React.FC<{ label: string; value: string; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; }> = ({ label, value, onChange }) => (
    <div>
        <label htmlFor={`filter-${label}`} className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{label}</label>
        <input
            id={`filter-${label}`}
            type="text"
            placeholder={`Filter by ${label.toLowerCase()}...`}
            value={value}
            onChange={onChange}
            className="w-full px-3 py-2 bg-gray-100 dark:bg-gray-700 border-2 border-transparent rounded-lg text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
        />
    </div>
);

interface EntryExitLogViewProps {
    onViewDetails: (upc: string) => void;
}

export const EntryExitLogView: React.FC<EntryExitLogViewProps> = ({ onViewDetails }) => {
    const { activityLog, isLoading } = useWorkspace();
    const [logType, setLogType] = useState<'all' | ActivityLogType>('all');
    const [filter, setFilter] = useState('');
    
    const parentRef = useRef<HTMLDivElement>(null);

    const filteredEntries = useMemo(() => {
        const typeFiltered = logType === 'all' 
            ? activityLog 
            : activityLog.filter(entry => entry.type.toLowerCase() === logType);
        
        if (!filter) return typeFiltered;

        const filterLower = filter.toLowerCase();
        return typeFiltered.filter(entry => 
            entry.productName.toLowerCase().includes(filterLower) ||
            entry.description.toLowerCase().includes(filterLower) ||
            entry.user.name.toLowerCase().includes(filterLower)
        );
    }, [activityLog, filter, logType]);

    const rowVirtualizer = useVirtualizer({
        count: filteredEntries.length,
        getScrollElement: () => parentRef.current,
        estimateSize: () => 92, // Card height for mobile
    });

    const desktopRowVirtualizer = useVirtualizer({
        count: filteredEntries.length,
        getScrollElement: () => parentRef.current,
        estimateSize: () => 65, // Table row height for desktop
    });
    
    const renderCard = (entry: ActivityLogEntry) => (
      <button 
        key={entry.id} 
        disabled={!entry.upc}
        onClick={() => entry.upc && onViewDetails(entry.upc)}
        className="w-full text-left bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 flex gap-4 disabled:cursor-not-allowed hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
      >
        <div className={`flex-shrink-0 h-12 w-12 rounded-lg flex items-center justify-center ${entry.type === 'entry' ? 'bg-green-100 dark:bg-green-900/50' : 'bg-red-100 dark:bg-red-900/50'}`}>
          <img src={entry.imageUrl} alt={entry.productName} className="w-10 h-10 object-contain"/>
        </div>
        <div className="flex-grow">
          <div className="flex justify-between items-start">
            <p className="font-bold text-gray-900 dark:text-white">{entry.productName}</p>
            <p className={`text-lg font-bold ${entry.type === 'entry' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
              {entry.quantityChange > 0 ? '+' : ''}{entry.quantityChange.toLocaleString()}
            </p>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400">{new Date(entry.timestamp).toLocaleString()}</p>
          <div className="text-xs mt-1 text-gray-600 dark:text-gray-300">
            <p>{entry.description} <span className="italic">by {entry.user.name}</span></p>
          </div>
        </div>
      </button>
    );

    return (
        <div className="w-full max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 py-6 h-full flex flex-col">
            <div className="flex-shrink-0">
                <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
                    <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Activity Log</h2>
                    <div className="bg-gray-200 dark:bg-gray-700 rounded-lg p-1 inline-flex">
                        <button onClick={() => setLogType('all')} className={`px-3 py-1.5 text-sm font-semibold rounded-md transition-colors ${logType === 'all' ? 'bg-white dark:bg-gray-900 text-primary-600 shadow' : 'text-gray-600 dark:text-gray-300'}`}>All</button>
                        <button onClick={() => setLogType('entry')} className={`px-3 py-1.5 text-sm font-semibold rounded-md transition-colors ${logType === 'entry' ? 'bg-white dark:bg-gray-900 text-primary-600 shadow' : 'text-gray-600 dark:text-gray-300'}`}>Entries</button>
                        <button onClick={() => setLogType('exit')} className={`px-3 py-1.5 text-sm font-semibold rounded-md transition-colors ${logType === 'exit' ? 'bg-white dark:bg-gray-900 text-primary-600 shadow' : 'text-gray-600 dark:text-gray-300'}`}>Exits</button>
                    </div>
                </div>
                <div className="mb-6 p-4 bg-white/80 dark:bg-gray-800/80 rounded-lg shadow-md">
                    <FilterInput label={`Search Log`} value={filter} onChange={e => setFilter(e.target.value)} />
                </div>
            </div>

            {(isLoading && filteredEntries.length === 0) && (
                 <div className="text-center py-16 flex-grow flex flex-col justify-center">
                    <Spinner />
                </div>
            )}

            {(!isLoading && filteredEntries.length === 0) && (
                <div className="text-center py-16 flex-grow flex flex-col justify-center">
                    <ArrowsRightLeftIcon className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-lg font-medium text-gray-900 dark:text-white">No Records Found</h3>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                        {filter ? `No records match your search.` : `There are currently no records to display.`}
                    </p>
                </div>
            )}
            
            <div ref={parentRef} className="overflow-auto flex-grow h-full">
                {/* Mobile/Tablet Card View */}
                <div className="lg:hidden" style={{ height: `${rowVirtualizer.getTotalSize()}px`, width: '100%', position: 'relative' }}>
                    {rowVirtualizer.getVirtualItems().map(virtualItem => (
                        <div key={virtualItem.key} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: `${virtualItem.size}px`, transform: `translateY(${virtualItem.start}px)`, padding: '8px' }}>
                           {renderCard(filteredEntries[virtualItem.index])}
                        </div>
                    ))}
                </div>
                
                {/* Desktop Table View */}
                <div className="hidden lg:block bg-white dark:bg-gray-800 rounded-lg shadow-md h-full">
                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700 relative">
                        <thead className="bg-gray-50 dark:bg-gray-700 sticky top-0 z-10">
                            <tr>
                                <th scope="col" className="pl-6 py-3 w-16"><span className="sr-only">Image</span></th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Product</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Type</th>
                                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Quantity</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Date</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Details</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700" style={{ height: `${desktopRowVirtualizer.getTotalSize()}px`, position: 'relative' }}>
                            {desktopRowVirtualizer.getVirtualItems().map(virtualItem => {
                                const entry = filteredEntries[virtualItem.index];
                                return (
                                <tr 
                                    key={entry.id} 
                                    onClick={() => entry.upc && onViewDetails(entry.upc)}
                                    style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: `${virtualItem.size}px`, transform: `translateY(${virtualItem.start}px)` }}
                                    className={`flex items-center transition-colors ${entry.upc ? 'cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50' : ''}`}
                                >
                                    <td className="pl-6 py-4 w-16 flex-shrink-0">
                                        <div className="flex-shrink-0 h-10 w-10">
                                            <img className="h-10 w-10 rounded-md object-contain" src={entry.imageUrl} alt={entry.productName} />
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap flex-1">
                                        <div className="text-sm font-medium text-gray-900 dark:text-white">{entry.productName}</div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap flex-1">
                                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full capitalize ${entry.type === 'entry' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'}`}>
                                            {entry.type}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-semibold text-primary-600 dark:text-primary-400 flex-1">{entry.quantityChange > 0 ? '+' : ''}{entry.quantityChange.toLocaleString()}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400 flex-1">{new Date(entry.timestamp).toLocaleString()}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400 flex-1">
                                      <div>{entry.description}</div>
                                      <div className="text-xs italic">by {entry.user.name}</div>
                                    </td>
                                </tr>
                            )})}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};