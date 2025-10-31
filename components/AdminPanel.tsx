

import React, { useState, useEffect, useCallback } from 'react';
import { useToast } from '../contexts/ToastContext';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { type UserProfile, type ChatRoom, type AppConfig } from '../types';
import { Spinner } from './Spinner';
import { PlusIcon, TrashIcon, CodeBracketSquareIcon, UsersIcon, ShieldCheckIcon, ChatBubbleLeftRightIcon, PlayCircleIcon } from './Icons';
import { EditUserRolesModal } from './EditUserRolesModal';
import { CreateEditChatRoomModal } from './CreateEditChatRoomModal';
import { ErrorLogView } from './ErrorLogView';
import { SessionReplayerView } from './SessionReplayerView';
import * as userService from '../services/userService';
import * as chatService from '../services/chatService';
import * as workspaceService from '../services/workspaceService';

type AdminView = 'users' | 'chats' | 'roles' | 'errors' | 'replayer';

const NavItem: React.FC<{
    id: AdminView;
    label: string;
    icon: React.ElementType;
    activeView: AdminView;
    setView: (view: AdminView) => void;
}> = ({ id, label, icon: Icon, activeView, setView }) => {
    const isActive = activeView === id;
    return (
        <button
            onClick={() => setView(id)}
            className={`w-full flex items-center px-3 py-2.5 text-sm font-medium rounded-lg transition-colors duration-200 relative ${isActive
                ? 'bg-primary-100 dark:bg-primary-900/50 text-primary-700 font-semibold dark:text-primary-200'
                : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700'
                }`}
        >
            {isActive && <div className="absolute left-0 top-1/2 -translate-y-1/2 h-6 w-1 bg-primary-600 rounded-r-full"></div>}
            <Icon className="w-5 h-5 mr-3 ml-2 flex-shrink-0" />
            <span className="truncate">{label}</span>
        </button>
    );
};


