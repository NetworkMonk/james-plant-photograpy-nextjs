import { NextRequest, NextResponse } from 'next/server';

export function middleware(request: NextRequest) {
  // In local dev, skip auth so admin is accessible without Cloudflare Access
  if (process.env.NODE_ENV === 'development') {
    return NextResponse.next();
  }

  // Cloudflare Access injects CF_Authorization cookie after validating the JWT.
  // The Access policy itself blocks unauthenticated requests before they reach
  // the app — this check is defence-in-depth for direct origin access.
  const cfAuth = request.cookies.get('CF_Authorization');
  if (!cfAuth?.value) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/api/admin/:path*'],
};
