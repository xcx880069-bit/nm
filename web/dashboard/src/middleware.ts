import { NextRequest, NextResponse } from 'next/server';

const PUBLIC_PATHS = ['/login', '/api/auth/set-token'];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow public paths
  if (PUBLIC_PATHS.some((path) => pathname.startsWith(path))) {
    return NextResponse.next();
  }

  // Allow Next.js static assets
  if (pathname.startsWith('/_next') || pathname.startsWith('/favicon') || pathname === '/robots.txt') {
    return NextResponse.next();
  }

  // Allow static file extensions
  const STATIC_EXTENSIONS = ['.js', '.css', '.png', '.jpg', '.jpeg', '.svg', '.ico', '.woff', '.woff2', '.webp'];
  if (STATIC_EXTENSIONS.some(ext => pathname.endsWith(ext))) {
    return NextResponse.next();
  }

  const token = request.cookies.get('hoxbox_token')?.value;
  if (!token) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Verify JWT structure and expiry (basic validation)
  try {
    const parts = token.split('.');
    if (parts.length !== 3) throw new Error('Invalid JWT structure');
    
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString());
    if (!payload.exp || payload.exp * 1000 < Date.now()) {
      throw new Error('Token expired');
    }
    if (!payload.sub || !payload.role) {
      throw new Error('Token missing required claims');
    }
  } catch {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    const response = NextResponse.redirect(loginUrl);
    response.cookies.set('hoxbox_token', '', { maxAge: 0, path: '/' });
    return response;
  }

  // Redirect authenticated users away from login
  if (pathname === '/login' || pathname === '/login/') {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
