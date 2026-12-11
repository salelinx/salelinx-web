import { NextResponse, type NextRequest } from "next/server";

// iOS names the first site a sign-in sheet opens, so the phone starts Google sign-in here.
export function GET(request: NextRequest) {
  const to = request.nextUrl.searchParams.get("to") ?? "";
  if (!to.startsWith(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/authorize?`)) {
    return new Response(null, { status: 400 });
  }
  return NextResponse.redirect(to);
}
