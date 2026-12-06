// The row must not lead the store: the extension's stale-install banner reads it.
import { createClient } from "jsr:@supabase/supabase-js@2";
import { newer } from "./version.ts";

const UPDATE_URL =
  "https://clients2.google.com/service/update2/crx?response=updatecheck&acceptformat=crx3&prodversion=140.0&x=id%3Doichfmfogobecihmhlgkfcfbdceomenj%26uc";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

Deno.serve(async () => {
  const xml = await (await fetch(UPDATE_URL)).text();
  const live = xml.match(/<updatecheck[^>]*\sversion="([\d.]+)"/)?.[1];
  if (!live) {
    return Response.json({ error: "no version in store reply" }, {
      status: 502,
    });
  }

  const { data, error } = await supabase.from("release_notes").select(
    "version",
  );
  if (error) return Response.json({ error: error.message }, { status: 500 });
  if (!data.every((r) => newer(live, r.version))) {
    return Response.json({ live, added: false });
  }

  const { error: insertError } = await supabase
    .from("release_notes")
    .insert({ version: live, notes: [], is_critical: true });
  if (insertError) {
    return Response.json({ error: insertError.message }, { status: 500 });
  }
  return Response.json({ live, added: true });
});
