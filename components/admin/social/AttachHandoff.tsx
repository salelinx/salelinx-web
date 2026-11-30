"use client";

// The planner's hand-off for a video that lives on a Mac rather than in this
// browser: /admin/marketing/planner?attach=<file name>&bytes=<size>[&post=<id>].
// The page signs one upload link into the social-media bucket with the
// admin's session (Storage's createSignedUploadUrl, 2 hours, one path) and
// shows it on this panel as data-upload-url. Whatever holds the file (the ad
// tools' bridge on the Mac) PUTs it there; nothing else is needed, because the
// link carries its own token. The panel watches the bucket and, once the file
// is there, the planner opens the editor with it as a fresh upload, so closing
// without saving deletes it like any other unsaved upload. The browser never
// reads the file and the CSP is unchanged. See docs/SOCIAL.md "Attach from a Mac".

import { useEffect, useRef, useState } from "react";
import { createBrowserClient } from "@/lib/supabase/client";
import { BUCKET, megabytes, uploadPath } from "./client";
import { IconX } from "./icons";
import type { AttachedFile, AttachRequest } from "@/lib/social/attach";

export type { AttachedFile, AttachRequest } from "@/lib/social/attach";
export { attachRequest } from "@/lib/social/attach";

// Storage's signed upload links last 2 hours; stop watching when this one does.
const WATCH_MS = 2 * 60 * 60 * 1000;
const POLL_MS = 3000;

export function AttachHandoff({
  request,
  onReady,
  onCancel,
}: {
  request: AttachRequest;
  onReady: (file: AttachedFile) => void;
  onCancel: () => void;
}) {
  const [path] = useState(() => uploadPath("videos", request.name));
  const [link, setLink] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const done = useRef(false);

  useEffect(() => {
    let live = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const supabase = createBrowserClient();
    const slash = path.indexOf("/");
    const folder = path.slice(0, slash);
    const file = path.slice(slash + 1);
    const started = Date.now();

    async function watch() {
      if (!live || done.current) return;
      const { data } = await supabase.storage
        .from(BUCKET)
        .list(folder, { search: file, limit: 5 });
      const hit = data?.find((f) => f.name === file);
      if (hit && live) {
        done.current = true;
        const meta = (hit.metadata ?? {}) as { size?: number; mimetype?: string };
        onReady({
          path: path,
          bytes: meta.size ?? request.bytes,
          type: meta.mimetype ?? request.type,
          label: request.name,
        });
        return;
      }
      if (Date.now() - started > WATCH_MS) {
        setError("Nothing arrived before the upload link ran out. Open the link again to retry.");
        return;
      }
      timer = setTimeout(watch, POLL_MS);
    }

    void supabase.storage
      .from(BUCKET)
      .createSignedUploadUrl(path)
      .then(({ data, error: err }) => {
        if (!live) return;
        if (err || !data) {
          setError(`Couldn't make an upload link: ${err?.message ?? "no link"}`);
          return;
        }
        setLink(data.signedUrl);
        void watch();
      });

    return () => {
      live = false;
      if (timer) clearTimeout(timer);
    };
    // One link per panel: the request does not change while it is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      role="status"
      data-attach-handoff=""
      data-upload-url={link ?? undefined}
      data-upload-path={link ? path : undefined}
      className="fixed bottom-5 right-5 z-40 w-80 rounded-xl border border-zinc-200 bg-white p-4 text-sm shadow-lg"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium text-zinc-900">
            {error ? "Attach stopped" : "Waiting for the video"}
          </p>
          <p className="mt-0.5 truncate text-zinc-500" title={request.name}>
            {request.name}
            {request.bytes ? ` (${megabytes(request.bytes)})` : ""}
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
          aria-label="Cancel attaching"
        >
          <IconX />
        </button>
      </div>
      <p className={`mt-2 text-xs ${error ? "text-red-600" : "text-zinc-500"}`}>
        {error ??
          (link
            ? "The upload link is ready. The editor opens as soon as the file lands."
            : "Making a one-time upload link...")}
      </p>
    </div>
  );
}
