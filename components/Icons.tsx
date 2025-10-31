
import React from 'react';

// Custom Icons
export const LogoIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg 
        xmlns="http://www.w3.org/2000/svg" 
        viewBox="0 0 24 24" 
        fill="currentColor" 
        className={className}
    >
        <path d="M21.5,8.62,12.5,3.38a1,1,0,0,0-1,0L2.5,8.62a1,1,0,0,0-.5.88V18.5a1,1,0,0,0,.5.88l9,5.24a1,1,0,0,0,1,0l9-5.24a1,1,0,0,0,.5-.88V9.5A1,1,0,0,0,21.5,8.62ZM12,4.88l7.5,4.33L12,13.55,4.5,9.21Zm-8,5.55L11,14.76V21.1L4,17.46Zm9,6.67V14.76l7-4.33V17.46Z" />
        <path 
            d="M10.43,11.23a1,1,0,0,0-1.09.21,1,1,0,0,0-.34.77,1,1,0,0,0,.34.77,1,1,0,0,0,1.09.21l3.14-1.82a1,1,0,0,0,.54-.91,1,1,0,0,0-.54-.91Z" 
            className="text-primary-400 dark:text-primary-500 opacity-80"
        />
    </svg>
);

export const BarcodeIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 4.5v15m3.75-15v15m3.75-15v15m3.75-15v15m3.75-15v15m-18 3.75h15" />
    </svg>
);


// Re-exporting from Heroicons
export {
    ArchiveBoxIcon,
    ArchiveBoxIcon as BoxIcon,
    ArrowDownTrayIcon,
    ArrowRightOnRectangleIcon,
    ArrowUpTrayIcon,
    ArrowUpTrayIcon as UploadIcon,
    ArrowsRightLeftIcon,
    Bars3Icon,
    BoltIcon,
    ChartBarIcon,
    ChatBubbleLeftRightIcon,
    ChatBubbleOvalLeftEllipsisIcon,
    CheckCircleIcon,
    CheckIcon,
    ChevronDoubleLeftIcon,
    ChevronDoubleRightIcon,
    ChevronDownIcon,
    ChevronLeftIcon,
    ClipboardDocumentCheckIcon,
    ClipboardDocumentListIcon,
    ClipboardIcon,
    CodeBracketSquareIcon,
    Cog6ToothIcon,
    DocumentTextIcon,
    ExclamationTriangleIcon,
    ExclamationTriangleIcon as WarningIcon,
    EyeIcon,
    EyeSlashIcon,
    InformationCircleIcon,
    LightBulbIcon,
    LinkIcon,
    MagnifyingGlassIcon,
    MagnifyingGlassIcon as SearchIcon,
    MapIcon,
    MinusCircleIcon,
    MoonIcon,
    PaperAirplaneIcon,
    PaperClipIcon,
    PencilIcon,
    PhotoIcon,
    PlayCircleIcon,
    PlusCircleIcon,
    PlusIcon,
    ShieldCheckIcon,
    SparklesIcon,
    Squares2X2Icon,
    SunIcon,
    TrashIcon,
    UsersIcon,
    VideoCameraSlashIcon,
    VideoCameraSlashIcon as NoCameraIcon,
    XCircleIcon,
    XMarkIcon,
    XMarkIcon as XIcon,
} from '@heroicons/react/24/outline';
