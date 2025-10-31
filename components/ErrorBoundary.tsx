import React, { Component, ErrorInfo, ReactNode } from 'react';
import { WarningIcon, ArrowDownTrayIcon } from './Icons';
import { stopRecording, getEvents } from '../services/recordingService';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  recordedEvents: any[] | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    recordedEvents: null,
  };

  public static getDerivedStateFromError(_: Error): State {
    return { hasError: true, recordedEvents: null };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
    stopRecording();
    this.setState({ recordedEvents: getEvents() });
  }

  handleDownload = () => {
    if (!this.state.recordedEvents) return;
    const eventsJson = JSON.stringify(this.state.recordedEvents);
    const blob = new Blob([eventsJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `staxio-session-recording-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-screen flex flex-col items-center justify-center bg-red-50 dark:bg-red-900/50 p-4 text-center">
            <WarningIcon className="w-16 h-16 text-red-500"/>
            <h1 className="text-2xl font-bold text-red-700 dark:text-red-200 mt-4">Something went wrong.</h1>
            <p className="text-red-600 dark:text-red-300 mt-2">A rendering error occurred in the application.</p>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">The session has been recorded. Please refresh the page and report the issue.</p>
            {this.state.recordedEvents && this.state.recordedEvents.length > 0 && (
                <button 
                    onClick={this.handleDownload} 
                    className="mt-6 flex items-center gap-2 px-4 py-2 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700"
                >
                    <ArrowDownTrayIcon className="w-5 h-5"/>
                    Download Session Recording
                </button>
            )}
        </div>
      );
    }

    return this.props.children;
  }
}
