
import {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from 'react';

import AuthContext from './AuthContext';

import {
  getSession,
  login as loginRequest,
  register as registerRequest,
  logout as logoutRequest,
  subscribeToAuthChanges,
} from '../../api/auth.api';

import { getProfile } from '../../api/profile.api';

export default function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);

  const [authLoading, setAuthLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  const [error, setError] = useState(null);

  const currentUserId = useRef(null);

  useEffect(() => {
    let isMounted = true;
    let receivedAuthEvent = false;

    const applySession = (nextSession) => {
      const updatedSession = nextSession ?? null;
      const nextUserId = updatedSession?.user?.id ?? null;

      if (currentUserId.current !== nextUserId) {
        currentUserId.current = nextUserId;
        setProfile(null);
        setProfileLoading(Boolean(nextUserId));
      }

      setSession(updatedSession);
    };

    const subscription = subscribeToAuthChanges(
      (_event, nextSession) => {
        receivedAuthEvent = true;

        if (!isMounted) return;

        applySession(nextSession);
        setAuthLoading(false);
        setError(null);
      }
    );

    getSession()
      .then((currentSession) => {
        if (!isMounted || receivedAuthEvent) return;

        applySession(currentSession);
      })
      .catch((authError) => {
        if (!isMounted || receivedAuthEvent) return;

        setError(
          authError.message || 'Unable to restore session.'
        );
      })
      .finally(() => {
        if (isMounted && !receivedAuthEvent) {
          setAuthLoading(false);
        }
      });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const userId = session?.user?.id;

    let isActive = true;

    if (!userId) {
      setProfile(null);
      setProfileLoading(false);
      return;
    }

    const loadProfile = async () => {
      setProfileLoading(true);

      try {
        const userProfile = await getProfile(userId);

        if (isActive) {
          setProfile(userProfile);
          setError(null);
        }
      } catch (profileError) {
        if (isActive) {
          setProfile(null);
          setError(
            profileError.message || 'Unable to load profile.'
          );
        }
      } finally {
        if (isActive) {
          setProfileLoading(false);
        }
      }
    };

    loadProfile();

    return () => {
      isActive = false;
    };
  }, [session?.user?.id]);

  const login = useCallback(async (credentials) => {
    setError(null);

    try {
      return await loginRequest(credentials);
    } catch (authError) {
      setError(authError.message || 'Login failed.');
      throw authError;
    }
  }, []);

  const register = useCallback(async (userData) => {
    setError(null);

    try {
      return await registerRequest(userData);
    } catch (authError) {
      setError(authError.message || 'Registration failed.');
      throw authError;
    }
  }, []);

  const logout = useCallback(async () => {
    setError(null);

    try {
      await logoutRequest();
    } catch (authError) {
      setError(authError.message || 'Logout failed.');
      throw authError;
    }
  }, []);

  // Refresh profile information
  const refreshProfile = useCallback(async () => {
    const userId = session?.user?.id;

    if (!userId) return null;

    setProfileLoading(true);
    setError(null);

    try {
      const userProfile = await getProfile(userId);

      setProfile(userProfile);

      return userProfile;
    } catch (profileError) {
      setError(
        profileError.message || 'Unable to refresh profile.'
      );

      throw profileError;
    } finally {
      setProfileLoading(false);
    }
  }, [session?.user?.id]);

  // Values shared with the application
  const value = useMemo(() => ({
    session,
    user: session?.user ?? null,
    profile,
    role: profile?.role ?? null,

    loading: authLoading || profileLoading,
    error,

    isAuthenticated: Boolean(session?.user),

    login,
    register,
    logout,
    refreshProfile,
  }), [
    session,
    profile,
    authLoading,
    profileLoading,
    error,
    login,
    register,
    logout,
    refreshProfile,
  ]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
