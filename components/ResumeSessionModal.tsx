import React from 'react';
import { useUI } from '../contexts/UIContext';
import { useWorkspace } from '../contexts/WorkspaceContext';
import { useToast } from '../contexts/ToastContext';
import { ClipboardDocumentCheckIcon } from './Icons';
import { type ReconciliationSessionState } from '../types';

export const ResumeSessionModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
}> = ({ isOpen, onClose }) => {
    const { sessionToResume, setUIState, setView } = useUI();
    const { invoices } = useWorkspace();
    const { addToast } = useToast();

    if (!isOpen || !sessionToResume) {
        return null;
    }

    const invoiceForSession = invoices.find(inv => inv.id === sessionToResume.invoiceId);

    const handleResume = () => {
        if (!invoiceForSession) {
            addToast('Could not find the original invoice for this session. Discarding.', 'error');
            localStorage.removeItem('staxio-reconciliation-session');
            setUIState({ sessionToResume: null });
            onClose();
            return;
        }
        setUIState({
            reconciliationSession: sessionToResume,
            activeInvoice: invoiceForSession,
            sessionToResume: null,
        });
        setView('invoiceReconciliation');
        onClose();
        addToast('Resumed reconciliation session.', 'success');
    };

    const handleDiscard = () => {
        localStorage.removeItem('staxio-reconciliation-session');
        setUIState({ reconciliationSession: null, sessionToResume: null });
        onClose();
        addToast('Saved session discarded.', 'info');
    };
    
    const handleModalClose = () => {
        setUIState({ sessionToResume: null });
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-4" onClick={handleModalClose} aria-modal="true" role="dialog">
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-md p-6 sm:p-8" onClick={e => e.stopPropagation()}>
                <div className="text-center">
                    <ClipboardDocumentCheckIcon className="mx-auto h-12 w-12 text-primary-500" />
                    <h2 className="mt-4 text-2xl font-bold text-gray-900 dark:text-white">Unfinished Session Found</h2>
                    <p className="mt-2 text-gray-500 dark:text-gray-400">
                        You have an incomplete invoice reconciliation for:
                    </p>
                    <p className="mt-1 font-semibold text-gray-800 dark:text-gray-200">
                        {invoiceForSession?.fileName || 'Unknown Invoice'}
                    </p>
                    <p className="mt-4 text-gray-500 dark:text-gray-400">
                        Would you like to resume where you left off?
                    </p>
                </div>
                
                <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <button
                        type="button"
                        onClick={handleDiscard}
                        className="w-full px-4 py-3 bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-200 font-semibold rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500"
                    >
                        Discard
                    </button>
                    <button
                        type="button"
                        onClick={handleResume}
                        className="w-full px-4 py-3 bg-primary-600 text-white font-semibold rounded-lg shadow-md hover:bg-primary-700"
                    >
                        Resume Session
                    </button>
                </div>
            </div>
        </div>
    );
};
