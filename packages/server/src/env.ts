export type ServerEnv = {
  databaseUrl: string;
  supabaseUrl: string;
  supabaseSecretKey: string;
  supabaseAnonKey: string | undefined;
  port: number;
  host: string;
};

const REQUIRED = ["DATABASE_URL", "SUPABASE_URL", "SUPABASE_SECRET_KEY"] as const;

/** Parse and validate server configuration; fails clearly listing every missing required variable. */
export const parseEnv = (source: Record<string, string | undefined> = process.env): ServerEnv => {
  const missing = REQUIRED.filter((name) => !source[name]);
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }
  const port = Number(source["PORT"] ?? 8080);
  if (!Number.isInteger(port) || port <= 0) {
    throw new Error("PORT must be a positive integer");
  }
  return {
    databaseUrl: source["DATABASE_URL"] as string,
    supabaseUrl: source["SUPABASE_URL"] as string,
    supabaseSecretKey: source["SUPABASE_SECRET_KEY"] as string,
    supabaseAnonKey: source["SUPABASE_ANON_KEY"],
    port,
    host: source["HOST"] ?? "0.0.0.0",
  };
};
