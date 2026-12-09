import { useState } from "react";
import type { AuthActionResult } from "@emindray/client";

/**
 * Shared submit plumbing for the web auth views (#149 T2): runs one
 * auth action with the loading/error state every auth form carries,
 * and invokes onSuccess only when the action reports no error. The
 * native screens keep their own inline handlers; this hook is the
 * web host's composition of the same contract.
 */
export function useAuthAction(onSuccess?: () => void): {
  loading: boolean;
  error: string | null;
  run: (action: () => Promise<AuthActionResult>) => void;
} {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = (action: () => Promise<AuthActionResult>): void => {
    setLoading(true);
    setError(null);
    action().then(
      (result) => {
        setLoading(false);
        if (result.error) {
          setError(result.error);
        } else {
          onSuccess?.();
        }
      },
      () => {
        setLoading(false);
        setError("Something went wrong. Try again.");
      },
    );
  };

  return { loading, error, run };
}
