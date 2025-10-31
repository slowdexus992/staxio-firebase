
import React, { createContext, useState, useContext, ReactNode, useCallback, useEffect } from 'react';
import { type ReconciliationSessionState, type ChatRoom, type ExtractedProduct } from '../types';

type ViewState = 'shipmentList' | 'barcodeScanner' | 'multiScan' | 'scanToAdd' | 'invoiceReconciliation';
export type MainView = 'dashboard' | 'productStaging' | 'list' | 'map' | 'entryExit' | 'search' | 'admin' | 'invoices' | 'reports' | 'settings' | 'messages' | 'linkUpc';

interface UIContextState {
  view: ViewState;
  mainView: MainView;
  isSideNavCollapsed: boolean;
  viewState: { 
    [key: string]: any;
    productStaging?: { stagedProducts: ExtractedProduct[] };
  };
  highlightedLocation: string | null;

  // Data for views
  activeInvoice: any | null; // Kept for reconciliation flow trigger
  reconciliationSession: ReconciliationSessionState | null;
  sessionToResume: ReconciliationSessionState | null;
  activeChatRoom: ChatRoom | null;
}

const initialUIState: UIContextState = {
  view: 'shipmentList',
  mainView: 'dashboard',
  isSideNavCollapsed: false,
  viewState: {},
  highlightedLocation: null,
  activeInvoice: null,
  reconciliationSession: null,
  sessionToResume: null,
  activeChatRoom: null,
};

const UI_STATE_STORAGE_KEY = 'staxio-ui-state';

interface UIContextType extends UIContextState {
  setView: (view: ViewState) => void;
  setMainView: (view: MainView, state?: any) => void;
  toggleSideNav: () => void;
  setUIState: (newState: Partial<UIContextState> | ((prevState: UIContextState) => Partial<UIContextState>)) => void;
}

const UIContext = createContext<UIContextType | undefined>(undefined);

export const UIProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, setState] = useState<UIContextState>(() => {
    try {
      const savedStateJSON = localStorage.getItem(UI_STATE_STORAGE_KEY);
      if (savedStateJSON) {
        const savedState = JSON.parse(savedStateJSON);
        // Only restore view-related properties to avoid stale data issues
        return {
          ...initialUIState,
          mainView: savedState.mainView || initialUIState.mainView,
          view: savedState.view || initialUIState.view,
          isSideNavCollapsed: savedState.isSideNavCollapsed ?? initialUIState.isSideNavCollapsed,
        };
      }
    } catch (error) {
      console.error("Failed to load UI state from localStorage:", error);
      localStorage.removeItem(UI_STATE_STORAGE_KEY);
    }
    return initialUIState;
  });

  useEffect(() => {
    try {
      const stateToSave = {
        mainView: state.mainView,
        view: state.view,
        isSideNavCollapsed: state.isSideNavCollapsed,
      };
      localStorage.setItem(UI_STATE_STORAGE_KEY, JSON.stringify(stateToSave));
    } catch (error) {
      console.error("Failed to save UI state to localStorage:", error);
    }
  }, [state.mainView, state.view, state.isSideNavCollapsed]);


  const setUIState = useCallback((newState: Partial<UIContextState> | ((prevState: UIContextState) => Partial<UIContextState>)) => {
    setState(prevState => {
        const updates = typeof newState === 'function' ? newState(prevState) : newState;
        return { ...prevState, ...updates };
    });
  }, []);

  useEffect(() => {
    try {
        if (state.reconciliationSession) {
            localStorage.setItem('staxio-reconciliation-session', JSON.stringify(state.reconciliationSession));
        } else {
            // This is handled in App.tsx now, but as a safeguard:
            const savedSession = localStorage.getItem('staxio-reconciliation-session');
            if (savedSession) {
                 localStorage.removeItem('staxio-reconciliation-session');
            }
        }
    } catch (error) {
        console.error("Failed to persist reconciliation session:", error);
    }
  }, [state.reconciliationSession]);

  const setView = (view: ViewState) => setUIState({ view });
  
  const setMainView = (mainView: MainView, viewInitState: any = null) => {
    setUIState(prev => ({ 
        ...prev,
        mainView, 
        view: 'shipmentList',
        viewState: {
            ...prev.viewState,
            [mainView]: viewInitState
        }
    }));
  };

  const toggleSideNav = () => {
    setUIState(prevState => ({ isSideNavCollapsed: !prevState.isSideNavCollapsed }));
  }

  const value: UIContextType = {
    ...state,
    setView,
    setMainView,
    toggleSideNav,
    setUIState,
  };

  return <UIContext.Provider value={value}>{children}</UIContext.Provider>;
};

export const useUI = (): UIContextType => {
  const context = useContext(UIContext);
  if (context === undefined) {
    throw new Error('useUI must be used within a UIProvider');
  }
  return context;
};
