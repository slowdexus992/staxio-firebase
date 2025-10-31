
import React from 'react';
import { type Invoice, type ReconciliationItem } from '../types';
import { XIcon, CheckCircleIcon, XCircleIcon, ExclamationTriangleIcon, ClipboardDocumentCheckIcon } from './Icons';

interface InvoiceDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: Invoice | null;
}

const SummarySection: React.FC<{
    title: string;
    items: ReconciliationItem[];
    Icon: React.ElementType;
    colorClasses: { bg: string; text: string; icon: string; };
    type: 'matched' | 'missing' | 'extra';
}> = ({ title, items, Icon, colorClasses, type }) => {
    if (items.length === 0) return null;
    
    return (
        <section>
            <h3 className={`text-lg font-semibold flex items-center gap-2 mb-3 ${colorClasses.text}`}>
                <Icon className={`w-6 h-6 ${colorClasses.icon}`}/>
                {title} ({items.length})
            </h3>
            <ul className={`space-y-2 p-3 rounded-lg ${colorClasses.bg}`}>
                {items.map((item, index) => (
                    <li key={index} className="flex justify-between items-center text-sm">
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
        </section>
    )
};


export const InvoiceDetailModal: React.FC<InvoiceDetailModalProps> = ({ isOpen, onClose, invoice }) => {

  if (!isOpen || !invoice || !invoice.result) return null;
  const { result } = invoice;
  const hasDiscrepancies = result.missing.length > 0 || result.extra.length > 0;

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-4"
      onClick={onClose}
      aria-modal="true"
      role="dialog"
    >
      <div
        className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col transform transition-all"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-start justify-between p-6 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-3">
                <ClipboardDocumentCheckIcon className="w-8 h-8 text-primary-600 dark:text-primary-400"/>
                <div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white truncate max-w-sm">{invoice.fileName}</h2>
                    {hasDiscrepancies ? (
                        <p className="text-sm text-red-500 dark:text-red-400 font-semibold">Discrepancies found.</p>
                    ) : (
                        <p className="text-sm text-green-600 dark:text-green-400 font-semibold">All items were successfully reconciled.</p>
                    )}
                     <p className="text-xs text-gray-400 mt-1">Reconciled by {invoice.reconciledBy?.name} on {invoice.reconciledAt ? new Date(invoice.reconciledAt).toLocaleDateString() : 'N/A'}</p>
                </div>
            </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
            <XIcon className="h-6 w-6 text-gray-500 dark:text-gray-400" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
            <SummarySection 
                title="Missing Items"
                items={result.missing}
                Icon={XCircleIcon}
                colorClasses={{ bg: 'bg-red-50 dark:bg-red-900/30', text: 'text-red-700 dark:text-red-300', icon: 'text-red-500 dark:text-red-400' }}
                type="missing"
            />
             <SummarySection 
                title="Extra / Unrecognized Items"
                items={result.extra}
                Icon={ExclamationTriangleIcon}
                colorClasses={{ bg: 'bg-yellow-50 dark:bg-yellow-900/30', text: 'text-yellow-700 dark:text-yellow-300', icon: 'text-yellow-500 dark:text-yellow-400' }}
                type="extra"
            />
            <SummarySection 
                title="Matched Items"
                items={result.matched}
                Icon={CheckCircleIcon}
                colorClasses={{ bg: 'bg-green-50 dark:bg-green-900/30', text: 'text-green-700 dark:text-green-300', icon: 'text-green-500 dark:text-green-400' }}
                type="matched"
            />
        </div>

        <div className="p-4 bg-gray-50 dark:bg-gray-900/50 border-t border-gray-200 dark:border-gray-700 flex justify-end">
            <button
                onClick={onClose}
                className="px-6 py-2 bg-primary-600 text-white font-semibold rounded-lg shadow-md hover:bg-primary-700"
            >
                Close
            </button>
        </div>
      </div>
    </div>
  );
};
