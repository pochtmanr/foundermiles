import { useCallback } from 'react';
import { useAuthStore } from './store';

export const useUser = () => {
	const { user, isReady } = useAuthStore();

	const fetchUser = useCallback(async () => {
		return user;
	}, [user]);

	// Transform Supabase user to app user format
	const appUser = user ? {
		id: user.id,
		email: user.email,
		name: user.user_metadata?.username || user.email?.split('@')[0] || 'Runner',
		avatar_url: user.user_metadata?.avatar_url,
	} : null;

	return appUser;
};

export default useUser;
