import React, { createContext, useState, useContext, useEffect, ReactNode, useCallback } from 'react';
import { auth, db, firebaseInitializationError, processDoc } from '../services/firebase';
import { 
    onAuthStateChanged, 
    signInWithPopup, 
    GoogleAuthProvider, 
    signOut as firebaseSignOut, 
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword
} from '@firebase/auth';
import { onSnapshot, doc } from '@firebase/firestore';
import type { User as FirebaseUser } from '@firebase/auth';
import { type StaxioUser, type UserProfile } from '../types';
import * as userService from '../services/userService';
import { useError } from './ErrorContext';

type AuthStatus = 'loading' | 'anonymous' | 'needs-profile' | 'authenticated';

interface AuthState {
  status: AuthStatus;
  user: StaxioUser | null;
  firebaseUser: FirebaseUser | null;
  error: string | null;
}

interface AuthContextType {
  user: StaxioUser | null;
  loginWithGoogle: () => Promise<void>;
  signUpWithEmail: (email: string, password: string) => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  logout: () => void;
  isLoading: boolean;
  isProfileSetupRequired: boolean;
  error: string | null;
  completeProfileSetup: (firstName: string, lastName: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const initialAuthState: AuthState = {
  status: 'loading',
  user: null,
  firebaseUser: null,
  error: null,
};

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [authState, setAuthState] = useState<AuthState>(initialAuthState);
  const { addError } = useError();

  const handleSetUser = useCallback((profile: UserProfile, firebaseUser: FirebaseUser) => {
    const staxioUser: StaxioUser = {
      uid: profile.uid,
      name: `${profile.firstName} ${profile.lastName}`,
      email: profile.email,
      picture: profile.picture,
      roles: profile.roles || [],
      lastReadTimestamps: profile.lastReadTimestamps || {}
    };
    setAuthState({ status: 'authenticated', user: staxioUser, firebaseUser, error: null });
  }, []);
  
  useEffect(() => {
    if (firebaseInitializationError) {
        setAuthState({ ...initialAuthState, status: 'anonymous', error: firebaseInitializationError });
        return;
    }
    if (!auth || !db) {
        setAuthState({ ...initialAuthState, status: 'anonymous', error: "Firebase services are not available." });
        return;
    }

    let unsubscribeProfile: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (fbUser) => {
        if (unsubscribeProfile) {
            unsubscribeProfile();
            unsubscribeProfile = null;
        }

        if (fbUser) {
            setAuthState(prev => ({ ...prev, status: 'loading', firebaseUser: fbUser, error: null }));
            const userDocRef = doc(db, 'users', fbUser.uid);
            
            unsubscribeProfile = onSnapshot(userDocRef, 
                (docSnap) => {
                    if (docSnap.exists()) {
                        const profile = processDoc(docSnap) as UserProfile;
                        handleSetUser(profile, fbUser);
                    } else {
                        // Profile does not exist, user needs to set one up.
                        setAuthState({ status: 'needs-profile', user: null, firebaseUser: fbUser, error: null });
                    }
                },
                (e) => {
                    console.error("Profile listener error:", e);
                    if (e instanceof Error) addError(e, { from: 'onProfileSnapshot' });
                    // Log out user on critical profile read error
                    firebaseSignOut(auth);
                    setAuthState({
                        status: 'anonymous',
                        user: null,
                        firebaseUser: null,
                        error: 'Could not read your profile from the database.',
                    });
                }
            );

        } else {
            // No Firebase user, signed out.
            setAuthState({ status: 'anonymous', user: null, firebaseUser: null, error: null });
        }
    });

    return () => {
        unsubscribeAuth();
        if (unsubscribeProfile) {
            unsubscribeProfile();
        }
    };
  }, [handleSetUser, addError]);

