import { useEffect, useState } from "react";
import { useEnvironment } from "../../services/context.tsx";

const HYDRATE_SETTLE_MS = 1_500;

/** Stop showing placeholders if this document's availability takes too long.
 * Keep observing it so a late answer can still open the form. */
export function useFormSettled(docId: string, waiting: boolean): boolean {
  const { schedule } = useEnvironment();
  const [settledDoc, setSettledDoc] = useState<string | null>(null);
  useEffect(() => {
    setSettledDoc(null);
    if (!waiting) return undefined;
    return schedule(() => setSettledDoc(docId), HYDRATE_SETTLE_MS);
  }, [docId, waiting, schedule]);
  return settledDoc === docId;
}
