
import React, { useState, useMemo } from 'react';
import { type ReconciliationItem, InventoryItem } from '../types';
import { XIcon, CheckCircleIcon, XCircleIcon, ExclamationTriangleIcon, ClipboardDocumentCheckIcon, ChevronDownIcon } from './Icons';

interface AccordionSectionProps {
  title: string;
  items: ReconciliationItem[];
  Icon: React.ElementType;
  colorClasses: { bg: string; text: string; ring: string; };
  type: 'matched' | 'missing' | 'extra';
  startOpen: boolean;
}

const AccordionSection: React.FC<AccordionSectionProps> = ({ title, items, Icon, colorClasses, type, startOpen }) => {
    const [isOpen, setIsOpen] = useState(startOpen);

    if (items.length === 0) return null;

    return (
        <div className={`rounded-lg ${colorClasses.bg} border ${colorClasses.ring}`}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full flex justify-between items-center p-3 sm:p-4 text-left"
            >
                <div className={`flex items-center gap-3`}>
                    <Icon className={`w-6 h-6 ${colorClasses.text}`} />
                    <h3 className={`text-lg font-semibold ${colorClasses.text}`}>{title}</h3>
                </div>
                 <div className="flex items-center gap-4">
                    <span className="px-2.5 py-1 text-sm font-bold bg-white/50 dark:bg-black/20 rounded-full">{items.length}</span>
                    <ChevronDownIcon className={`w-6 h-6 text-gray-500 dark:text-gray-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
                </div>
            </button>
            {isOpen && (
                <div className="px-3 sm:px-4 pb-4">
                    <ul className="space-y-2 border-t border-black/10 dark:border-white/10 pt-3">
                        {items.map((item, index) => (
                            <li key={index} className="flex justify-between items-center text-sm p-2 rounded-md bg-white/50 dark:bg-black/10">
                                <div>
                                    <p className="font-medium text-gray-800 dark:text-gray-100">{item.productName}</p>
                                    <p className="font-mono text-xs text-gray-500 dark:text-gray-400">{item.upc || 'N/A'}</p>
                                </div>
                                <p className="font-bold">
                                    {type === 'missing' && `Missing: ${item.quantity}`}
                                    {type === 'extra' && `Extra: ${item.scannedQuantity}`}
                                    {type === 'matched' && `Qty: ${item.quantity}`}
                                </p>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
};

const StatCard: React.FC<{ label: string; value: number; colorClass?: string }> = ({ label, value, colorClass = 'text-gray-900 dark:text-white' }) => (
  <div className="bg-gray-100 dark:bg-gray-700/50 p-4 rounded-lg text-center">
    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{label}</p>
    <p className={`text-3xl font-bold mt-1 ${colorClass}`}>{value}</p>
  </div>
);

interface ReconciliationSummaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  result: {
    matched: ReconciliationItem[];
    missing: ReconciliationItem[];
    extra: ReconciliationItem[];
  } | null;
}

export const ReconciliationSummaryModal: React.FC<ReconciliationSummaryModalProps> = ({ isOpen, onClose, result }) => {
  if (!isOpen || !result) return null;

  const hasDiscrepancies = result.missing.length > 0 || result.extra.length > 0;
  const totalInvoiceItems = result.matched.length + result.missing.length;
  const totalItemsFound = result.matched.length + result.extra.length;
  const totalDiscrepancies = result.missing.length + result.extra.length;

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-4"
      onClick={onClose}
      aria-modal="true"
      role="dialog"
    >
      <div
        className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col transform transition-all"
        onClick={e => e.stopPropagation()}
      >
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <div className="flex justify-between items-start">
                 <div className="flex items-center gap-4">
                    {hasDiscrepancies ? (
                        <ExclamationTriangleIcon className="w-10 h-10 text-yellow-500 flex-shrink-0" />
                    ) : (
                        <CheckCircleIcon className="w-10 h-10 text-green-500 flex-shrink-0" />
                    )}
                    <div>
                        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                            {hasDiscrepancies ? "Reconciliation Complete: Discrepancies Found" : "Reconciliation Complete: Perfect Match!"}
                        </h2>
                         <p className="text-sm text-gray-500 dark:text-gray-400">The invoice has been processed. Review the summary below.</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-2 -mt-2 -mr-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                    <XIcon className="h-6 w-6 text-gray-500 dark:text-gray-400" />
                </button>
            </div>
        </div>

        <div className="p-6 overflow-y-auto space-y-6 bg-gray-50 dark:bg-gray-900/40">
            <div className="grid grid-cols-3 gap-4">
                <StatCard label="Invoice Items" value={totalInvoiceItems} />
                <StatCard label="Items Found" value={totalItemsFound} />
                <StatCard label="Discrepancies" value={totalDiscrepancies} colorClass={totalDiscrepancies > 0 ? 'text-red-600 dark:text-red-400' : undefined}/>
            </div>

            <AccordionSection 
                title="Missing Items"
                items={result.missing}
                Icon={XCircleIcon}
                colorClasses={{ 
                    bg: 'bg-red-100 dark:bg-red-900/30',
                    text: 'text-red-700 dark:text-red-300',
                    ring: 'border-red-200 dark:border-red-800'
                }}
                type="missing"
                startOpen={result.missing.length > 0}
            />
             <AccordionSection 
                title="Extra / Unrecognized Items"
                items={result.extra}
                Icon={ExclamationTriangleIcon}
                colorClasses={{ 
                    bg: 'bg-yellow-100 dark:bg-yellow-900/30',
                    text: 'text-yellow-700 dark:text-yellow-300',
                    ring: 'border-yellow-200 dark:border-yellow-800'
                }}
                type="extra"
                startOpen={result.extra.length > 0}
            />
            <AccordionSection 
                title="Matched Items"
                items={result.matched}
                Icon={CheckCircleIcon}
                colorClasses={{ 
                    bg: 'bg-green-100 dark:bg-green-900/30',
                    text: 'text-green-700 dark:text-green-300',
                    ring: 'border-green-200 dark:border-green-800'
                }}
                type="matched"
                startOpen={result.matched.length > 0 && !hasDiscrepancies}
            />
        </div>

        <div className="p-4 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 flex justify-end">
            <button
                onClick={onClose}
                className="px-8 py-2.5 bg-primary-600 text-white font-semibold rounded-lg shadow-md hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-opacity-75 active:scale-95 transition-transform"
            >
                Done
            </button>
        </div>
      </div>
    </div>
  );
};
