
import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useUI } from '../contexts/UIContext';
import { useTheme } from '../contexts/ThemeContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useWorkspace } from '../contexts/WorkspaceContext';
import { 
    LogoIcon, 
    ArchiveBoxIcon, 
    MapIcon, 
    ArrowsRightLeftIcon, 
    Squares2X2Icon, 
    DocumentTextIcon, 
    ChartBarIcon,
    ShieldCheckIcon,
    SunIcon,
    MoonIcon,
    ArrowRightOnRectangleIcon,
    XMarkIcon,
    Cog6ToothIcon,
    ChatBubbleLeftRightIcon,
    LinkIcon,
    ChevronDoubleLeftIcon,
    ChevronDoubleRightIcon
} from './Icons';

type MainView = ReturnType<typeof useUI>['mainView'];

interface NavItemProps {
    id: MainView;
    label: string;
    icon: React.ElementType;
    isActive: boolean;
    isCollapsed: boolean;
    onClick: (view: MainView, state?: any) => void;
    notificationCount?: number;
}

const NavItem: React.FC<NavItemProps> = ({ id, label, icon: Icon, isActive, isCollapsed, onClick, notificationCount }) => (
    <button
        onClick={() => onClick(id)}
        className={`w-full flex items-center px-4 py-2.5 text-sm font-medium rounded-lg transition-colors duration-200 group relative ${isActive
            ? 'bg-primary-100 dark:bg-primary-900/50 text-primary-700 dark:text-primary-200'
            : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
        }`}
        aria-label={label}
    >
        <Icon className="h-6 w-6 flex-shrink-0" />
        <span className={`ml-4 whitespace-nowrap transition-opacity duration-200 ${isCollapsed ? 'opacity-0' : 'opacity-100'}`}>
            {label}
        </span>
        {notificationCount && notificationCount > 0 && (
            <span className={`absolute text-white text-xs font-bold bg-red-500 rounded-full flex items-center justify-center
                ${isCollapsed 
                    ? 'w-2.5 h-2.5 top-2 right-3 border-2 border-white dark:border-gray-800' 
                    : 'h-5 min-w-[20px] px-1.5 top-1/2 -translate-y-1/2 right-4'
                }`
            }>
              {!isCollapsed && notificationCount}
            </span>
        )}
    </button>
);

interface SideNavProps {
  isMobileNavOpen: boolean;
  setMobileNavOpen: (isOpen: boolean) => void;
}

