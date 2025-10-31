import React, { useState, useEffect } from 'react';
import { type UrgencyLevel, type ActionRequest } from '../types';
import { XIcon, BoltIcon } from './Icons';

interface ActionRequestModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSend: (requestData: Omit<ActionRequest, 'status' | 'completedBy' | 'completedAt'>) => void;
}

export const ActionRequestModal: React.FC<ActionRequestModalProps> = ({ isOpen, onClose, onSend }) => {
    const [title, setTitle] = useState('');
    const [notes, setNotes] = useState('');
    const [urgency, setUrgency] = useState<UrgencyLevel>('medium');
    const [error, setError] = useState('');

    useEffect(() => {
        if (isOpen) {
            setTitle('');
            setNotes('');
            setUrgency('medium');
            setError('');
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!title.trim()) {
            setError('Request title cannot be empty.');
            return;
        }
        onSend({
            title: title.trim(),
            notes: notes.trim() || undefined,
            urgency,
        });
    };
    
    const urgencyOptions: { level: UrgencyLevel, label: string, color: string }[] = [
        { level: 'low', label: 'Low', color: 'bg-green-500' },
        { level: 'medium', label: 'Medium', color: 'bg-yellow-500' },
        { level: 'high', label: 'High', color: 'bg-red-500' },
    ];

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-4" onClick={onClose}>
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-lg p-6 sm:p-8" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-start mb-4">
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Create Action Request</h2>
                    <button onClick={onClose} className="p-2 -m-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
                        <XIcon className="h-6 w-6 text-gray-500 dark:text-gray-400" />
                    </button>
                </div>
                
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                        <label htmlFor="request-title" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Task / Request <span className="text-red-500">*</span>
                        </label>
                        <input
                            id="request-title"
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            className="w-full px-4 py-2 bg-gray-100 dark:bg-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                            placeholder="e.g., Pull order #12345 for shipment"
                            autoFocus
                        />
                    </div>
                    
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Urgency</label>
                        <div className="flex space-x-2 rounded-lg bg-gray-100 dark:bg-gray-700 p-1">
                            {urgencyOptions.map(option => (
                                <button
                                    key={option.level}
                                    type="button"
                                    onClick={() => setUrgency(option.level)}
                                    className={`w-full py-2 text-sm font-semibold rounded-md transition-all duration-200 ${
                                        urgency === option.level 
                                            ? 'bg-white dark:bg-gray-900 text-primary-600 dark:text-primary-300 shadow' 
                                            : 'text-gray-600 dark:text-gray-400 hover:bg-white/50 dark:hover:bg-gray-800/50'
                                    }`}
                                >
                                    {option.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div>
                        <label htmlFor="request-notes" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Additional Notes (Optional)
                        </label>
                        <textarea
                            id="request-notes"
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            rows={3}
                            className="w-full px-4 py-2 bg-gray-100 dark:bg-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                            placeholder="Add any extra details here..."
                        />
                    </div>
                    
                    {error && <p className="text-sm text-center text-red-500 dark:text-red-400">{error}</p>}
                    
                    <div className="flex justify-end gap-4 pt-2">
                        <button type="button" onClick={onClose} className="px-6 py-2 rounded-lg font-semibold hover:bg-gray-100 dark:hover:bg-gray-700">
                            Cancel
                        </button>
                        <button type="submit" className="px-6 py-2 rounded-lg font-semibold bg-primary-600 text-white shadow-md hover:bg-primary-700">
                            Send Request
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
