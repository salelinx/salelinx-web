import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { loadTrialStatus } from "@/lib/trial-status";

type Fake = {
  email?: string | null;
  statuses?: string[];
  trialled?: boolean;
  rpcError?: boolean;
};

function client({ email = "a@example.com", statuses = [], trialled = false, rpcError = false }: Fake) {
  const from = vi.fn(() => ({
    select: () => ({
      eq: async () => ({ data: statuses.map((status) => ({ status })), count: statuses.length }),
    }),
  }));
  const supabase = {
    auth: { getUser: async () => ({ data: { user: email === null ? null : { id: "u", email } } }) },
    from,
    rpc: async () => (rpcError ? { data: null, error: { message: "x" } } : { data: trialled, error: null }),
  };
  return { supabase: supabase as unknown as SupabaseClient, from };
}

describe("loadTrialStatus", () => {
  it("offers a signed-out visitor the trial without querying anything", async () => {
    const { supabase, from } = client({ email: null });
    expect(await loadTrialStatus(supabase)).toEqual({ eligible: true, trialing: false });
    expect(from).not.toHaveBeenCalled();
  });

  it.each<[string, Fake, { eligible: boolean; trialing: boolean }]>([
    ["a new account", {}, { eligible: true, trialing: false }],
    ["someone mid-trial", { statuses: ["trialing"] }, { eligible: false, trialing: true }],
    ["a past customer", { statuses: ["canceled"] }, { eligible: false, trialing: false }],
    ["a disposable email", { email: "a@mailinator.com" }, { eligible: false, trialing: false }],
    ["a linked shop that has trialled", { trialled: true }, { eligible: false, trialing: false }],
    ["a failed shop check", { rpcError: true }, { eligible: true, trialing: false }],
  ])("handles %s", async (_name, fake, expected) => {
    expect(await loadTrialStatus(client(fake).supabase)).toEqual(expected);
  });
});
