import { router } from 'expo-router';
import { useCallback, useEffect } from 'react';
import { useAuthModal, useAuthStore } from './store';

/**
 * This hook provides authentication functionality.
 */
export const useAuth = () => {
  const { isReady, user, session, initialize, signOut: storeSignOut, setAuth } = useAuthStore();
  const { isOpen, close, open } = useAuthModal();

  const initiate = useCallback(() => {
    initialize();
  }, [initialize]);

  const signIn = useCallback(() => {
    open({ mode: 'signin' });
  }, [open]);

  const signUp = useCallback(() => {
    open({ mode: 'signup' });
  }, [open]);

  const signOut = useCallback(async () => {
    await storeSignOut();
    close();
  }, [storeSignOut, close]);

  return {
    isReady,
    isAuthenticated: isReady ? !!user : null,
    user,
    session,
    signIn,
    signOut,
    signUp,
    initiate,
    // Legacy compatibility
    auth: user,
    setAuth,
  };
};

/**
 * This hook will automatically open the authentication modal if the user is not authenticated.
 */
export const useRequireAuth = (options) => {
  const { isAuthenticated, isReady } = useAuth();
  const { open } = useAuthModal();

  useEffect(() => {
    if (!isAuthenticated && isReady) {
      open({ mode: options?.mode });
    }
  }, [isAuthenticated, open, options?.mode, isReady]);
};

export default useAuth;