import type { User } from "@supabase/supabase-js";
import type { NextFunction, Request, Response } from "express";

export type AuthedRequest = Request & {
  userId: string;
  userEmail: string;
};

export type VerifyToken = (token: string) => Promise<User | null>;

/** Extract a Bearer token from the Authorization header, or null. */
export const extractBearerToken = (req: Request): string | null => {
  const header = req.headers.authorization ?? "";
  const [scheme, token] = header.split(" ");
  return scheme === "Bearer" && token ? token : null;
};

/**
 * requireAuth middleware (eciperay pattern): validates the Supabase JWT via
 * supabase-js (`auth.getUser`, which verifies against the project's JWKS) and
 * attaches the authenticated user. Authorization for later routes is enforced
 * in server code by scoping every query to `userId` — never by RLS policies.
 */
export const createRequireAuth =
  (verifyToken: VerifyToken) =>
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ error: "Missing authorization token" });
      return;
    }
    let user: User | null;
    try {
      user = await verifyToken(token);
    } catch (error) {
      next(error);
      return;
    }
    if (!user) {
      res.status(401).json({ error: "Invalid or expired token" });
      return;
    }
    const authed = req as AuthedRequest;
    authed.userId = user.id;
    authed.userEmail = user.email ?? "";
    next();
  };
