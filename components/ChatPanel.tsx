
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useWorkspace } from '../contexts/WorkspaceContext';
import * as chatService from '../services/chatService';
import { type ChatRoom, type ChatMessage, type QuickRequest } from '../types';
import { XIcon, ChatBubbleLeftRightIcon, ChevronLeftIcon, PaperAirplaneIcon, PlusIcon } from './Icons';
import { Spinner } from './Spinner';

interface MessageGroup {
    authorId: string;
    authorName: string;
    authorPicture: string;
    messages: { id: string; text: string; timestamp: string }[];
    isOwnMessage: boolean;
}

interface ChatModalProps {
    isOpen: boolean;
    onClose: () => void;
    initialActiveRoom: ChatRoom | null;
    onMarkRoomAsRead: (roomId: string) => void;
    chatRooms: ChatRoom[];
}

export const ChatModal: React.FC<ChatModalProps> = ({ isOpen, onClose, initialActiveRoom, onMarkRoomAsRead, chatRooms }) => {
    const { user } = useAuth();
    const { getQuickRequestsForRoom } = useWorkspace();
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [activeRoom, setActiveRoom] = useState<ChatRoom | null>(null);
    const [newMessage, setNewMessage] = useState('');
    const [isLoadingMessages, setIsLoadingMessages] = useState(false);
    const [quickRequests, setQuickRequests] = useState<QuickRequest[]>([]);
    const [isLoadingQuickRequests, setIsLoadingQuickRequests] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    // Responsive State
    const [activeMobileView, setActiveMobileView] = useState<'list' | 'chat'>('list');
    const inputRef = useRef<HTMLTextAreaElement>(null);
    
    useEffect(() => {
        if (isOpen) {
            // When modal opens, if there's an initial room, switch to chat view on mobile
            if (initialActiveRoom) {
                setActiveRoom(initialActiveRoom);
                if (window.innerWidth < 768) {
                    setActiveMobileView('chat');
                }
            } else {
                 // Otherwise, always start on the list view
                setActiveMobileView('list');
            }
        } else {
            // When modal closes, reset active room
            setActiveRoom(null);
        }
    }, [isOpen, initialActiveRoom]);

    useEffect(() => {
        if (!activeRoom || !isOpen) {
            setMessages([]);
            setQuickRequests([]);
            return;
        }
        setIsLoadingMessages(true);
        const unsubscribe = chatService.onMessagesUpdate(activeRoom.id, msgs => {
            setMessages(msgs);
            setIsLoadingMessages(false);
        }, () => setIsLoadingMessages(false)); // Handle errors
        
        onMarkRoomAsRead(activeRoom.id);

        return () => unsubscribe();
    }, [activeRoom, isOpen, onMarkRoomAsRead]);

    // UI and State Management Effects
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    useEffect(() => {
        // If the active room is no longer in the list (e.g., deleted), deselect it
        if (activeRoom && !chatRooms.find(r => r.id === activeRoom.id)) {
            setActiveRoom(null);
            if (window.innerWidth < 768) setActiveMobileView('list');
        }
    }, [chatRooms, activeRoom]);

    const sendPrompt = async (promptText: string) => {
        if (!promptText.trim() || !user || !activeRoom) return;

        const messageData: Omit<ChatMessage, 'id' | 'timestamp'> = {
            text: promptText.trim(), userId: user.uid, userName: user.name, userPicture: user.picture || ''
        };
        
        try {
            await chatService.sendMessage(activeRoom.id, messageData);
        } catch (error) {
            console.error("Failed to send message:", error);
        }
    };
    
    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        await sendPrompt(newMessage);
        setNewMessage('');
        if (inputRef.current) inputRef.current.style.height = 'auto'; // Reset textarea height
    };

    const handleSuggestQuickRequests = async () => {
        // Toggle functionality
        if (quickRequests.length > 0) {
            setQuickRequests([]);
            return;
        }

        if (!activeRoom || isLoadingQuickRequests) return;
        
        setIsLoadingQuickRequests(true);
        try {
            const suggestions = await getQuickRequestsForRoom(messages);
            setQuickRequests(suggestions);
        } catch (e) {
            console.error("Failed to get quick requests", e);
        } finally {
            setIsLoadingQuickRequests(false);
        }
    };

    const groupedMessages = useMemo<MessageGroup[]>(() => {
        if (messages.length === 0) return [];
        const groups: MessageGroup[] = [];
        let currentGroup: MessageGroup | null = null;
        messages.forEach(message => {
            if (currentGroup && currentGroup.authorId === message.userId && !groupIsOld(currentGroup.messages[currentGroup.messages.length - 1].timestamp, message.timestamp)) {
                currentGroup.messages.push({ id: message.id, text: message.text, timestamp: message.timestamp });
            } else {
                if (currentGroup) groups.push(currentGroup);
                currentGroup = {
                    authorId: message.userId, authorName: message.userName, authorPicture: message.userPicture,
                    messages: [{ id: message.id, text: message.text, timestamp: message.timestamp }],
                    isOwnMessage: message.userId === user?.uid,
                };
            }
        });
        if (currentGroup) groups.push(currentGroup);
        return groups;
    }, [messages, user?.uid]);

    const groupIsOld = (lastTimestamp: string, currentTimestamp: string): boolean => {
        const FIVE_MINUTES = 5 * 60 * 1000;
        return new Date(currentTimestamp).getTime() - new Date(lastTimestamp).getTime() > FIVE_MINUTES;
    };
    
    const handleSelectRoom = (room: ChatRoom) => {
        setActiveRoom(room);
        setActiveMobileView('chat');
        onMarkRoomAsRead(room.id);
    };

    const handleBackToList = () => setActiveMobileView('list');

    const ChatRoomList = () => {
         const { groupRooms, dmRooms } = useMemo(() => {
            const groups: ChatRoom[] = [];
            const dms: ChatRoom[] = [];
            chatRooms.forEach(room => room.type === 'dm' ? dms.push(room) : groups.push(room));
            return { groupRooms: groups, dmRooms: dms };
        }, [chatRooms]);

        return (
            <div className="flex flex-col h-full bg-gray-50 dark:bg-gray-800/50">
                <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex-shrink-0 flex items-center justify-between">
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white">Messages</h2>
                     <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 md:hidden">
                        <XIcon className="w-6 h-6 text-gray-500 dark:text-gray-400" />
                    </button>
                </div>
                <div className="flex-grow overflow-y-auto">
                    <div className="p-2">
                        <h3 className="px-2 py-1 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Channels</h3>
                        {groupRooms.map(room => (
                            <button key={room.id} onClick={() => handleSelectRoom(room)} className={`w-full text-left p-2 mt-1 rounded-lg transition-colors flex items-center gap-2 ${activeRoom?.id === room.id ? 'bg-primary-100 dark:bg-primary-900' : 'hover:bg-gray-200 dark:hover:bg-gray-700/50'}`}>
                                <span className="text-gray-500 dark:text-gray-400 font-bold">#</span>
                                <p className={`font-semibold truncate ${activeRoom?.id === room.id ? 'text-primary-800 dark:text-primary-200' : 'text-gray-800 dark:text-gray-100'}`}>{room.name}</p>
                            </button>
                        ))}
                    </div>
                     <div className="p-2 border-t border-gray-200 dark:border-gray-700">
                        <h3 className="px-2 py-1 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Direct Messages</h3>
                         {dmRooms.map(room => {
                            const otherUserId = room.participantUids.find(uid => uid !== user?.uid);
                            const otherUser = otherUserId ? room.participantDetails[otherUserId] : { name: 'Unknown User', picture: ''};
                             return (
                                <button key={room.id} onClick={() => handleSelectRoom(room)} className={`w-full text-left p-2 mt-1 rounded-lg transition-colors flex items-center gap-3 ${activeRoom?.id === room.id ? 'bg-primary-100 dark:bg-primary-900' : 'hover:bg-gray-200 dark:hover:bg-gray-700/50'}`}>
                                    <img src={otherUser.picture} alt={otherUser.name} className="w-8 h-8 rounded-full flex-shrink-0" />
                                    <p className={`font-semibold truncate ${activeRoom?.id === room.id ? 'text-primary-800 dark:text-primary-200' : 'text-gray-800 dark:text-gray-100'}`}>{otherUser.name}</p>
                                </button>
                            )
                        })}
                    </div>
                </div>
            </div>
        );
    }
    
    const MessageView = () => (
         <div className="flex flex-col h-full bg-white dark:bg-gray-800">
            {activeRoom ? (
                <>
                    <div className="flex items-center p-3 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
                        <button onClick={handleBackToList} className="mr-2 p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 md:hidden"><ChevronLeftIcon className="w-6 h-6"/></button>
                        <div className="flex-grow flex items-center gap-3">
                             {activeRoom.type === 'dm' && user ? (
                                <img src={activeRoom.participantDetails[activeRoom.participantUids.find(uid => uid !== user.uid)!].picture} alt="" className="w-8 h-8 rounded-full" />
                             ) : <span className="font-bold text-gray-400 dark:text-gray-500 text-xl ml-1">#</span>}
                             <h3 className="font-semibold text-gray-900 dark:text-white truncate">
                                {activeRoom.type === 'dm' && user ? activeRoom.participantDetails[activeRoom.participantUids.find(uid => uid !== user.uid)!].name : activeRoom.name}
                             </h3>
                        </div>
                        <button onClick={onClose} className="p-2 ml-auto rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 hidden md:block"><XIcon className="w-6 h-6 text-gray-500 dark:text-gray-400" /></button>
                    </div>
                    <div className="flex-grow p-4 space-y-2 overflow-y-auto bg-gray-100 dark:bg-gray-900">
                        {isLoadingMessages ? <div className="flex justify-center items-center h-full"><Spinner/></div> : groupedMessages.map((group) => (
                            <div key={group.messages[0].id} className={`flex items-end gap-2 ${group.isOwnMessage ? 'flex-row-reverse' : 'flex-row'}`}>
                                {!group.isOwnMessage && <img className="w-7 h-7 rounded-full self-start" src={group.authorPicture} alt={group.authorName} referrerPolicy="no-referrer" />}
                                <div className={`flex flex-col gap-1 max-w-xs md:max-w-md ${group.isOwnMessage ? 'items-end' : 'items-start'}`}>
                                    {group.messages.map((message) => (
                                         <div key={message.id} className={`px-4 py-2 rounded-2xl ${group.isOwnMessage ? 'bg-blue-500 text-white rounded-br-lg' : 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-50 rounded-bl-lg'}`}>
                                            <p className="text-sm break-words">{message.text}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                        <div ref={messagesEndRef} />
                    </div>
                    {quickRequests.length > 0 && (
                        <div className="p-2 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
                            <div className="flex flex-wrap gap-2">
                                {quickRequests.map((qr) => (
                                    <button
                                        key={qr.prompt}
                                        onClick={() => sendPrompt(qr.prompt)}
                                        className="px-3 py-1.5 text-xs font-semibold bg-gray-200 dark:bg-gray-600 rounded-full hover:bg-gray-300 dark:hover:bg-gray-500"
                                    >
                                        {qr.title}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                    <div className="p-3 border-t border-gray-200 dark:border-gray-700 flex-shrink-0 bg-white dark:bg-gray-800">
                        <form onSubmit={handleSendMessage} className="flex items-end gap-2">
                             <button
                                type="button"
                                onClick={handleSuggestQuickRequests}
                                className="flex-shrink-0 p-2 h-10 w-10 flex items-center justify-center rounded-full text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-primary-500 transition-colors"
                                disabled={isLoadingQuickRequests}
                                aria-label="Toggle quick actions"
                            >
                                {isLoadingQuickRequests ? <Spinner className="h-5 w-5" /> : <PlusIcon className="w-6 h-6" />}
                            </button>
                            <textarea
                                ref={inputRef}
                                value={newMessage}
                                onChange={(e) => {
                                    setNewMessage(e.target.value);
                                    e.target.style.height = 'auto';
                                    e.target.style.height = `${e.target.scrollHeight}px`;
                                }}
                                onKeyDown={(e) => { if(e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendMessage(e); }}}
                                placeholder={`Message...`}
                                className="w-full px-4 py-2 bg-gray-100 dark:bg-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm resize-none max-h-32"
                                rows={1}
                            />
                            <button type="submit" className="p-3 bg-blue-500 text-white rounded-full hover:bg-blue-600 disabled:bg-blue-300 disabled:cursor-not-allowed flex-shrink-0" disabled={!newMessage.trim()}><PaperAirplaneIcon className="w-5 h-5"/></button>
                        </form>
                    </div>
                </>
            ) : (
                <div className="flex flex-col justify-center items-center h-full text-center p-4">
                   <ChatBubbleLeftRightIcon className="w-16 h-16 text-gray-300 dark:text-gray-600" />
                   <p className="mt-4 text-gray-500 dark:text-gray-400">Select a conversation to start messaging.</p>
                </div>
            )}
        </div>
    );

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-40 flex items-center justify-center" onClick={onClose}>
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-4xl h-[90vh] max-h-[700px] flex flex-col md:flex-row overflow-hidden transform transition-all" onClick={e => e.stopPropagation()}>
                {/* Mobile View */}
                <div className="md:hidden h-full w-full">
                    {activeMobileView === 'list' ? <ChatRoomList /> : <MessageView />}
                </div>

                {/* Desktop View */}
                <div className="hidden md:flex h-full w-full">
                     <div className="w-1/3 border-r border-gray-200 dark:border-gray-700 min-w-[240px] max-w-xs">
                        <ChatRoomList />
                    </div>
                    <div className="w-2/3 flex-grow">
                        <MessageView />
                    </div>
                </div>
            </div>
        </div>
    );
};