
import React from 'react';
import { useLanguage } from '../contexts/LanguageContext';

const LanguageSwitcher: React.FC = () => {
    const { language, setLanguage, t } = useLanguage();
    const isPortuguese = language === 'pt-BR';

    const toggleLanguage = () => {
        setLanguage(isPortuguese ? 'en' : 'pt-BR');
    };

    const baseButtonClass = "w-1/2 z-10 text-center font-semibold text-sm py-2 rounded-full transition-colors duration-300";
    const inactiveTextClass = "text-gray-600 dark:text-gray-300";
    const activeTextClass = "text-primary-600 dark:text-primary-200";

    return (
        <div onClick={toggleLanguage} className="relative w-48 h-10 flex items-center bg-gray-200 dark:bg-gray-700 cursor-pointer rounded-full p-1">
            <div className={`absolute w-[calc(50%-4px)] h-[calc(100%-8px)] m-1 bg-white dark:bg-gray-900 rounded-full shadow-md transform transition-transform duration-300 ease-in-out ${isPortuguese ? 'translate-x-full' : 'translate-x-0'}`}></div>
            <div className={`${baseButtonClass} ${!isPortuguese ? activeTextClass : inactiveTextClass}`}>{t('settings.english')}</div>
            <div className={`${baseButtonClass} ${isPortuguese ? activeTextClass : inactiveTextClass}`}>{t('settings.portuguese')}</div>
        </div>
    );
};


export const SettingsView: React.FC = () => {
    const { t } = useLanguage();

    return (
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-8">{t('settings.title')}</h2>
            
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">{t('settings.language')}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 mb-4">
                    {t('settings.languageDescription')}
                </p>
                <LanguageSwitcher />
            </div>
        </div>
    );
};
