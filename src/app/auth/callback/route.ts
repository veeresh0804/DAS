import {NextRequest,NextResponse} from 'next/server';
import {auth} from '@/lib/neon/auth-server';
import {safeRedirectPath} from '@/lib/utils/validation';
export async function GET(request:NextRequest) {
  const {data} = await auth.getSession();
  return NextResponse.redirect(new URL(data?.user ? safeRedirectPath(request.nextUrl.searchParams.get('next')) : '/login',request.url));
}
