
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const sessionCookie = request.cookies.get('__session');

  // Define public paths that don't require authentication
  const publicPaths = ['/login', '/signup', '/forgot-password'];

  // If the path is public, let the request through
  if (publicPaths.some((path) => pathname.startsWith(path))) {
    return NextResponse.next();
  }

  // If trying to access a protected route without a session, redirect to login
  if (!sessionCookie) {
    const loginUrl = new URL('/login', request.url);
    return NextResponse.redirect(loginUrl);
  }

  // If the user is authenticated, let them proceed
  return NextResponse.next();
}

export const config = {
  // Matcher to exclude static files and API routes, but include everything else
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
