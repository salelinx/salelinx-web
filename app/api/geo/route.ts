import { NextResponse, type NextRequest } from 'next/server';
import { needsConsent } from '@/lib/signup-source';

export function GET(request: NextRequest) {
  const country =
    request.headers.get('x-vercel-ip-country') ??
    (process.env.NODE_ENV === 'development' ? request.nextUrl.searchParams.get('country') : null);
  return NextResponse.json(
    { automatic: !needsConsent(country), country },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}
