import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useWorkspace } from '../contexts/WorkspaceContext';
import { useUI } from '../contexts/UIContext';
import { useTheme } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';
import * as chatService from '../services/chatService';
import { type StaxioUser, type ChatRoom, type ChatMessage, type ActionRequest } from '../types';
import { Spinner } from './Spinner';
import { SearchIcon, PaperAirplaneIcon, CheckIcon, UsersIcon, ChevronLeftIcon, PlusCircleIcon, BoltIcon, PaperClipIcon, ExclamationTriangleIcon } from './Icons';
import { ActionRequestModal } from './ActionRequestModal';
import { ActionRequestCard } from './ActionRequestCard';
import { FileMessageCard } from './FileMessageCard';

const LIGHT_BG_PATTERN = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAJYAAACWCAYAAAA8AXHiAAAABGdBTUEAALGPC/xhBQAAAAFzUkdCAK7OHkUAAAAgY0hSTQAAeiYAAICEAAD6AAAAgOgAAHUwAADqYAAAOpgAABdwnLpRPAAAAAZiS0dEAAAAAAAA+UO7fwAAAAlwSFlzAAAASAAAAEgARslrPgAAAVhJREFUeNrt3EFOwzAQRdEOS+AGHEdDkQNwXBJ3sAQ3oJgA3UCxAIlE0ghpE1i+sBv5R3p+8o/L4eA4DMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDFMnuA9uA+dpP0K2C7hK/g+47SgC+y/wCvi/4D7gM/Tf9tJ+orS/wX203yJdQ1z3/e0/I/sa+LzvH/v+XyH2GfCA79/6f7+f5dD/v+f7b/2L6L/eT/u3qA+we4A96PsW+1ZwnzP2CdS0b0P2Gvifc5+w5xL3mfsW+0b4nPOosb/R/oO+Tz3GE/L9H8v/f6MfYf/kM/L9P8P/M+z/fP/kP/K/3r+Zf4f9l/i/5P+f/0/+79+/+R/z/yH/tf9f/P8A/DMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMw/jZ/AYOFzMh9G5wTAAAAJXRFWHRkYXRlOmNyZWF0ZQAyMDI0LTAxLTE2VDEwOjExOjA4KzAwOjAwv4+74wAAACV0RVh0ZGF0ZTptb2RpZnkAMjAyNC0wMS0xNlQxMDoxMTowOCswMDowMNzJ3kMAAAAASUVORK5CYII=";
const DARK_BG_PATTERN = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAYAAAAECAYAAACtBE5DAAAACXBIWXMAAAsTAAALEwEAmpwYAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAuSURBVHgBY3jK/v+vBCz+v7L4/wvh4P+L8PA/xIYg/G9m/M+M/w8A/VAVf/z/DQAAV3Qb4e2DmncAAAAASUVORK5CYII=";


const WelcomePanel: React.FC = React.memo(() => (
    <div className="h-full w-full flex-col items-center justify-center text-center p-8 bg-gray-200 dark:bg-gray-800 hidden md:flex border-b-[6px] border-primary-500">
        <div className="absolute inset-0 w-full h-full bg-repeat opacity-5 dark:opacity-[0.03]" style={{ backgroundImage: `url(${DARK_BG_PATTERN})` }}></div>
        <div className="relative flex flex-col items-center justify-center">
            <UsersIcon className="w-24 h-24 text-gray-500" />
            <h2 className="mt-6 text-3xl text-gray-600 dark:text-gray-300">Staxio Messaging</h2>
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">Send and receive messages with your team directly within the app.</p>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-500">Select a chat from the left panel to get started.</p>
        </div>
    </div>
));

