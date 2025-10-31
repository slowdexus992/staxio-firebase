
import React, { useState } from 'react';
import { useLanguage } from '../contexts/LanguageContext';

interface SetupProfileModalProps {
    onSubmit: (firstName: string, lastName: string) => Promise<void>;
}

export const SetupProfileModal: React.FC<SetupProfileModalProps> = ({ onSubmit }) => {
    const { t } = useLanguage();
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!firstName.trim() || !lastName.trim()) {
            setError(t('setupProfile.errorNamesRequired'));
            return;
        }
        setIsLoading(true);
        setError('');
        try {
            await onSubmit(firstName.trim(), lastName.trim());
        } catch (e) {
            setError(e instanceof Error ? e.message : 'An unknown error occurred.');
            setIsLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-gray-900 bg-opacity-80 z-50 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md p-8 transform transition-all">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white text-center">{t('setupProfile.title')}</h2>
                <p className="text-center text-gray-500 dark:text-gray-400 mt-2">{t('setupProfile.subtitle')}</p>
                
                <form onSubmit={handleSubmit} className="mt-8 space-y-6">
                    <div>
                        <label htmlFor="firstName" className="block text-sm font-medium text-gray-700 dark:text-gray-300">{t('setupProfile.firstName')}</label>
                        <input
                            id="firstName"
                            type="text"
                            value={firstName}
                            onChange={(e) => setFirstName(e.target.value)}
                            className="mt-1 w-full px-4 py-3 bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                            placeholder={t('setupProfile.firstNamePlaceholder')}
                            required
                            autoFocus
                        />
                    </div>
                     <div>
                        <label htmlFor="lastName" className="block text-sm font-medium text-gray-700 dark:text-gray-300">{t('setupProfile.lastName')}</label>
                        <input
                            id="lastName"
                            type="text"
                            value={lastName}
                            onChange={(e) => setLastName(e.target.value)}
                            className="mt-1 w-full px-4 py-3 bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                            placeholder={t('setupProfile.lastNamePlaceholder')}
                            required
                        />
                    </div>
                    
                    {error && <p className="text-sm text-red-600 dark:text-red-400 text-center">{error}</p>}
                    
                    <div>
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full mt-4 py-3 px-4 bg-primary-600 text-white font-semibold rounded-lg shadow-md hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:bg-primary-400 disabled:cursor-wait"
                        >
                            {isLoading ? t('common.loading') : t('setupProfile.saveAndContinue')}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
