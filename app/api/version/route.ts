// The commit this deployment was built from. After asking Vercel to publish salelinx.com, the
// deploy workflow polls this until it names the release's commit, so a publish that never
// happened shows up as a failed run (docs/ENVIRONMENTS.md). The repo is public, so the commit
// tells no one anything new.

import { NextResponse } from 'next/server';

// Read once, when the deployment is built: the answer cannot change until the next one.
export const dynamic = 'force-static';

export function GET() {
  return NextResponse.json({ commit: process.env.VERCEL_GIT_COMMIT_SHA ?? null });
}
