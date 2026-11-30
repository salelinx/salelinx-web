// The planner's ?attach= request (components/admin/social/AttachHandoff.tsx):
// a video to take from a Mac. Pure, so it is tested in tests/social-attach.test.ts.

export type AttachRequest = {
  name: string;
  bytes: number | null;
  type: string | null;
  postId: string | null;
};

export type AttachedFile = {
  path: string;
  bytes: number | null;
  type: string | null;
  label: string;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** The ?attach= request from the URL, or null when it is missing or malformed. */
export function attachRequest(params: {
  attach?: string;
  bytes?: string;
  type?: string;
  post?: string;
}): AttachRequest | null {
  const name = params.attach?.trim();
  if (!name || name.length > 120 || !/\.(mp4|mov)$/i.test(name)) return null;
  const bytes = Number(params.bytes);
  const type =
    params.type === "video/mp4" || params.type === "video/quicktime"
      ? params.type
      : /\.mov$/i.test(name)
        ? "video/quicktime"
        : "video/mp4";
  return {
    name,
    bytes: Number.isFinite(bytes) && bytes > 0 ? Math.round(bytes) : null,
    type,
    postId: params.post && UUID.test(params.post) ? params.post : null,
  };
}
