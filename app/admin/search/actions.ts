"use server";

import { createServerClient } from "@/lib/supabase/server";

// No revalidatePath: it would throw away the day's cached Google checks.
export async function setIndexRequested(
  url: string,
  requested: boolean,
): Promise<{ error?: string }> {
  const supabase = await createServerClient();
  const table = supabase.from("index_requests");
  const { error } = requested
    ? await table.upsert({ url, requested_at: new Date().toISOString() })
    : await table.delete().eq("url", url);
  return { error: error?.message };
}
