
import React from 'react';
import { type ChatMessage } from '../types';
import { DocumentTextIcon, PhotoIcon, PaperClipIcon, ArrowDownTrayIcon } from './Icons';

const getFileIcon = (mimeType: string): React.FC<{className?: string}> => {
    if (mimeType.startsWith('image/')) return PhotoIcon;
    if (mimeType === 'application/pdf') return DocumentTextIcon;
    return PaperClipIcon;
};

const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

interface FileMessageCardProps {
    message: ChatMessage;
    isOwn: boolean;
}

export const FileMessageCard: React.FC<FileMessageCardProps> = ({ message, isOwn }) => {
    const { attachment, userName, userPicture } = message;
    if (!attachment) return null;

    const Icon = getFileIcon(attachment.mimeType);

    return (
        <div className={`flex items-end gap-2 my-1 ${isOwn ? 'justify-end' : 'justify-start'}`}>
            {!isOwn && <img src={userPicture} alt={userName} className="w-8 h-8 rounded-full flex-shrink-0" />}
            <div className={`w-full max-w-xs p-3 rounded-lg shadow ${isOwn ? 'bg-primary-500 text-white' : 'bg-white dark:bg-gray-700'}`}>
                <div className="flex items-start gap-3">
                    <div className={`flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center ${isOwn ? 'bg-primary-600' : 'bg-gray-100 dark:bg-gray-600'}`}>
                        <Icon className={`w-6 h-6 ${isOwn ? 'text-white' : 'text-gray-500 dark:text-gray-300'}`} />
                    </div>
                    <div className="flex-grow min-w-0">
                        <p className={`font-semibold truncate text-sm ${isOwn ? 'text-white' : 'text-gray-800 dark:text-gray-100'}`}>{attachment.name}</p>
                        <p className={`text-xs ${isOwn ? 'text-primary-100' : 'text-gray-500 dark:text-gray-400'}`}>{formatFileSize(attachment.size)}</p>
                    </div>
                </div>
                <div className={`mt-3 pt-2 border-t flex justify-between items-center ${isOwn ? 'border-primary-400' : 'border-gray-200 dark:border-gray-600'}`}>
                    <p className={`text-xs ${isOwn ? 'text-primary-100' : 'text-gray-500 dark:text-gray-400'}`}>{isOwn ? 'You' : userName}</p>
                    <a 
                        href={attachment.url} 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        download={attachment.name} 
                        className={`p-1.5 rounded-full ${isOwn ? 'hover:bg-primary-600' : 'hover:bg-gray-100 dark:hover:bg-gray-600'}`}
                        title="Download file"
                    >
                       <ArrowDownTrayIcon className="w-4 h-4" />
                    </a>
                </div>
            </div>
        </div>
    );
};
