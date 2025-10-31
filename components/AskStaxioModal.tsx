

import React, { useState, useRef, useEffect } from 'react';
import { XMarkIcon, SparklesIcon } from './Icons';
import { Spinner } from './Spinner';
import { marked } from 'marked';
import DOMPurify from 'dompurify';

interface AskStaxioModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAsk: (prompt: string) => Promise<string>;
}

interface Message {
    sender: 'user' | 'ai';
    text: string;
}

export const AskStaxioModal: React.FC<AskStaxioModalProps> = ({ isOpen, onClose, onAsk }) => {
    const [prompt, setPrompt] = useState('');
    const [messages, setMessages] = useState<Message[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }

    useEffect(scrollToBottom, [messages]);
    
    useEffect(() => {
        if (isOpen) {
            setMessages([]);
            setPrompt('');
            setIsLoading(false);
        }
    }, [isOpen]);

    const handleSubmit = async (currentPrompt: string) => {
        if (!currentPrompt.trim() || isLoading) return;
        
        setMessages(prev => [...prev, { sender: 'user', text: currentPrompt }]);
        setPrompt('');
        setIsLoading(true);

        try {
            const aiResponse = await onAsk(currentPrompt);
            setMessages(prev => [...prev, { sender: 'ai', text: aiResponse }]);
        } catch (error) {
            const message = error instanceof Error ? error.message : "An unexpected error occurred.";
            setMessages(prev => [...prev, { sender: 'ai', text: `Sorry, I ran into an error: ${message}` }]);
        } finally {
            setIsLoading(false);
        }
    };

    const promptSuggestions = [
        "Forecast Demand",
        "Which items are low on stock?",
        "What are my most valuable products?",
        "Summarize my inventory",
    ];

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-4" onClick={onClose} aria-modal="true" role="dialog">
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col transform transition-all" onClick={e => e.stopPropagation()}>
                <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
                    <div className="flex items-center gap-3">
                        <SparklesIcon className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white">Ask Staxio AI</h2>
                    </div>
                    <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                        <XMarkIcon className="h-6 w-6 text-gray-500 dark:text-gray-400" />
                    </button>
                </div>
                
                <div className="flex-grow overflow-y-auto p-4 space-y-4">
                    {messages.length === 0 && (
                        <div className="text-center py-8">
                            <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-300">How can I help you today?</h3>
                            <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">Try asking one of these questions:</p>
                            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                                {promptSuggestions.map(suggestion => (
                                    <button 
                                        key={suggestion}
                                        onClick={() => handleSubmit(suggestion)}
                                        className="px-3 py-1.5 text-sm bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-full transition-colors"
                                    >
                                        {suggestion}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                    {messages.map((msg, index) => (
                        <div key={index} className={`flex gap-3 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                            {msg.sender === 'ai' && <div className="w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-900/50 flex items-center justify-center flex-shrink-0"><SparklesIcon className="w-5 h-5 text-purple-500"/></div>}
                            <div className={`max-w-md p-3 rounded-2xl ${msg.sender === 'user' ? 'bg-primary-600 text-white' : 'bg-gray-100 dark:bg-gray-700'}`}>
                                <div 
                                    className="prose prose-sm dark:prose-invert max-w-none"
                                    dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(marked.parse(msg.text) as string) }}
                                />
                            </div>
                        </div>
                    ))}
                    {isLoading && (
                        <div className="flex justify-start gap-3">
                            <div className="w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-900/50 flex items-center justify-center flex-shrink-0"><SparklesIcon className="w-5 h-5 text-purple-500"/></div>
                            <div className="p-3 bg-gray-100 dark:bg-gray-700 rounded-2xl flex items-center">
                               <Spinner />
                               <span className="ml-2 text-sm text-gray-500 dark:text-gray-400">Thinking...</span>
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>
                
                <div className="p-4 border-t border-gray-200 dark:border-gray-700 flex-shrink-0">
                    <form onSubmit={(e) => {e.preventDefault(); handleSubmit(prompt);}} className="flex gap-2">
                        <input
                            type="text"
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            placeholder="Ask about your inventory..."
                            className="w-full px-4 py-2 bg-gray-100 dark:bg-gray-900 border-2 border-transparent rounded-full focus:outline-none focus:ring-2 focus:ring-primary-500"
                            disabled={isLoading}
                        />
                        <button
                            type="submit"
                            disabled={isLoading || !prompt.trim()}
                            className="px-4 py-2 bg-primary-600 text-white font-semibold rounded-full shadow-md hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 disabled:bg-primary-400 disabled:cursor-not-allowed"
                        >
                            Send
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};