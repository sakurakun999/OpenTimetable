export interface Env {
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
  ADMIN_API_KEY?: string;
  ASSETS: {
    fetch: (request: Request) => Promise<Response>;
  };
}

export interface RateLimitInfo {
  tokens: number;
  lastRefill: number;
}
