
import React, { useEffect } from 'react';
import { useWorkspace } from '../contexts/WorkspaceContext';
import { useUI } from '../contexts/UIContext';
import { useModal } from '../contexts/ModalContext';
import { type Invoice, type ReconciliationSessionState } from '../types';
import { Spinner } from './Spinner';
import { PlusIcon, ClipboardDocumentCheckIcon } from './Icons';

export const InvoiceHistoryView: React.FC = () => {
    const { invoices, isLoading } = useWorkspace();
    const { setView, setUIState } = useUI();
    const { openModal } = useModal();

    useEffect(() => {
        try {
            const savedSessionJSON = localStorage.getItem('staxio-reconciliation-session');
            if (savedSessionJSON) {
                const savedSession: ReconciliationSessionState = JSON.parse(savedSessionJSON);
                openModal('resumeSession', { sessionToResume: savedSession });
            }
        } catch (error) {
            console.error("Failed to parse saved reconciliation session:", error);
            localStorage.removeItem('staxio-reconciliation-session');
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleStartNew = () => {
        setUIState({ activeInvoice: null, reconciliationSession: null });
        setView('invoiceReconciliation');
    };

    const handleResume = (invoice: Invoice) => {
        setUIState({ activeInvoice: invoice });
        setView('invoiceReconciliation');
    };

    const handleViewSummary = (invoice: Invoice) => {
        openModal('invoiceDetail', { activeInvoice: invoice });
    };

    const getStatusChip = (status: Invoice['status']) => {
        switch (status) {
            case 'pending':
                return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200">Pending</span>;
            case 'in_progress':
                return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">In Progress</span>;
            case 'completed':
                return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">Completed</span>;
            default:
                return null;
        }
    };

    return (
        <div className="w-full max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 py-6 h-full flex flex-col">
            <div className="flex-shrink-0">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Invoice History</h2>
                    <button
                        onClick={handleStartNew}
                        className="flex items-center px-4 py-2 bg-primary-600 text-white font-semibold rounded-lg shadow-md hover:bg-primary-700"
                    >
                        <PlusIcon className="w-5 h-5 mr-2" />
                        Reconcile New Invoice
                    </button>
                </div>
            </div>

            {isLoading && invoices.length === 0 && (
                <div className="text-center py-16 flex-grow flex flex-col justify-center"><Spinner /></div>
            )}

            {!isLoading && invoices.length === 0 && (
                <div className="text-center py-16 flex-grow flex flex-col justify-center">
                    <ClipboardDocumentCheckIcon className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-lg font-medium text-gray-900 dark:text-white">No Invoices Found</h3>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                        Start by reconciling your first invoice.
                    </p>
                </div>
            )}

            {invoices.length > 0 && (
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-y-auto flex-grow">
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                            <thead className="bg-gray-50 dark:bg-gray-700 sticky top-0 z-10">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">File Name</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Status</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Created By</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Date</th>
                                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                {invoices.map(invoice => (
                                    <tr key={invoice.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="text-sm font-medium text-gray-900 dark:text-white">{invoice.fileName}</div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">{getStatusChip(invoice.status)}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800 dark:text-gray-200">{invoice.createdBy.name}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{new Date(invoice.createdAt).toLocaleString()}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-medium">
                                            {invoice.status === 'pending' && (
                                                <button onClick={() => handleResume(invoice)} className="text-primary-600 hover:text-primary-900 dark:text-primary-400 dark:hover:text-primary-200">Reconcile</button>
                                            )}
                                            {invoice.status === 'in_progress' && (
                                                <button onClick={() => handleResume(invoice)} className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-200">Resume</button>
                                            )}
                                            {invoice.status === 'completed' && (
                                                <button onClick={() => handleViewSummary(invoice)} className="text-green-600 hover:text-green-900 dark:text-green-400 dark:hover:text-green-200">View Summary</button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};