export const SideNav: React.FC<SideNavProps> = ({ isMobileNavOpen, setMobileNavOpen }) => {
    const { user, logout } = useAuth();
    const { mainView, setMainView, isSideNavCollapsed, toggleSideNav } = useUI();
    const { theme, toggleTheme } = useTheme();
    const { t } = useLanguage();
    const { unreadChatRooms } = useWorkspace();

    const navItems: { id: MainView; label: string; icon: React.ElementType; notificationCount?: number; }[] = [
      { id: 'dashboard', label: t('nav.dashboard'), icon: Squares2X2Icon },
      { id: 'list', label: t('nav.catalog'), icon: ArchiveBoxIcon },
      { id: 'map', label: t('nav.map'), icon: MapIcon },
      { id: 'entryExit', label: t('nav.activity'), icon: ArrowsRightLeftIcon },
      { id: 'messages', label: t('nav.messages'), icon: ChatBubbleLeftRightIcon, notificationCount: unreadChatRooms.size },
      { id: 'invoices', label: t('nav.invoices'), icon: DocumentTextIcon },
      { id: 'linkUpc', label: t('nav.linkUpc'), icon: LinkIcon },
      { id: 'reports', label: t('nav.reports'), icon: ChartBarIcon },
    ];
    
    const adminNavItem: { id: MainView; label: string; icon: React.ElementType; } = { id: 'admin', label: t('nav.admin'), icon: ShieldCheckIcon };

    return (
        <>
            {/* Overlay for mobile */}
            <div 
                className={`fixed inset-0 bg-black bg-opacity-50 z-30 md:hidden transition-opacity ${isMobileNavOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
                onClick={() => setMobileNavOpen(false)}
            ></div>

            <aside className={`fixed md:relative top-0 left-0 h-full bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col z-40 transition-all duration-300 ease-in-out ${isMobileNavOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 ${isSideNavCollapsed ? 'w-20' : 'w-64'}`}>
                <div className={`flex items-center flex-shrink-0 px-4 h-16 border-b border-gray-200 dark:border-gray-700 ${isSideNavCollapsed ? 'justify-center' : 'justify-between'}`}>
                    {!isSideNavCollapsed && <LogoIcon className="h-8 w-auto text-primary-600 dark:text-primary-400" />}
                    <LogoIcon className={`h-8 w-auto text-primary-600 dark:text-primary-400 ${!isSideNavCollapsed ? 'hidden' : ''}`}/>
                    <button onClick={() => setMobileNavOpen(false)} className="md:hidden text-gray-500 dark:text-gray-400">
                        <XMarkIcon className="h-6 w-6"/>
                    </button>
                </div>
                
                <nav className="flex-grow px-2 py-4 space-y-1 overflow-y-auto">
                    {navItems.map(item => <NavItem key={item.id} {...item} isActive={mainView === item.id} isCollapsed={isSideNavCollapsed} onClick={setMainView} />)}
                    {user?.roles.includes('admin') && <NavItem key={adminNavItem.id} {...adminNavItem} isActive={mainView === adminNavItem.id} isCollapsed={isSideNavCollapsed} onClick={setMainView}/>}
                </nav>

                <div className="flex-shrink-0 border-t border-gray-200 dark:border-gray-700">
                    <div className="p-2">
                        {!isSideNavCollapsed && user && (
                            <div className="flex items-center p-2 mb-2">
                                <img src={user.picture || ''} alt="User" className="w-10 h-10 rounded-full" referrerPolicy="no-referrer" />
                                <div className="ml-3 overflow-hidden">
                                    <p className="text-sm font-semibold text-gray-800 dark:text-white truncate">{user.name}</p>
                                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{user.email}</p>
                                </div>
                            </div>
                        )}
                        <div className="space-y-1">
                            <NavItem id="settings" label={t('nav.settings')} icon={Cog6ToothIcon} isActive={mainView === 'settings'} isCollapsed={isSideNavCollapsed} onClick={setMainView} />
                            <button onClick={toggleTheme} className="w-full flex items-center px-4 py-2.5 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg group">
                                {theme === 'light' ? <MoonIcon className="h-6 w-6" /> : <SunIcon className="h-6 w-6" />}
                                <span className={`ml-4 whitespace-nowrap transition-opacity duration-200 ${isSideNavCollapsed ? 'opacity-0' : 'opacity-100'}`}>
                                    {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
                                </span>
                            </button>
                            <button onClick={logout} className="w-full flex items-center px-4 py-2.5 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg group">
                                <ArrowRightOnRectangleIcon className="h-6 w-6"/>
                                <span className={`ml-4 whitespace-nowrap transition-opacity duration-200 ${isSideNavCollapsed ? 'opacity-0' : 'opacity-100'}`}>
                                    {t('nav.logout')}
                                </span>
                            </button>
                        </div>
                    </div>
                    <div className={`hidden md:flex p-2 border-t border-gray-200 dark:border-gray-700 ${isSideNavCollapsed ? 'justify-center' : 'justify-end'}`}>
                        <button 
                            onClick={toggleSideNav} 
                            className="p-2 rounded-full text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                            aria-label={isSideNavCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                        >
                            {isSideNavCollapsed ? <ChevronDoubleRightIcon className="h-5 w-5" /> : <ChevronDoubleLeftIcon className="h-5 w-5" />}
                        </button>
                    </div>
                </div>
            </aside>
        </>
    );
};
