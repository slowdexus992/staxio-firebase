import React, { useState } from 'react';
import { useError, type LoggedError } from '../contexts/ErrorContext';
import { useToast } from '../contexts/ToastContext';
import { TrashIcon, ChevronDownIcon, ClipboardIcon } from './Icons';

export const ErrorLogView: React.FC = () => {
    const { errors, clearErrors } = useError();
    const { addToast } = useToast();
    const [expandedErrorId, setExpandedErrorId] = useState<number | null>(null);

    const toggleExpand = (id: number) => {
        setExpandedErrorId(prevId => (prevId === id ? null : id));
    };

    const handleCopyError = (log: LoggedError) => {
        const errorDetails = `
Error Log Timestamp: ${new Date(log.timestamp).toLocaleString()}
--------------------------------------------------
Message: ${log.error.message}
--------------------------------------------------
Context:
${log.context ? JSON.stringify(log.context, null, 2) : 'No context provided.'}
--------------------------------------------------
Stack Trace:
${log.error.stack || 'No stack trace available.'}
        `.trim();

        navigator.clipboard.writeText(errorDetails).then(() => {
            addToast('Error details copied to clipboard.', 'success');
        }, (err) => {
            addToast('Failed to copy error details.', 'error');
            console.error('Could not copy text: ', err);
        });
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Client-Side Error Log</h3>
                <button 
                    onClick={clearErrors} 
                    disabled={errors.length === 0}
                    className="flex items-center px-4 py-2 bg-red-600 text-white text-sm font-semibold rounded-lg shadow-md hover:bg-red-700 disabled:bg-red-400 disabled:cursor-not-allowed"
                >
                    <TrashIcon className="w-5 h-5 mr-2" />
                    Clear Log
                </button>
            </div>
            
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
                <div className="max-h-[60vh] overflow-y-auto">
                    {errors.length === 0 ? (
                        <p className="p-8 text-center text-gray-500 dark:text-gray-400">No errors have been logged in this session.</p>
                    ) : (
                        <ul className="divide-y divide-gray-200 dark:divide-gray-700">
                            {errors.map(log => (
                                <li key={log.id}>
                                    <button
                                        onClick={() => toggleExpand(log.id)}
                                        className="w-full text-left p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50"
                                    >
                                        <div className="flex justify-between items-center">
                                            <div className="flex-grow min-w-0">
                                                <p className="text-sm font-semibold text-red-600 dark:text-red-400 truncate">{log.error.message}</p>
                                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{new Date(log.timestamp).toLocaleString()}</p>
                                            </div>
                                            <ChevronDownIcon className={`w-5 h-5 text-gray-400 ml-4 transition-transform ${expandedErrorId === log.id ? 'rotate-180' : ''}`} />
                                        </div>
                                    </button>
                                    {expandedErrorId === log.id && (
                                        <div className="px-4 pb-4 bg-gray-50 dark:bg-gray-700/50">
                                            <div className="mt-2 pt-2 border-t border-gray-200 dark:border-gray-600">
                                                <div className="flex justify-end mb-2">
                                                    <button
                                                        onClick={() => handleCopyError(log)}
                                                        className="flex items-center gap-2 px-3 py-1 text-xs font-semibold text-gray-700 dark:text-gray-200 bg-gray-200 dark:bg-gray-600 rounded-md hover:bg-gray-300 dark:hover:bg-gray-500"
                                                    >
                                                        <ClipboardIcon className="w-4 h-4" />
                                                        Copy Details
                                                    </button>
                                                </div>
                                                {log.context && (
                                                    <div>
                                                        <h4 className="text-xs font-bold uppercase text-gray-600 dark:text-gray-300">Context</h4>
                                                        <pre className="mt-1 p-2 bg-gray-200 dark:bg-gray-900 text-xs rounded-md whitespace-pre-wrap break-all">
                                                            {JSON.stringify(log.context, null, 2)}
                                                        </pre>
                                                    </div>
                                                )}
                                                <h4 className="mt-2 text-xs font-bold uppercase text-gray-600 dark:text-gray-300">Stack Trace</h4>
                                                <pre className="mt-1 p-2 bg-gray-200 dark:bg-gray-900 text-xs rounded-md whitespace-pre-wrap break-all">
                                                    {log.error.stack || 'No stack trace available.'}
                                                </pre>
                                            </div>
                                        </div>
                                    )}
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
        </div>
    );
};