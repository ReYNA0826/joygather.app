import { supabase } from "@/integrations/supabase/client";
import type { LookupRequest } from "./resolver";

/** Public, read-only RPC allowlist; never joins or starts an auth session. */
export const requestLookup: LookupRequest = async (rpc, code, signal) =>
  await supabase.rpc(rpc, { _code: code }).abortSignal(signal);
