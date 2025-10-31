

import React, { useEffect } from 'react';
import { useWorkspace } from '../contexts/WorkspaceContext';
import { useUI } from '../contexts/UIContext';
import { useModal } from '../contexts/ModalContext';
import { useLanguage } from '../contexts/LanguageContext';
import { type DashboardAction, type ActivityLogEntry } from '../types';
import { 
    ArchiveBoxIcon, MapIcon, ExclamationTriangleIcon, LightBulbIcon,
    ChatBubbleLeftRightIcon, ClipboardDocumentListIcon, SparklesIcon,
    ArrowUpTrayIcon, ArrowDownTrayIcon, PencilIcon, InformationCircleIcon,
    ArrowsRightLeftIcon
} from './Icons';
import { Spinner } from './Spinner';

const iconMap: { [key: string]: React.FC<{className?: string}> } = {
    lightbulb: LightBulbIcon,
    warning: ExclamationTriangleIcon,
    chat: ChatBubbleLeftRightIcon,
    checklist: ClipboardDocumentListIcon,
    info: InformationCircleIcon,
};

const StatCard: React.FC<{ title: string; value: string | number; Icon: React.ElementType, onClick?: () => void }> = ({ title, value, Icon, onClick }) => {
    const Component = onClick ? 'button' : 'div';
    const classNames = `w-full bg-white dark:bg-gray-800 p-4 rounded-xl shadow-md flex items-center justify-between text-left ${onClick ? 'transition-transform transform hover:-translate-y-1' : ''}`;

    return (
        <Component onClick={onClick} className={classNames}>
            <div>
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{title}</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{value}</p>
            </div>
            <div className="bg-primary-100 dark:bg-primary-900/50 p-3 rounded-full">
                <Icon className="w-6 h-6 text-primary-600 dark:text-primary-400" />
            </div>
        </Component>
    );
};

const ActionCard: React.FC<{ action: DashboardAction, onAction: (action: DashboardAction['action']) => void }> = ({ action, onAction }) => {
    const Icon = iconMap[action.icon] || LightBulbIcon;
    return (
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-md flex items-start gap-4">
            <div className="bg-gray-100 dark:bg-gray-700 p-3 rounded-full">
                <Icon className="w-6 h-6 text-gray-600 dark:text-gray-300"/>
            </div>
            <div className="flex-grow">
                <h4 className="font-bold text-gray-800 dark:text-white">{action.title}</h4>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{action.description}</p>
                <button 
                    onClick={() => onAction(action.action)}
                    className="mt-3 text-sm font-semibold text-primary-600 dark:text-primary-400 hover:underline"
                >
                    {action.action.label}
                </button>
            </div>
        </div>
    );
};

