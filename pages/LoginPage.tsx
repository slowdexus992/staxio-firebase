

import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { LogoIcon, ExclamationTriangleIcon } from '../components/Icons';
import { Spinner } from '../components/Spinner';
import { firebaseInitializationError } from '../services/firebase';

const GoogleLogo = () => (
    <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="w-6 h-6 mr-3">
        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
        <path fill="none" d="M0 0h48v48H0z"></path>
    </svg>
);


export const LoginPage: React.FC = () => {
  const { loginWithGoogle, signInWithEmail, signUpWithEmail, isLoading, error: authError } = useAuth();
  const { t } = useLanguage();
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const showConfigError = !!firebaseInitializationError;

  const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if (!email || !password) return;
      if (isSignUp) {
          signUpWithEmail(email, password);
      } else {
          signInWithEmail(email, password);
      }
  };
  
  const formInputClass = "w-full px-4 py-3 bg-gray-100 dark:bg-gray-700 border-2 border-transparent rounded-lg text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent disabled:bg-gray-200 dark:disabled:bg-gray-800 disabled:opacity-70 disabled:cursor-not-allowed";
  const googleButtonClass = "w-full flex justify-center items-center py-3 px-4 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm text-base font-semibold text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-gray-800 focus:ring-primary-500 transition-all active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed";
  const submitButtonClass = "w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-base font-semibold text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 transition-all active:scale-95 disabled:bg-primary-400 disabled:cursor-wait";

  return (
    <div className="min-h-screen h-screen flex flex-col items-center justify-center bg-gray-100 dark:bg-gray-900 p-4">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
            <LogoIcon className="h-16 w-16 text-gray-900 dark:text-white" />
            <h1 className="mt-4 text-3xl font-bold text-gray-900 dark:text-white text-center">
              {t('login.title')}
            </h1>
            <p className="mt-2 text-gray-600 dark:text-gray-400">{t('login.subtitle')}</p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8">
            <h2 className="text-xl font-bold text-center text-gray-800 dark:text-gray-200 mb-6">{isSignUp ? t('login.signUp') : t('login.signIn')}</h2>
            
            {showConfigError ? (
                <div className="bg-red-100 dark:bg-red-900/50 border-l-4 border-red-500 text-red-800 dark:text-red-200 p-4 rounded-r-lg mb-6" role="alert">
                    <div className="flex">
                        <div className="py-1"><ExclamationTriangleIcon className="h-6 w-6 text-red-500 mr-3" /></div>
                        <div>
                            <p className="font-bold">{t('login.configRequiredTitle')}</p>
                            <p className="text-sm">{t('login.configRequiredBody')}</p>
                        </div>
                    </div>
                </div>
            ) : authError ? (
                <p className="mb-4 text-sm text-red-600 dark:text-red-400 text-center bg-red-100 dark:bg-red-900/50 p-3 rounded-lg">{authError}</p>
            ) : null}
            
            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label htmlFor="email" className="sr-only">{t('login.emailPlaceholder')}</label>
                    <input id="email" name="email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} disabled={isLoading || showConfigError} className={formInputClass} placeholder={t('login.emailPlaceholder')} />
                </div>
                <div>
                    <label htmlFor="password" className="sr-only">{t('login.passwordPlaceholder')}</label>
                    <input id="password" name="password" type="password" autoComplete={isSignUp ? "new-password" : "current-password"} required value={password} onChange={e => setPassword(e.target.value)} disabled={isLoading || showConfigError} className={formInputClass} placeholder={t('login.passwordPlaceholder')} />
                </div>
                <button type="submit" disabled={isLoading || showConfigError} className={submitButtonClass}>
                    {isLoading ? <Spinner /> : (isSignUp ? t('login.signUp') : t('login.signIn'))}
                </button>
            </form>
            
            <div className="relative my-6">
                <div className="absolute inset-0 flex items-center" aria-hidden="true"><div className="w-full border-t border-gray-300 dark:border-gray-600"></div></div>
                <div className="relative flex justify-center text-sm"><span className="px-2 bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400">{t('login.or')}</span></div>
            </div>

            <button
                type="button"
                onClick={loginWithGoogle}
                disabled={isLoading || showConfigError}
                className={googleButtonClass}
            >
                {isLoading ? <Spinner /> : <><GoogleLogo />{t('login.signInWithGoogle')}</>}
            </button>
        </div>

        <p className="mt-8 text-center text-sm text-gray-500 dark:text-gray-400">
            {isSignUp ? t('login.hasAccount') : t('login.noAccount')}{" "}
            <button onClick={() => setIsSignUp(!isSignUp)} className="font-medium text-primary-600 hover:text-primary-500 disabled:text-primary-400" disabled={isLoading || showConfigError}>
                {isSignUp ? t('login.signIn') : t('login.signUp')}
            </button>
        </p>
      </div>
    </div>
  );
};