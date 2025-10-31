

import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useUI } from '../contexts/UIContext';
import { useModal } from '../contexts/ModalContext';
import { useWorkspace } from '../contexts/WorkspaceContext';
import { useLanguage } from '../contexts/LanguageContext';
import { MagnifyingGlassIcon, SparklesIcon, UsersIcon, Bars3Icon } from './Icons';
import { type OnlineUser } from '../types';
import { OnlineUsersDropdown } from './OnlineUsersDropdown';

interface HeaderProps {
    onSearch: (query: string) => void;
    children?: React.ReactNode;
    onMobileNavToggle: () => void;
}

const SearchBar: React.FC<{ onSearch: (query: string) => void }> = ({ onSearch }) => {
    const { t } = useLanguage();
    const [query, setQuery] = React.useState('');

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        onSearch(query);
    };

    return (
        <form onSubmit={handleSearch} className="relative w-full max-w-sm lg:max-w-md mx-auto">
            <input
                type="text"
                value={query}
                onChange={(e) => {
                    setQuery(e.target.value);
                    if (e.target.value === '') {
                        onSearch(''); // clear search results when input is empty
                    }
                }}
                placeholder={t('header.searchPlaceholder')}
                className="w-full pl-10 pr-4 py-2 bg-gray-100 dark:bg-gray-700/60 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                aria-label={t('header.searchPlaceholder')}
            />
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
            </div>
        </form>
    );
};

export const Header: React.FC<HeaderProps> = ({ onSearch, children, onMobileNavToggle }) => {
    const { user } = useAuth();
    const { setMainView } = useUI();
    const { openModal } = useModal();
    const { onlineUsers, startDirectMessage } = useWorkspace();
    const [isUsersDropdownOpen, setUsersDropdownOpen] = React.useState(false);
    const { t } = useLanguage();

    const handleStartDM = (otherUser: OnlineUser) => {
        startDirectMessage(otherUser).then(room => {
            if (room) {
                setUsersDropdownOpen(false);
                setMainView('messages');
            }
        });
    };
    
    return (
        <header className="flex-shrink-0 bg-white dark:bg-gray-800/50 backdrop-blur-sm border-b border-gray-200 dark:border-gray-700/50 shadow-sm z-20">
            <div className="mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    <div className="flex items-center">
                        <button onClick={onMobileNavToggle} className="md:hidden p-2 rounded-full text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700" aria-label="Open navigation menu">
                           <Bars3Icon className="h-6 w-6"/>
                        </button>
                    </div>
                    
                    <div className="flex-1 hidden sm:flex justify-center px-4">
                        <SearchBar onSearch={onSearch} />
                    </div>

                    <div className="flex items-center gap-2">
                        {children}
                        <button onClick={() => openModal('askStaxio')} className="p-2 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700/50 rounded-full transition-colors flex items-center gap-2" title={t('header.askStaxio')} aria-label={t('header.askStaxio')}>
                            <SparklesIcon className="h-5 w-5" />
                        </button>
                        
                        <div className="relative">
                             <button 
                                onClick={() => setUsersDropdownOpen(prev => !prev)} 
                                className="p-2 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700/50 rounded-full transition-colors"
                                title={t('header.users')}
                                aria-label={t('header.users')}
                            >
                                <UsersIcon className="h-5 w-5" />
                            </button>
                            {isUsersDropdownOpen && (
                                <OnlineUsersDropdown 
                                    onlineUsers={onlineUsers} 
                                    currentUser={user}
                                    onStartDirectMessage={handleStartDM}
                                />
                            )}
                        </div>
                    </div>
                </div>
                 <div className="sm:hidden pb-3">
                    <SearchBar onSearch={onSearch} />
                 </div>
            </div>
        </header>
    );
};