  const loginWithGoogle = async () => {
    if (!auth) {
        setAuthState(prev => ({...prev, error: "Authentication service is not ready."}));
        return;
    }
    setAuthState(prev => ({...prev, status: 'loading', error: null}));
    const provider = new GoogleAuthProvider();
    try {
        await signInWithPopup(auth, provider);
        // onAuthStateChanged will handle the successful login
    } catch (e: any) {
        console.error("Login with Google failed", e);
        if (e.code === 'auth/popup-closed-by-user') {
            // User closed the popup, this is not an error to display
            setAuthState(prev => ({ ...prev, status: 'anonymous', error: null }));
            return;
        }
        if (e instanceof Error) addError(e, { from: 'loginWithGoogle' });
        setAuthState({
            status: 'anonymous',
            user: null,
            firebaseUser: null,
            error: "Login with Google failed. Please check your connection or browser settings.",
        });
    }
  };

  const signUpWithEmail = async (email: string, password: string) => {
    if (!auth) {
        setAuthState(prev => ({ ...prev, error: "Authentication service is not ready." }));
        return;
    }
    setAuthState(prev => ({ ...prev, status: 'loading', error: null }));
    try {
        await createUserWithEmailAndPassword(auth, email, password);
        // onAuthStateChanged will handle the rest (detect new user, set needs-profile state)
    } catch (e: any) {
        console.error("Sign up failed", e);
        if (e instanceof Error) addError(e, { from: 'signUpWithEmail', email });
        const errorMessage = e.code === 'auth/email-already-in-use' 
            ? 'This email address is already in use.'
            : (e.message || 'Sign up failed. Please try again.');
        setAuthState({
            status: 'anonymous',
            user: null,
            firebaseUser: null,
            error: errorMessage,
        });
    }
  };

  const signInWithEmail = async (email: string, password: string) => {
    if (!auth) {
        setAuthState(prev => ({ ...prev, error: "Authentication service is not ready." }));
        return;
    }
    setAuthState(prev => ({ ...prev, status: 'loading', error: null }));
    try {
        await signInWithEmailAndPassword(auth, email, password);
        // onAuthStateChanged will handle the rest
    } catch (e: any) {
        console.error("Sign in failed", e);
        if (e instanceof Error) addError(e, { from: 'signInWithEmail', email });
        const errorMessage = (e.code === 'auth/invalid-credential' || e.code === 'auth/user-not-found' || e.code === 'auth/wrong-password')
            ? 'Invalid email or password. Please try again.'
            : (e.message || 'Sign in failed. Check your credentials.');
        setAuthState({
            status: 'anonymous',
            user: null,
            firebaseUser: null,
            error: errorMessage,
        });
    }
  };

  const logout = () => {
    if (!auth) return;
    firebaseSignOut(auth).catch(e => {
        console.error("Logout failed", e);
        if (e instanceof Error) addError(e, { from: 'logout' });
    });
    // Clear persisted UI state on logout
    localStorage.removeItem('staxio-ui-state');
  };

  const completeProfileSetup = useCallback(async (firstName: string, lastName: string) => {
    if (authState.status !== 'needs-profile' || !authState.firebaseUser) {
        throw new Error("Not in a valid state to set up profile.");
    }

    setAuthState(prev => ({ ...prev, status: 'loading' }));

    try {
        const newProfileData: Omit<UserProfile, 'roles' | 'lastReadTimestamps'> = {
            uid: authState.firebaseUser.uid,
            firstName,
            lastName,
            email: authState.firebaseUser.email || 'No email provided',
            picture: authState.firebaseUser.photoURL || `https://ui-avatars.com/api/?name=${firstName}+${lastName}&background=random`,
        };
        // Write to the database. The onSnapshot listener will handle the state transition.
        await userService.createUserProfile(newProfileData);

    } catch (e) {
        console.error("Profile setup failed:", e);
        if (e instanceof Error) addError(e, { from: 'completeProfileSetup' });
        // Revert to needs-profile state on failure
        setAuthState(prev => ({
            ...prev,
            status: 'needs-profile',
            error: 'Failed to save profile. Please try again.',
        }));
        throw e;
    }
  }, [authState, addError]);

  const value: AuthContextType = {
    user: authState.user,
    isLoading: authState.status === 'loading',
    isProfileSetupRequired: authState.status === 'needs-profile',
    error: authState.error,
    loginWithGoogle,
    signUpWithEmail,
    signInWithEmail,
    logout,
    completeProfileSetup,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
