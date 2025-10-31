
import React, { useState, useEffect } from 'react';
import { type UserProfile } from '../types';
import { XIcon } from './Icons';

interface EditUserRolesModalProps {
    isOpen: boolean;
    onClose: () => void;
    user: UserProfile | null;
    onSave: (uid: string, roles: string[]) => void;
    allRoles: string[];
}

export const EditUserRolesModal: React.FC<EditUserRolesModalProps> = ({ isOpen, onClose, user, onSave, allRoles }) => {
    const [selectedRoles, setSelectedRoles] = useState<Set<string>>(new Set());

    useEffect(() => {
        if (user) {
            setSelectedRoles(new Set(user.roles));
        }
    }, [user]);

    if (!isOpen || !user) return null;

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
    
    const handleSave = () => {
        onSave(user.uid, Array.from(selectedRoles));
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-4" onClick={onClose}>
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
                <h2 className="text-xl font-bold mb-1">Edit Roles for</h2>
                <p className="text-gray-600 dark:text-gray-300 mb-4">{user.firstName} {user.lastName}</p>
                
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">Assign from available roles. New roles must be created in the main Admin Panel.</p>
                <div className="space-y-2 max-h-60 overflow-y-auto pr-2 border-t border-b border-gray-200 dark:border-gray-700 py-2">
                    {allRoles.length > 0 ? allRoles.map(role => (
                        <div key={role} className="flex items-center">
                            <input
                                type="checkbox"
                                id={`role-${role}`}
                                checked={selectedRoles.has(role)}
                                onChange={() => handleRoleToggle(role)}
                                className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                            />
                            <label htmlFor={`role-${role}`} className="ml-3 block text-sm font-medium text-gray-700 dark:text-gray-200">{role}</label>
                        </div>
                    )) : (
                        <p className="text-sm text-gray-400 text-center py-4">No roles created yet.</p>
                    )}
                </div>

                <div className="flex justify-end gap-4 mt-6">
                    <button type="button" onClick={onClose} className="px-4 py-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">Cancel</button>
                    <button onClick={handleSave} className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700">Save Roles</button>
                </div>
            </div>
        </div>
    );
};
