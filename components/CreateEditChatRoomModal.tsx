
import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { type ChatRoom } from '../types';
import * as chatService from '../services/chatService';

interface CreateEditChatRoomModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (roomData: Omit<ChatRoom, 'id' | 'createdAt'>, existingRoomId?: string) => void;
    existingRoom: ChatRoom | null;
    allRoles: string[];
}

export const CreateEditChatRoomModal: React.FC<CreateEditChatRoomModalProps> = ({ isOpen, onClose, onSave, existingRoom, allRoles }) => {
    const { user } = useAuth();
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [selectedRoles, setSelectedRoles] = useState<Set<string>>(new Set());
    const [error, setError] = useState('');

    useEffect(() => {
        if (isOpen) {
            setName(existingRoom?.name || '');
            setDescription(existingRoom?.description || '');
            setSelectedRoles(new Set(existingRoom?.allowedRoles || []));
            setError('');
        }
    }, [isOpen, existingRoom]);
    
    const handleRoleToggle = (role: string) => {
        setSelectedRoles(prev => {
            const newSet = new Set(prev);
            if (newSet.has(role)) {
                newSet.delete(role);
            } else {
                newSet.add(role);
            }
            return newSet;
        });
    };

    if (!isOpen) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!name.trim()) {
            setError('Chat room name is required.');
            return;
        }
        if (!user) {
            setError('You must be logged in.');
            return;
        }
        
        onSave({
            name: name.trim(),
            description: description.trim(),
            allowedRoles: Array.from(selectedRoles),
            createdBy: existingRoom?.createdBy || user.uid,
            type: 'group', // This modal only creates group chats
            participantUids: [], // Not applicable for group chats
            participantDetails: {}, // Not applicable for group chats
        }, existingRoom?.id);
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-4" onClick={onClose}>
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-lg p-6" onClick={e => e.stopPropagation()}>
                <h2 className="text-xl font-bold mb-4">{existingRoom ? 'Edit Chat Room' : 'Create Chat Room'}</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label htmlFor="roomName" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Room Name</label>
                        <input
                            id="roomName"
                            type="text"
                            value={name}
                            onChange={e => setName(e.target.value)}
                            className="mt-1 w-full px-3 py-2 bg-gray-100 dark:bg-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                            required
                        />
                    </div>
                     <div>
                        <label htmlFor="roomDesc" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Description</label>
                        <input
                            id="roomDesc"
                            type="text"
                            value={description}
                            onChange={e => setDescription(e.target.value)}
                            className="mt-1 w-full px-3 py-2 bg-gray-100 dark:bg-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                        />
                    </div>
                     <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Allowed Roles</label>
                        <p className="text-xs text-gray-500 mt-1 mb-2">Select roles required to access this room. Leave all unchecked for a public room.</p>
                        <div className="max-h-40 overflow-y-auto space-y-1 p-3 bg-gray-50 dark:bg-gray-900/50 rounded-md">
                            {allRoles.map(role => (
                                <div key={role} className="flex items-center">
                                    <input
                                        type="checkbox"
                                        id={`role-check-${role}`}
                                        checked={selectedRoles.has(role)}
                                        onChange={() => handleRoleToggle(role)}
                                        className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                                    />
                                    <label htmlFor={`role-check-${role}`} className="ml-3 block text-sm font-medium text-gray-700 dark:text-gray-200">{role}</label>
                                </div>
                            ))}
                        </div>
                    </div>
                    {error && <p className="text-red-500 text-sm">{error}</p>}
                    <div className="flex justify-end gap-4 pt-4">
                        <button type="button" onClick={onClose} className="px-4 py-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">Cancel</button>
                        <button type="submit" className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700">Save</button>
                    </div>
                </form>
            </div>
        </div>
    );
};