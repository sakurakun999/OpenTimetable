import { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  getDemoUserEmail,
  isDemoSignedIn,
  signOutDemoAdmin,
  subscribeDemoStore,
} from '../demoStore';

function createDemoUser(): User {
  return {
    id: 'demo-admin-user',
    email: getDemoUserEmail(),
    role: 'authenticated',
    aud: 'authenticated',
    app_metadata: {},
    user_metadata: { name: 'Demo Admin' },
    created_at: '2026-01-01T00:00:00.000Z',
  } as User;
}

export function useAuth() {
  const [signedIn, setSignedIn] = useState(() => isDemoSignedIn());

  useEffect(() => {
    return subscribeDemoStore(() => {
      setSignedIn(isDemoSignedIn());
    });
  }, []);

  const logout = async () => {
    signOutDemoAdmin();
  };

  return {
    user: signedIn ? createDemoUser() : null,
    loading: false,
    logout,
    isConfigured: true,
  };
}