const ChatListItem: React.FC<{ room: ChatRoom; isActive: boolean; isUnread: boolean; onSelect: () => void; currentUser: StaxioUser; }> = React.memo(({ room, isActive, onSelect, isUnread, currentUser }) => {
    const { displayName, displayPicture } = useMemo(() => {
        if (room.type === 'dm') {
            const otherUserId = room.participantUids.find(uid => uid !== currentUser.uid);
            const otherUser = otherUserId ? room.participantDetails[otherUserId] : { name: 'Unknown User', picture: '' };
            return { displayName: otherUser.name, displayPicture: otherUser.picture };
        }
        return { displayName: room.name, displayPicture: `https://ui-avatars.com/api/?name=${encodeURIComponent(room.name)}&background=2563eb&color=fff` };
    }, [room, currentUser]);

    const lastMessageDate = useMemo(() => {
        if (!room.lastMessageTimestamp) return '';
        const date = new Date(room.lastMessageTimestamp);
        const today = new Date();
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);

        if (date.toDateString() === today.toDateString()) return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
        if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
        return date.toLocaleDateString();
    }, [room.lastMessageTimestamp]);

    return (
        <button onClick={onSelect} className={`w-full flex items-start p-3 text-left transition-colors duration-150 ${isActive ? 'bg-primary-100 dark:bg-gray-700' : 'hover:bg-gray-100 dark:hover:bg-gray-700/50'}`}>
            <img src={displayPicture} alt={displayName} className="w-12 h-12 rounded-full mr-4 flex-shrink-0" referrerPolicy="no-referrer" />
            <div className="flex-grow border-t border-gray-200 dark:border-gray-600/50 pt-3 min-w-0">
                <div className="flex justify-between items-center">
                    <p className={`text-base truncate ${isActive ? 'text-primary-800 dark:text-gray-100 font-semibold' : 'text-gray-900 dark:text-gray-100'}`}>{displayName}</p>
                    {lastMessageDate && <p className={`text-xs flex-shrink-0 ml-2 ${isUnread ? 'text-green-500 dark:text-green-400 font-bold' : 'text-gray-500 dark:text-gray-400'}`}>{lastMessageDate}</p>}
                </div>
                <div className="flex justify-between items-center mt-1">
                    <p className="text-sm text-gray-500 dark:text-gray-400 truncate pr-2">{room.lastMessageText || 'No messages yet'}</p>
                    {isUnread && <span className="w-2.5 h-2.5 bg-green-500 rounded-full flex-shrink-0"></span>}
                </div>
            </div>
        </button>
    );
});

const MessageBubble: React.FC<{ message: ChatMessage; isOwn: boolean; }> = React.memo(({ message, isOwn }) => (
    <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
        <div className={`p-2 px-3 rounded-lg max-w-lg text-sm shadow ${isOwn ? 'bg-primary-600 text-white' : 'bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-200'}`}>
            <p className="break-words" dangerouslySetInnerHTML={{ __html: message.text.replace(/\n/g, '<br />') }} />
            <div className={`text-right text-xs mt-1 ${isOwn ? 'text-primary-100 dark:text-gray-400' : 'text-gray-500 dark:text-gray-400'} flex items-center justify-end gap-1`}>
                <span>{new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })}</span>
                {isOwn && message.status === 'sending' && <Spinner className="w-4 h-4 text-white" />}
                {isOwn && message.status === 'failed' && <ExclamationTriangleIcon className="w-4 h-4 text-red-300" />}
                {isOwn && !message.status && <CheckIcon className="w-4 h-4" />}
            </div>
        </div>
    </div>
));


