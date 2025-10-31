
import React from 'react';
import { type OnlineUser, type StaxioUser } from '../types';
import { ChatBubbleOvalLeftEllipsisIcon } from './Icons';

interface OnlineUsersDropdownProps {
  onlineUsers: OnlineUser[];
  currentUser: StaxioUser | null;
  onStartDirectMessage: (otherUser: OnlineUser) => void;
}

export const OnlineUsersDropdown: React.FC<OnlineUsersDropdownProps> = ({ onlineUsers, currentUser, onStartDirectMessage }) => {
  return (
    <div
      className="absolute top-full right-0 mt-2 w-72 bg-white dark:bg-gray-800 rounded-xl shadow-2xl ring-1 ring-black ring-opacity-5 z-40 overflow-hidden"
      aria-labelledby="users-menu-button"
      role="menu"
    >
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <h3 className="font-semibold text-gray-900 dark:text-white">Users ({onlineUsers.length})</h3>
      </div>
      <div className="py-2 max-h-80 overflow-y-auto">
        {onlineUsers.length > 0 ? (
          onlineUsers.map(user => {
            const isCurrentUser = user.uid === currentUser?.uid;
            const isOnline = user.status === 'online';
            return (
                <div key={user.uid} className={`flex items-center gap-3 px-4 py-2 transition-opacity hover:bg-gray-50 dark:hover:bg-gray-700/50 ${!isOnline ? 'opacity-60' : 'opacity-100'}`}>
                  <div className="relative flex-shrink-0">
                    <img className="h-9 w-9 rounded-full" src={user.picture} alt="" referrerPolicy="no-referrer" />
                    <span className={`absolute bottom-0 right-0 block h-2.5 w-2.5 rounded-full ring-2 ring-white dark:ring-gray-800 ${isOnline ? 'bg-green-500' : 'bg-gray-400'}`}></span>
                  </div>
                  <div className="flex-grow min-w-0">
                    <p className="text-sm font-medium text-gray-800 dark:text-gray-100 truncate">
                      {user.name}
                      {isCurrentUser && <span className="text-xs text-gray-500 dark:text-gray-400"> (You)</span>}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{user.email}</p>
                  </div>
                  {!isCurrentUser && (
                      <button 
                        onClick={() => onStartDirectMessage(user)}
                        className="p-1.5 rounded-full text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600 hover:text-primary-600 dark:hover:text-primary-400"
                        title={`Chat with ${user.name}`}
                      >
                         <ChatBubbleOvalLeftEllipsisIcon className="h-5 w-5" />
                      </button>
                  )}
                </div>
            )
          })
        ) : (
          <p className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400 text-center">No users found.</p>
        )}
      </div>
    </div>
  );
};
