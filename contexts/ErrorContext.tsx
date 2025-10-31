import React, { createContext, useState, useContext, ReactNode, useCallback } from 'react';
import * as Sentry from "@sentry/react";

export interface LoggedError {
  id: number;
  error: {
    message: string;
    stack?: string;
  };
  context?: Record<string, any>;
  timestamp: string;
}

interface ErrorContextType {
  errors: LoggedError[];
  addError: (error: Error, context?: Record<string, any>) => void;
  clearErrors: () => void;
}

export const ErrorContext = createContext<ErrorContextType | undefined>(undefined);

export const ErrorProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [errors, setErrors] = useState<LoggedError[]>([]);

  const addError = useCallback((error: Error, context?: Record<string, any>) => {
    console.error("Logged Error:", error, context); // Also log to console for dev visibility
    
    if (process.env.SENTRY_DSN) {
      Sentry.captureException(error, {
        extra: context
      });
    }

    const newError: LoggedError = {
      id: Date.now(),
      error: {
        message: error.message,
        stack: error.stack,
      },
      context,
      timestamp: new Date().toISOString(),
    };
    setErrors(prevErrors => [newError, ...prevErrors].slice(0, 100)); // Keep last 100 errors
  }, []);
  
  const clearErrors = useCallback(() => {
    setErrors([]);
  }, []);

  return (
    <ErrorContext.Provider value={{ errors, addError, clearErrors }}>
      {children}
    </ErrorContext.Provider>
  );
};

export const useError = (): ErrorContextType => {
  const context = useContext(ErrorContext);
  if (context === undefined) {
    throw new Error('useError must be used within an ErrorProvider');
  }
  return context;
};