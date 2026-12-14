import {auth} from '@/lib/neon/auth-server';
export default auth.middleware({loginUrl:'/login',publicRoutes:['/','/login','/signup','/auth/callback','/api']});
export const config = {matcher:['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)']};
