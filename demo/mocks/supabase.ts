import { getDemoUserEmail, isDemoSignedIn, signInDemoAdmin, signOutDemoAdmin } from '../demoStore';

export const isSupabaseConfigured = true;

function buildDemoUser() {
  return {
    id: 'demo-admin-user',
    email: getDemoUserEmail(),
    role: 'authenticated',
    aud: 'authenticated',
    app_metadata: {},
    user_metadata: { name: 'Demo Admin' },
    created_at: '2026-01-01T00:00:00.000Z',
  };
}

export const supabase = {
  auth: {
    async getSession() {
      return {
        data: {
          session: isDemoSignedIn() ? { user: buildDemoUser() } : null,
        },
        error: null,
      };
    },
    onAuthStateChange() {
      return {
        data: {
          subscription: {
            unsubscribe() {},
          },
        },
      };
    },
    async signInWithPassword({ email }: { email: string; password: string }) {
      signInDemoAdmin(email);
      return {
        data: { user: buildDemoUser(), session: { user: buildDemoUser() } },
        error: null,
      };
    },
    async signOut() {
      signOutDemoAdmin();
      return { error: null };
    },
  },
};