const AdminPanel: React.FC = () => {
    const { user } = useAuth();
    const { t } = useLanguage();
    const [view, setView] = useState<AdminView>('users');
    const [users, setUsers] = useState<UserProfile[]>([]);
    const [chatRooms, setChatRooms] = useState<ChatRoom[]>([]);
    const [appConfig, setAppConfig] = useState<AppConfig>({ roles: [] });
    const [isLoading, setIsLoading] = useState(true);
    const [isUserModalOpen, setUserModalOpen] = useState(false);
    const [isChatModalOpen, setChatModalOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
    const [selectedChatRoom, setSelectedChatRoom] = useState<ChatRoom | null>(null);
    const [newRoleName, setNewRoleName] = useState('');
    const { addToast } = useToast();

    const fetchData = useCallback(async () => {
        setIsLoading(true);
        try {
            const [fetchedUsers, fetchedConfig] = await Promise.all([
                userService.getAllUserProfiles(),
                workspaceService.getAppConfig()
            ]);
            setUsers(fetchedUsers);
            setAppConfig(fetchedConfig);
        } catch (e) {
            addToast(e instanceof Error ? e.message : 'Failed to fetch admin data.', 'error');
        } finally {
            setIsLoading(false);
        }
    }, [addToast]);

    useEffect(() => {
        if (user) {
            fetchData();
            const unsubscribeRooms = chatService.onUserChatRoomsUpdate(user, setChatRooms);
            return () => {
                unsubscribeRooms();
            };
        }
    }, [fetchData, user]);

    const handleOpenUserModal = (user: UserProfile) => {
        setSelectedUser(user);
        setUserModalOpen(true);
    };

    const handleOpenChatModal = (room: ChatRoom | null) => {
        setSelectedChatRoom(room);
        setChatModalOpen(true);
    };

    const handleSaveUserRoles = async (uid: string, roles: string[]) => {
        try {
            await userService.updateUserRoles(uid, roles);
            addToast('User roles updated successfully.', 'success');
            setUsers(prevUsers => prevUsers.map(u => u.uid === uid ? { ...u, roles } : u));
            setUserModalOpen(false);
        } catch (e) {
            addToast(e instanceof Error ? e.message : 'Failed to update roles.', 'error');
        }
    };

    const handleSaveChatRoom = async (roomData: Omit<ChatRoom, 'id' | 'createdAt'>, existingRoomId?: string) => {
        try {
            if (existingRoomId) {
                const { createdBy, participantDetails, participantUids, type, ...updateData } = roomData;
                await chatService.updateChatRoom(existingRoomId, updateData);
                addToast('Chat room updated.', 'success');
            } else {
                await chatService.createChatRoom(roomData);
                addToast('Chat room created.', 'success');
            }
            setChatModalOpen(false);
        } catch (e) {
            addToast(e instanceof Error ? e.message : 'Failed to save chat room.', 'error');
        }
    };

    const handleDeleteChatRoom = async (roomId: string, roomName: string) => {
        if (window.confirm(t('admin.deleteChatRoomConfirm', { roomName: roomName }))) {
            try {
                await chatService.deleteChatRoom(roomId);
                addToast(`Chat room "${roomName}" deleted.`, 'info');
            } catch (e) {
                addToast(e instanceof Error ? e.message : 'Failed to delete chat room.', 'error');
            }
        }
    };

    const handleAddNewRole = async () => {
        const roleToAdd = newRoleName.trim().toLowerCase();
        if (!roleToAdd) return;
        if (appConfig.roles.includes(roleToAdd)) {
            addToast(t('admin.roleExists', { roleName: roleToAdd }), 'info');
            return;
        }
        const newRoles = [...appConfig.roles, roleToAdd];
        try {
            await workspaceService.saveRoles(newRoles);
            setAppConfig(prev => ({ ...prev, roles: newRoles }));
            setNewRoleName('');
            addToast(t('admin.roleCreated', { roleName: roleToAdd }), 'success');
        } catch (e) {
            addToast(e instanceof Error ? e.message : 'Failed to create role.', 'error');
        }
    };

    const handleDeleteRole = async (roleToDelete: string) => {
        if (roleToDelete === 'admin') {
            addToast(t('admin.deleteRoleWarning'), 'error');
            return;
        }

        const usersWithRole = users.filter(u => u.roles.includes(roleToDelete));
        const chatsWithRole = chatRooms.filter(c => c.allowedRoles.includes(roleToDelete));

        let confirmationMessage = t('admin.deleteRoleConfirm', { roleName: roleToDelete });
        if (usersWithRole.length > 0 || chatsWithRole.length > 0) {
            confirmationMessage += `\n\n${t('admin.deleteRoleWarningDetails', { userCount: usersWithRole.length, chatCount: chatsWithRole.length })}`;
        }

        if (window.confirm(confirmationMessage)) {
            const newRoles = appConfig.roles.filter(r => r !== roleToDelete);
            try {
                await workspaceService.saveRoles(newRoles);
                setAppConfig(prev => ({ ...prev, roles: newRoles }));
                fetchData();
                addToast(t('admin.roleDeleted', { roleName: roleToDelete }), 'info');
            } catch (e) {
                addToast(e instanceof Error ? e.message : 'Failed to delete role.', 'error');
            }
        }
    };
    
    const renderUserManagement = () => (
        <>
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
                 <h3 className="text-xl font-bold">{t('admin.userManagement')}</h3>
                 <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Manage user roles and permissions.</p>
            </div>
            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700/50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">{t('admin.user')}</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">{t('admin.roles')}</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">{t('admin.actions')}</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                        {users.map(userProfile => (
                            <tr key={userProfile.uid}>
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <div className="flex items-center">
                                        <img className="h-10 w-10 rounded-full" src={userProfile.picture} alt="" referrerPolicy="no-referrer" />
                                        <div className="ml-4">
                                            <div className="text-sm font-medium text-gray-900 dark:text-white">{userProfile.firstName} {userProfile.lastName}</div>
                                            <div className="text-sm text-gray-500 dark:text-gray-400">{userProfile.email}</div>
                                        </div>
                                    </div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                                <div className="flex flex-wrap gap-1">
                                        {userProfile.roles.length > 0 ? userProfile.roles.map(role => (
                                            <span key={role} className="px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">{role}</span>
                                        )) : <span className="text-xs italic">{t('admin.noRolesAssigned')}</span>}
                                </div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                    <button onClick={() => handleOpenUserModal(userProfile)} className="text-primary-600 hover:text-primary-900 dark:text-primary-400 dark:hover:text-primary-200">{t('admin.editRoles')}</button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </>
    );
    
    const renderChatManagement = () => {
        const groupChatRooms = chatRooms.filter(room => room.type === 'group');

        return (
        <>
            <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
                 <div>
                    <h3 className="text-xl font-bold">{t('admin.chatManagement')}</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Create, edit, and manage group chat channels.</p>
                </div>
                <button onClick={() => handleOpenChatModal(null)} className="flex items-center px-4 py-2 bg-primary-600 text-white font-semibold rounded-lg shadow-md hover:bg-primary-700">
                    <PlusIcon className="w-5 h-5 mr-2" />
                    {t('admin.createChatRoom')}
                </button>
            </div>
            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700/50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">{t('admin.roomName')}</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">{t('admin.allowedRoles')}</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">{t('admin.actions')}</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                        {groupChatRooms.map(room => (
                            <tr key={room.id}>
                                <td className="px-6 py-4">
                                    <div className="text-sm font-medium text-gray-900 dark:text-white">{room.name}</div>
                                    <div className="text-sm text-gray-500 dark:text-gray-400 truncate max-w-xs">{room.description}</div>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex flex-wrap gap-1">
                                        {room.allowedRoles.length > 0 ? room.allowedRoles.map(role => (
                                            <span key={role} className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">{role}</span>
                                        )) : <span className="text-xs italic text-gray-500 dark:text-gray-400">{t('admin.publicInfo')}</span>}
                                    </div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                    <button onClick={() => handleOpenChatModal(room)} className="text-primary-600 hover:text-primary-900 dark:text-primary-400 dark:hover:text-primary-200">{t('common.edit')}</button>
                                    <button onClick={() => handleDeleteChatRoom(room.id, room.name)} className="ml-4 text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-200">{t('common.delete')}</button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </>
    )};
    
    const renderRoleManagement = () => (
        <>
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
                <h3 className="text-xl font-bold">{t('admin.roleManagement')}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Define roles that can be assigned to users and chat rooms.</p>
            </div>
            <div className="p-6">
                <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                    <h4 className="text-lg font-semibold mb-2">{t('admin.createNewRole')}</h4>
                    <div className="flex gap-2">
                        <input 
                            type="text"
                            value={newRoleName}
                            onChange={e => setNewRoleName(e.target.value)}
                            placeholder={t('admin.newRolePlaceholder')}
                            className="flex-grow px-3 py-2 bg-white dark:bg-gray-800 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                        />
                        <button onClick={handleAddNewRole} className="flex items-center px-4 py-2 bg-primary-600 text-white font-semibold rounded-lg shadow-md hover:bg-primary-700">
                            <PlusIcon className="w-5 h-5 mr-2" />
                            {t('admin.createRole')}
                        </button>
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                        <thead className="bg-gray-50 dark:bg-gray-700/50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">{t('admin.roomName')}</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">{t('admin.actions')}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                            {appConfig.roles.map(role => (
                                <tr key={role}>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-800 dark:text-gray-200">{role}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                        <button 
                                            onClick={() => handleDeleteRole(role)} 
                                            disabled={role === 'admin'}
                                            className="text-red-600 hover:text-red-900 disabled:text-gray-400 disabled:cursor-not-allowed"
                                        >
                                            <TrashIcon className="w-5 h-5"/>
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </>
    );
    
    const renderContent = () => {
        switch (view) {
            case 'users': return renderUserManagement();
            case 'chats': return renderChatManagement();
            case 'roles': return renderRoleManagement();
            case 'errors': return <div className="p-6"><ErrorLogView /></div>;
            case 'replayer': return <SessionReplayerView />;
            default: return renderUserManagement();
        }
    }
    
    const navItems = [
      { id: 'users', label: t('admin.userManagement'), icon: UsersIcon },
      { id: 'chats', label: t('admin.chatManagement'), icon: ChatBubbleLeftRightIcon },
      { id: 'roles', label: t('admin.roleManagement'), icon: ShieldCheckIcon },
      { id: 'errors', label: t('admin.errorLog'), icon: CodeBracketSquareIcon },
      { id: 'replayer', label: t('admin.sessionReplayer'), icon: PlayCircleIcon },
    ] as const;

    if (isLoading) {
        return <div className="flex justify-center items-center h-full"><Spinner /></div>;
    }

    return (
        <div className="w-full h-full p-4 sm:p-6 lg:p-8 flex flex-col bg-gray-50 dark:bg-gray-900">
            <header className="flex-shrink-0 mb-8">
                <h2 className="text-3xl font-bold text-gray-900 dark:text-white">{t('admin.title')}</h2>
                <p className="text-gray-500 dark:text-gray-400 mt-1">{t('admin.description')}</p>
            </header>
            
            <div className="flex-grow flex gap-8 overflow-hidden">
                <aside className="w-1/4 min-w-[200px] flex-shrink-0">
                  <nav className="space-y-1">
                    {navItems.map(item => (
                      <NavItem
                        key={item.id}
                        id={item.id}
                        label={item.label}
                        icon={item.icon}
                        activeView={view}
                        setView={setView}
                      />
                    ))}
                  </nav>
                </aside>
                <main className="flex-1 bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-y-auto">
                    {renderContent()}
                </main>
            </div>
            
            <EditUserRolesModal 
                isOpen={isUserModalOpen} 
                onClose={() => setUserModalOpen(false)} 
                user={selectedUser} 
                onSave={handleSaveUserRoles} 
                allRoles={appConfig.roles}
            />
            <CreateEditChatRoomModal
                isOpen={isChatModalOpen}
                onClose={() => setChatModalOpen(false)}
                onSave={handleSaveChatRoom}
                existingRoom={selectedChatRoom}
                allRoles={appConfig.roles}
            />
        </div>
    );
};

export default AdminPanel;
