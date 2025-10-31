
import React, { useState, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { type ChatMessage, type UrgencyLevel, type FileAttachment } from '../types';
import { ClipboardIcon, BoltIcon, CheckCircleIcon, PaperClipIcon, PhotoIcon, DocumentTextIcon, ArrowDownTrayIcon } from './Icons';
import { Spinner } from './Spinner';
import * as chatService from '../services/chatService';

interface ActionRequestCardProps {
    message: ChatMessage;
    currentUserId: string;
    selectedRoomId: string;
    addFileResponseToActionRequest: (file: File, roomId: string, messageId: string) => Promise<void>;
}

const urgencyStyles: Record<UrgencyLevel, { border: string, iconColor: string }> = {
    low: { border: 'border-green-500', iconColor: 'text-green-500' },
    medium: { border: 'border-yellow-500', iconColor: 'text-yellow-500' },
    high: { border: 'border-red-500', iconColor: 'text-red-500' },
};

// Helper functions copied from FileMessageCard for local use
const getFileIcon = (mimeType: string): React.FC<{className?: string}> => {
    if (mimeType.startsWith('image/')) return PhotoIcon;
    if (mimeType === 'application/pdf') return DocumentTextIcon;
    return PaperClipIcon;
};

const FileResponseChip: React.FC<{ attachment: FileAttachment }> = ({ attachment }) => {
    const Icon = getFileIcon(attachment.mimeType);
    return (
        <div className="text-xs p-2 bg-gray-50 dark:bg-gray-800/50 rounded-md flex justify-between items-center gap-2">
            <div className="flex items-center gap-2 min-w-0">
                <Icon className="w-4 h-4 text-gray-500 flex-shrink-0" />
                <span className="font-semibold text-gray-700 dark:text-gray-300 truncate">{attachment.name}</span>
            </div>
            <a 
                href={attachment.url} 
                target="_blank" 
                rel="noopener noreferrer" 
                download={attachment.name}
                className="p-1 rounded-full hover:bg-gray-200 dark:hover:bg-gray-600 flex-shrink-0"
                title="Download"
            >
                <ArrowDownTrayIcon className="w-4 h-4 text-gray-500" />
            </a>
        </div>
    );
};

export const ActionRequestCard: React.FC<ActionRequestCardProps> = ({ message, currentUserId, selectedRoomId, addFileResponseToActionRequest }) => {
    const { user } = useAuth();
    const { addToast } = useToast();
    const { requestDetails, userName } = message;
    
    const [isUploading, setIsUploading] = useState(false);
    const [isReplying, setIsReplying] = useState(false);
    const [responseText, setResponseText] = useState('');
    
    const fileInputRef = useRef<HTMLInputElement>(null);

    if (!requestDetails) return null;

    const { title, urgency, notes, status, completedBy, completedAt, responses } = requestDetails;
    const isCompleted = status === 'complete';
    const style = urgencyStyles[urgency];

    const handleMarkComplete = async () => {
        if (!user) {
            addToast('You must be logged in to complete a request.', 'error');
            return;
        }
        try {
            await chatService.updateActionRequestStatus(selectedRoomId, message.id, user);
            addToast('Request marked as complete.', 'success');
        } catch (error) {
            addToast(error instanceof Error ? error.message : 'Failed to update request.', 'error');
        }
    };

    const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setIsUploading(true);
            try {
                await addFileResponseToActionRequest(file, selectedRoomId, message.id);
            } catch (err) {
                // Error toast is handled in the context, but we still need to stop loading state
            } finally {
                setIsUploading(false);
                if (e.target) e.target.value = ''; // Reset file input
            }
        }
    };

    const handleSendResponse = async () => {
        if (!responseText.trim() || !user) return;
        setIsReplying(true);
        try {
            await chatService.addResponseToActionRequest(selectedRoomId, message.id, {
                text: responseText.trim(),
                userId: user.uid,
                userName: user.name,
            });
            setResponseText('');
            addToast('Response sent!', 'success');
        } catch (e) {
            addToast('Failed to send response.', 'error');
        } finally {
            setIsReplying(false);
        }
    };

    return (
        <div className="flex justify-start my-2">
            <div className={`w-full max-w-md bg-white dark:bg-gray-700 rounded-lg shadow-md border-l-4 ${style.border}`}>
                <div className="p-4">
                    <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                            <ClipboardIcon className="w-6 h-6 text-gray-500 dark:text-gray-400" />
                            <h4 className="font-bold text-lg text-gray-900 dark:text-gray-100">{title}</h4>
                        </div>
                        <div className={`flex items-center gap-1 text-xs font-bold uppercase px-2 py-1 rounded-full ${style.iconColor} bg-opacity-20`}>
                            <BoltIcon className={`w-4 h-4 ${style.iconColor}`} />
                            <span>{urgency}</span>
                        </div>
                    </div>
                    
                    {notes && <p className="mt-2 text-sm text-gray-600 dark:text-gray-300 whitespace-pre-wrap">{notes}</p>}

                    {/* Responses section - always visible if there are responses */}
                    {responses && responses.length > 0 && (
                        <div className="mt-4 pt-3 border-t border-gray-200 dark:border-gray-600 space-y-3">
                            <div className="space-y-3 max-h-48 overflow-y-auto pr-2">
                                {responses.map(response => (
                                    <div key={response.id}>
                                        <p className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">{response.userName}:</p>
                                        {response.text && (
                                            <div className="text-xs p-2 bg-gray-50 dark:bg-gray-800/50 rounded-md">
                                                <p className="text-gray-600 dark:text-gray-400 whitespace-pre-wrap">{response.text}</p>
                                                <p className="text-right text-gray-400 dark:text-gray-500 text-[10px] mt-1">{new Date(response.timestamp).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</p>
                                            </div>
                                        )}
                                        {response.attachment && (
                                            <FileResponseChip attachment={response.attachment} />
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                    
                    {/* Footer section - conditional */}
                    <div className="mt-4 pt-3 border-t border-gray-200 dark:border-gray-600">
                        {isCompleted ? (
                             <div className="flex items-center text-sm text-green-600 dark:text-green-400">
                                <CheckCircleIcon className="w-5 h-5 mr-2" />
                                <div>
                                    <span className="font-semibold">Completed by {completedBy?.name}</span>
                                    {completedAt && <span className="text-xs text-gray-500 dark:text-gray-400 ml-1">on {new Date(completedAt).toLocaleDateString()}</span>}
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                <div className="flex justify-between items-center">
                                    <p className="text-xs text-gray-500 dark:text-gray-400">
                                        Requested by {userName}
                                    </p>
                                    <button
                                        onClick={handleMarkComplete}
                                        disabled={isUploading || isReplying}
                                        className="px-4 py-1.5 text-sm font-semibold text-white bg-primary-600 rounded-lg shadow-sm hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 disabled:opacity-50"
                                    >
                                        Mark as Complete
                                    </button>
                                </div>
                                <div>
                                    <div className="flex items-center gap-2">
                                        <input type="file" ref={fileInputRef} onChange={handleFileSelect} className="hidden" accept="image/*,application/pdf" disabled={isUploading || isReplying} />
                                        <button
                                            type="button"
                                            onClick={() => fileInputRef.current?.click()}
                                            disabled={isUploading || isReplying}
                                            className="p-2 text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-full transition-colors disabled:opacity-50"
                                            title="Attach a file"
                                        >
                                            {isUploading ? <Spinner className="w-5 h-5" /> : <PaperClipIcon className="w-5 h-5" />}
                                        </button>
                                        <textarea
                                            id={`response-text-${message.id}`}
                                            rows={1}
                                            value={responseText}
                                            onChange={(e) => setResponseText(e.target.value)}
                                            className="flex-grow w-full px-3 py-1.5 bg-gray-100 dark:bg-gray-800 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-primary-500 resize-none"
                                            placeholder="Type a response..."
                                            disabled={isReplying || isUploading}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter' && !e.shiftKey) {
                                                    e.preventDefault();
                                                    handleSendResponse();
                                                }
                                            }}
                                        />
                                        <button
                                            onClick={handleSendResponse}
                                            disabled={!responseText.trim() || isReplying || isUploading}
                                            className="px-3 py-1.5 text-sm font-semibold text-white bg-blue-600 rounded-lg shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                                        >
                                            {isReplying ? <Spinner className="w-4 h-4" /> : 'Send'}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};