export const MessagesView: React.FC = () => {
    const { user } = useAuth();
    const { userChatRooms, unreadChatRooms, markRoomAsRead, uploadAndSendFile, addFileResponseToActionRequest } = useWorkspace();
    const { activeChatRoom: initialActiveRoom, setMainView, setUIState } = useUI();
    const { theme } = useTheme();
    const { addToast } = useToast();
    
    const [selectedRoom, setSelectedRoom] = useState<ChatRoom | null>(null);
    const [mobileView, setMobileView] = useState<'list' | 'chat'>('list');
    const [searchQuery, setSearchQuery] = useState('');
    
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [isLoadingMessages, setIsLoadingMessages] = useState(false);
    const [newMessage, setNewMessage] = useState('');
    const [isRequestModalOpen, setRequestModalOpen] = useState(false);
    
    const [isActionsPopoverOpen, setActionsPopoverOpen] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const actionsButtonRef = useRef<HTMLButtonElement>(null);
    const actionsPopoverRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const lastMarkedRoomIdRef = useRef<string | null>(null);
    const roomIds = useMemo(() => userChatRooms.map(r => r.id).join(','), [userChatRooms]);

    // This robust effect handles room selection logic to prevent re-render loops.
    useEffect(() => {
        const isCurrentRoomValid = selectedRoom && userChatRooms.some(r => r.id === selectedRoom.id);

        if (initialActiveRoom && userChatRooms.some(r => r.id === initialActiveRoom.id)) {
            // If a specific room is requested (e.g., from a notification), select it.
            setSelectedRoom(initialActiveRoom);
            if (window.innerWidth < 768) setMobileView('chat');
            setUIState({ activeChatRoom: null }); // Consume the initial request
        } else if (!isCurrentRoomValid && userChatRooms.length > 0) {
            // Auto-select a room if the current one is invalid or null
            const firstUnread = userChatRooms.find(r => unreadChatRooms.has(r.id));
            setSelectedRoom(firstUnread || userChatRooms[0]);
        }
    }, [initialActiveRoom, roomIds, setUIState, unreadChatRooms, userChatRooms, selectedRoom]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (actionsPopoverRef.current && !actionsPopoverRef.current.contains(event.target as Node) && !actionsButtonRef.current?.contains(event.target as Node)) {
                setActionsPopoverOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        if (!selectedRoom) {
            setMessages([]);
            return;
        }
        setIsLoadingMessages(true);
        const unsubscribe = chatService.onMessagesUpdate(selectedRoom.id, (realMessages) => {
            setMessages(prevMessages => {
                const optimisticMessages = prevMessages.filter(m => m.status);
                const newMessages = [...realMessages];
                optimisticMessages.forEach(optMsg => {
                    if (!newMessages.find(realMsg => realMsg.text === optMsg.text && realMsg.userId === optMsg.userId)) {
                        newMessages.push(optMsg);
                    }
                });
                return newMessages;
            });
            setIsLoadingMessages(false);
        }, (err) => {
            console.error(err);
            setIsLoadingMessages(false);
        });
        
        if (selectedRoom.id !== lastMarkedRoomIdRef.current) {
            markRoomAsRead(selectedRoom.id);
            lastMarkedRoomIdRef.current = selectedRoom.id;
        }
        
        return () => unsubscribe();
    }, [selectedRoom, markRoomAsRead]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSelectRoom = (room: ChatRoom) => {
        setSelectedRoom(room);
        setMobileView('chat');
    };
    
    const handleBackToList = () => setMobileView('list');
    const handleBackToDashboard = () => setMainView('dashboard');
    
    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newMessage.trim() || !user || !selectedRoom) return;
        
        const tempId = `temp_${Date.now()}`;
        const optimisticMessage: ChatMessage = { 
            id: tempId,
            text: newMessage.trim(), 
            userId: user.uid, 
            userName: user.name, 
            userPicture: user.picture || '',
            timestamp: new Date().toISOString(),
            type: 'text',
            status: 'sending' 
        };
        
        setNewMessage('');
        setMessages(prev => [...prev, optimisticMessage]);

        const messageData: Omit<ChatMessage, 'id' | 'timestamp' | 'status'> = { 
            text: optimisticMessage.text,
            userId: user.uid,
            userName: user.name,
            userPicture: user.picture || '',
            type: 'text'
        };

        try {
            await chatService.sendMessage(selectedRoom.id, messageData);
        } catch (error) {
            console.error("Failed to send message:", error);
            setMessages(prev => prev.map(m => m.id === tempId ? { ...m, status: 'failed' } : m));
            addToast("Failed to send message.", "error");
        }
    };
    
    const handleSendRequest = async (requestData: Omit<ActionRequest, 'status'>) => {
        if (!user || !selectedRoom) return;
        const messageData: Omit<ChatMessage, 'id' | 'timestamp'> = {
            text: requestData.title,
            userId: user.uid,
            userName: user.name,
            userPicture: user.picture || '',
            type: 'action_request',
            requestDetails: {
                ...requestData,
                status: 'pending'
            }
        };
        try {
            await chatService.sendMessage(selectedRoom.id, messageData);
            setRequestModalOpen(false);
        } catch (error) {
            console.error("Failed to send action request:", error);
        }
    };
    
    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !selectedRoom) return;

        setIsUploading(true);
        addToast(`Uploading ${file.name}...`, 'info');
        try {
            await uploadAndSendFile(file, selectedRoom.id);
        } catch (err) {
            addToast(`Failed to upload ${file.name}.`, 'error');
        } finally {
            setIsUploading(false);
            if(e.target) e.target.value = ''; // Reset file input
        }
    }

    const filteredRooms = useMemo(() => {
        if (!user) return [];
        const lowerQuery = searchQuery.toLowerCase();
        return userChatRooms.filter(room => {
            if (room.type === 'dm') {
                const otherUserId = room.participantUids.find(uid => uid !== user.uid);
                const otherUser = otherUserId ? room.participantDetails[otherUserId] : null;
                return otherUser?.name.toLowerCase().includes(lowerQuery) ?? false;
            }
            return room.name.toLowerCase().includes(lowerQuery);
        });
    }, [userChatRooms, searchQuery, user]);

    if (!user) return <div className="flex h-full w-full items-center justify-center"><Spinner /></div>;

    return (
        <div className="flex h-full w-full bg-white dark:bg-gray-800 text-gray-900 dark:text-white overflow-hidden">
             <ActionRequestModal 
                isOpen={isRequestModalOpen}
                onClose={() => setRequestModalOpen(false)}
                onSend={handleSendRequest}
            />
            {/* Sidebar (List of chats) */}
            <div className={`w-full md:w-1/3 lg:w-1/4 md:flex flex-col border-r border-gray-200 dark:border-gray-700 ${mobileView === 'list' ? 'flex' : 'hidden'}`}>
                <header className="flex-shrink-0 p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
                     <button onClick={handleBackToDashboard} className="p-2 -ml-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
                        <ChevronLeftIcon className="w-6 h-6"/>
                    </button>
                    <h2 className="text-xl font-bold">Messages</h2>
                    <div className="w-8 h-8"></div>
                </header>
                <div className="p-2 flex-shrink-0">
                    <div className="relative">
                        <input
                            type="text"
                            placeholder="Search..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 bg-gray-100 dark:bg-gray-900 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                        />
                        <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    </div>
                </div>
                <div className="flex-grow overflow-y-auto">
                    {filteredRooms.length > 0 ? filteredRooms.map(room => (
                        <ChatListItem
                            key={room.id}
                            room={room}
                            isActive={selectedRoom?.id === room.id}
                            isUnread={unreadChatRooms.has(room.id)}
                            onSelect={() => handleSelectRoom(room)}
                            currentUser={user}
                        />
                    )) : <p className="text-center text-sm text-gray-500 p-4">No chats found.</p>}
                </div>
            </div>

            {/* Main chat window */}
             <div className={`w-full md:w-2/3 lg:w-3/4 flex-col ${mobileView === 'chat' ? 'flex' : 'hidden md:flex'}`}>
                {selectedRoom ? (
                    <>
                        <header className="flex-shrink-0 p-3 border-b border-gray-200 dark:border-gray-700 flex items-center gap-3">
                             <button onClick={handleBackToList} className="md:hidden p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
                                <ChevronLeftIcon className="w-6 h-6"/>
                            </button>
                            <img src={selectedRoom.type === 'dm' ? selectedRoom.participantDetails[selectedRoom.participantUids.find(uid => uid !== user.uid)!].picture : `https://ui-avatars.com/api/?name=${encodeURIComponent(selectedRoom.name)}&background=2563eb&color=fff`} alt="" className="w-10 h-10 rounded-full"/>
                            <div>
                                <h3 className="font-semibold text-gray-900 dark:text-white truncate">{selectedRoom.type === 'dm' ? selectedRoom.participantDetails[selectedRoom.participantUids.find(uid => uid !== user.uid)!].name : selectedRoom.name}</h3>
                                <p className="text-xs text-gray-500 dark:text-gray-400">{selectedRoom.description}</p>
                            </div>
                        </header>
                        <main className="flex-grow p-4 space-y-4 overflow-y-auto bg-gray-50 dark:bg-gray-900" style={{ backgroundImage: `url(${theme === 'light' ? LIGHT_BG_PATTERN : ''})` }}>
                           {isLoadingMessages ? <div className="h-full flex items-center justify-center"><Spinner/></div> : (
                                messages.map((msg) => {
                                    const isOwn = msg.userId === user.uid;
                                    if (msg.type === 'action_request') {
                                        return <ActionRequestCard key={msg.id} message={msg} currentUserId={user.uid} selectedRoomId={selectedRoom.id} addFileResponseToActionRequest={addFileResponseToActionRequest} />;
                                    }
                                    if (msg.type === 'file') {
                                        return <FileMessageCard key={msg.id} message={msg} isOwn={isOwn} />;
                                    }
                                    return <MessageBubble key={msg.id} message={msg} isOwn={isOwn} />;
                                })
                           )}
                           <div ref={messagesEndRef}></div>
                        </main>
                        <footer className="flex-shrink-0 p-3 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
                            <form onSubmit={handleSendMessage} className="flex items-end gap-2">
                                <div className="relative">
                                     <button
                                        ref={actionsButtonRef}
                                        type="button"
                                        onClick={() => setActionsPopoverOpen(prev => !prev)}
                                        className="p-2 rounded-full text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                                        aria-label="More actions"
                                    >
                                        <PlusCircleIcon className="w-6 h-6" />
                                    </button>
                                    {isActionsPopoverOpen && (
                                        <div ref={actionsPopoverRef} className="absolute bottom-full mb-2 left-0 w-48 bg-white dark:bg-gray-900 rounded-lg shadow-xl ring-1 ring-black/5 p-2 space-y-1">
                                            <button onClick={() => { setRequestModalOpen(true); setActionsPopoverOpen(false); }} className="w-full flex items-center gap-3 text-left px-3 py-2 text-sm rounded-md hover:bg-gray-100 dark:hover:bg-gray-800"><BoltIcon className="w-5 h-5"/> Action Request</button>
                                            <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden"/>
                                            <button onClick={() => { fileInputRef.current?.click(); setActionsPopoverOpen(false); }} disabled={isUploading} className="w-full flex items-center gap-3 text-left px-3 py-2 text-sm rounded-md hover:bg-gray-100 dark:hover:bg-gray-800"><PaperClipIcon className="w-5 h-5"/> {isUploading ? "Uploading..." : "Attach File"}</button>
                                        </div>
                                    )}
                                </div>
                                <textarea
                                    value={newMessage}
                                    onChange={e => setNewMessage(e.target.value)}
                                    onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendMessage(e); }}}
                                    placeholder="Type a message..."
                                    className="flex-grow px-4 py-2 bg-gray-100 dark:bg-gray-700 rounded-2xl resize-none max-h-32 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                                    rows={1}
                                />
                                <button type="submit" disabled={!newMessage.trim()} className="p-3 bg-primary-600 text-white rounded-full hover:bg-primary-700 disabled:opacity-50 flex-shrink-0"><PaperAirplaneIcon className="w-5 h-5" /></button>
                            </form>
                        </footer>
                    </>
                ) : (
                    <WelcomePanel />
                )}
            </div>
        </div>
    );
};