import React, { useEffect, useState } from 'react';
import { XMarkIcon, CheckCircleIcon, XCircleIcon, InformationCircleIcon } from './Icons';

interface ToastProps {
  toast: {
    id: number;
    message: string;
    type: 'success' | 'error' | 'info';
  };
  onDismiss: (id: number) => void;
}

export const Toast: React.FC<ToastProps> = ({ toast, onDismiss }) => {
  const [isExiting, setIsExiting] = useState(false);
  const DURATION = 5000;

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsExiting(true);
      setTimeout(() => onDismiss(toast.id), 300); // Wait for exit animation
    }, DURATION);

    return () => clearTimeout(timer);
  }, [toast.id, onDismiss]);
  
  const handleDismiss = () => {
     setIsExiting(true);
     setTimeout(() => onDismiss(toast.id), 300);
  }

  const baseClasses = 'w-full bg-white dark:bg-gray-800 shadow-lg rounded-xl pointer-events-auto ring-1 ring-black ring-opacity-5 overflow-hidden transition-all duration-300 ease-in-out';
  const animationClasses = isExiting ? 'transform translate-x-full opacity-0' : 'transform translate-x-0 opacity-100';

  const typeStyles = {
    success: { Icon: CheckCircleIcon, color: 'text-green-500 dark:text-green-400' },
    error: { Icon: XCircleIcon, color: 'text-red-500 dark:text-red-400' },
    info: { Icon: InformationCircleIcon, color: 'text-blue-500 dark:text-blue-400' },
  };

  const { Icon, color } = typeStyles[toast.type];

  return (
    <div className={`${baseClasses} ${animationClasses}`}>
      <div className="p-4">
        <div className="flex items-start">
          <div className="flex-shrink-0">
            <Icon className={`h-6 w-6 ${color}`} aria-hidden="true" />
          </div>
          <div className="ml-3 w-0 flex-1 pt-0.5">
            <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{toast.message}</p>
          </div>
          <div className="ml-4 flex-shrink-0 flex">
            <button
              className="inline-flex text-gray-400 bg-transparent rounded-md hover:text-gray-500 dark:text-gray-500 dark:hover:text-gray-400 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
              onClick={handleDismiss}
            >
              <span className="sr-only">Close</span>
              <XMarkIcon className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
