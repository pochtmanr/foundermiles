import { create } from 'zustand';
import { supabase } from '../../lib/supabase';

/**
 * This store manages the authentication state of the application.
 */
export const useAuthStore = create((set, get) => ({
  isReady: false,
  user: null,
  session: null,

  setUser: (user) => set({ user }),
  setSession: (session) => set({ session, user: session?.user || null }),

  initialize: async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      set({
        session,
        user: session?.user || null,
        isReady: true
      });

      // Sync avatar for existing session on app start
      if (session?.user) {
        const avatarUrl = session.user.user_metadata?.avatar_url;
        const username = session.user.user_metadata?.full_name ||
                        session.user.user_metadata?.name ||
                        session.user.user_metadata?.username;

        if (avatarUrl || username) {
          const updates = {};
          if (avatarUrl) updates.avatar_url = avatarUrl;
          if (username) updates.username = username;

          supabase
            .from('profiles')
            .update(updates)
            .eq('id', session.user.id)
            .then(() => {})
            .catch((error) => console.error('Error syncing profile on init:', error));
        }
      }

      // Listen for auth changes
      supabase.auth.onAuthStateChange(async (event, session) => {
        set({
          session,
          user: session?.user || null
        });

        // Sync avatar_url from OAuth provider to profiles table
        if (session?.user && (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED')) {
          const avatarUrl = session.user.user_metadata?.avatar_url;
          const username = session.user.user_metadata?.full_name ||
                          session.user.user_metadata?.name ||
                          session.user.user_metadata?.username;

          if (avatarUrl || username) {
            try {
              const updates = {};
              if (avatarUrl) updates.avatar_url = avatarUrl;
              if (username) updates.username = username;

              await supabase
                .from('profiles')
                .update(updates)
                .eq('id', session.user.id);
            } catch (error) {
              console.error('Error syncing profile:', error);
            }
          }
        }
      });
    } catch (error) {
      console.error('Auth initialization error:', error);
      set({ isReady: true });
    }
  },

  signOut: async () => {
    await supabase.auth.signOut();
    set({ user: null, session: null });
  },

  refreshUser: async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        set({ user });
      }
    } catch (error) {
      console.error('Error refreshing user:', error);
    }
  },

  // Legacy compatibility
  auth: null,
  setAuth: (auth) => {
    if (auth) {
      set({ auth, user: auth });
    } else {
      set({ auth: null, user: null, session: null });
    }
  },
}));

/**
 * This store manages the state of the authentication modal.
 */
export const useAuthModal = create((set) => ({
  isOpen: false,
  mode: 'signup',
  open: (options) => {
    console.log("[AuthModal Store] Opening modal with mode:", options?.mode || 'signup');
    set({ isOpen: true, mode: options?.mode || 'signup' });
  },
  close: () => {
    console.log("[AuthModal Store] Closing modal");
    set({ isOpen: false });
  },
}));