const RecentActivityItem: React.FC<{ activity: ActivityLogEntry, onViewDetails: (upc: string) => void }> = ({ activity, onViewDetails }) => {
    const isClickable = !!activity.upc;
    const isEntry = activity.type === 'entry';
    return (
        <button
            onClick={() => isClickable && onViewDetails(activity.upc!)}
            disabled={!isClickable}
            className="w-full text-left p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 flex items-center gap-3 disabled:cursor-not-allowed"
        >
            <div className={`flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center ${isEntry ? 'bg-green-100 dark:bg-green-900/50' : 'bg-red-100 dark:bg-red-900/50'}`}>
                <img src={activity.imageUrl} alt="" className="w-6 h-6 object-contain" />
            </div>
            <div className="flex-grow min-w-0">
                <p className="text-sm font-medium text-gray-800 dark:text-gray-100 truncate">{activity.productName}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{activity.description}</p>
            </div>
            <div className={`text-sm font-semibold ${isEntry ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                {activity.quantityChange > 0 ? '+' : ''}{activity.quantityChange}
            </div>
        </button>
    );
}

export const DashboardView: React.FC<{ onViewDetails: (upc: string) => void }> = ({ onViewDetails }) => {
    const { workspaceSummary, recentActivity, getDashboardActions, dashboardActions, isLoading, notifications } = useWorkspace();
    const { setMainView, setView } = useUI();
    const { openModal } = useModal();
    const { t } = useLanguage();

    useEffect(() => {
        getDashboardActions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [workspaceSummary, recentActivity]);
    
    const lowStockCount = notifications.filter(n => n.type === 'lowStock').length;

    const stats = {
        totalQuantity: workspaceSummary?.totalItemCount ?? 0,
        productVariety: workspaceSummary?.productVarietyCount ?? 0,
        totalValue: (workspaceSummary?.totalInventoryValue ?? 0).toLocaleString('en-US', { style: 'currency', currency: 'USD' }),
        lowStock: lowStockCount,
    };
    
    const handleAction = (action: DashboardAction['action']) => {
        if (action.type === 'view') {
            setMainView(action.target as any, action.payload);
        } else if (action.type === 'modal') {
            openModal(action.target as any, action.payload);
        }
    };
    
    const handleStatCardClick = (target: 'list' | 'list_low_stock') => {
        if (target === 'list_low_stock' && stats.lowStock > 0) {
            setMainView('list', { filter: 'low_stock' });
        } else if (target === 'list') {
            setMainView('list');
        }
    }
    
    return (
        <div className="w-full h-full p-4 sm:p-6 lg:p-8 bg-gray-50 dark:bg-gray-900 overflow-y-auto">
            <header className="mb-8">
                <h2 className="text-3xl font-bold text-gray-900 dark:text-white">{t('dashboard.title')}</h2>
                <p className="text-gray-500 dark:text-gray-400 mt-1">Here’s a summary of your workspace.</p>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Main Content: Action Center & Recent Activity */}
                <div className="lg:col-span-2 space-y-8">
                    <div>
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2 mb-4">
                            <SparklesIcon className="w-6 h-6 text-purple-500" />
                            For You
                        </h3>
                        {isLoading && dashboardActions.length === 0 ? (
                            <div className="flex justify-center items-center py-16 bg-white dark:bg-gray-800 rounded-xl shadow-md">
                               <Spinner />
                            </div>
                        ) : dashboardActions.length > 0 ? (
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {dashboardActions.map(action => (
                                    <ActionCard key={action.id} action={action} onAction={handleAction} />
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-16 bg-white dark:bg-gray-800 rounded-xl shadow-md">
                                <ClipboardDocumentListIcon className="mx-auto h-12 w-12 text-green-500" />
                                <p className="mt-2 font-semibold text-gray-700 dark:text-gray-200">All caught up!</p>
                                <p className="text-sm text-gray-500 dark:text-gray-400">No immediate actions suggested.</p>
                            </div>
                        )}
                    </div>
                     <div>
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2 mb-4">
                            <ArrowsRightLeftIcon className="w-6 h-6 text-gray-500"/>
                            Recent Activity
                        </h3>
                         {recentActivity.length > 0 ? (
                            <div className="bg-white dark:bg-gray-800 p-2 rounded-xl shadow-md space-y-1">
                                {recentActivity.map(activity => (
                                    <RecentActivityItem key={activity.id} activity={activity} onViewDetails={onViewDetails} />
                                ))}
                                <button onClick={() => setMainView('entryExit')} className="w-full text-center p-2 text-sm font-semibold text-primary-600 hover:underline">View Full Log</button>
                            </div>
                         ) : (
                            <div className="text-center py-10 bg-white dark:bg-gray-800 rounded-xl shadow-md">
                                <p className="text-sm text-gray-500 dark:text-gray-400">No recent activity.</p>
                            </div>
                         )}
                    </div>
                </div>

                {/* Right Sidebar: Stats and Quick Access */}
                <aside className="space-y-8">
                    <div className="space-y-4">
                         <h3 className="text-xl font-bold text-gray-900 dark:text-white">Overview</h3>
                         <StatCard title={t('dashboard.totalQuantity')} value={stats.totalQuantity.toLocaleString()} Icon={ArchiveBoxIcon} onClick={() => handleStatCardClick('list')} />
                         <StatCard title={t('dashboard.productVariety')} value={stats.productVariety.toLocaleString()} Icon={ArchiveBoxIcon} onClick={() => handleStatCardClick('list')} />
                         <StatCard title={t('dashboard.totalValue')} value={stats.totalValue} Icon={MapIcon} />
                         <StatCard title={t('dashboard.lowOnStock')} value={stats.lowStock.toLocaleString()} Icon={ExclamationTriangleIcon} onClick={() => handleStatCardClick('list_low_stock')} />
                    </div>
                     <div className="space-y-4">
                         <h3 className="text-xl font-bold text-gray-900 dark:text-white">Quick Access</h3>
                         <button onClick={() => setView('scanToAdd')} className="w-full flex items-center gap-4 p-4 bg-white dark:bg-gray-800 rounded-xl shadow-md hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                            <ArrowDownTrayIcon className="w-6 h-6 text-primary-600"/>
                            <span className="font-semibold">{t('header.scanIn')}</span>
                         </button>
                         <button onClick={() => setView('multiScan')} className="w-full flex items-center gap-4 p-4 bg-white dark:bg-gray-800 rounded-xl shadow-md hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                            <ArrowUpTrayIcon className="w-6 h-6 text-primary-600"/>
                            <span className="font-semibold">{t('header.scanOut')}</span>
                         </button>
                         <button onClick={() => setMainView('list')} className="w-full flex items-center gap-4 p-4 bg-white dark:bg-gray-800 rounded-xl shadow-md hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                            <PencilIcon className="w-6 h-6 text-primary-600"/>
                            <span className="font-semibold">{t('header.addProduct')}</span>
                         </button>
                    </div>
                </aside>
            </div>
        </div>
    );
};