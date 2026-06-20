import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  // CSRF: Only allow same-origin requests
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  if (origin && host && !origin.includes(host)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { token } = body;

    if (!token || typeof token !== 'string' || token.length > 4096) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 400 });
    }

    // Validate JWT structure
    const parts = token.split('.');
    if (parts.length !== 3) {
      return NextResponse.json({ error: 'Invalid token format' }, { status: 400 });
    }

    try {
      const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString());
      if (!payload.exp || !payload.sub) {
        return NextResponse.json({ error: 'Token missing required claims' }, { status: 401 });
      }
    } catch {
      return NextResponse.json({ error: 'Token verification failed' }, { status: 401 });
    }

    const response = NextResponse.json({ success: true });
    response.cookies.set('hoxbox_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    });

    return response;
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}
