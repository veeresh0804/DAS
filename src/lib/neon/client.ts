'use client';
import {createClient} from '@neon/neon-js';
import {createTokenProvider} from './token';
// Retrieve the JWT through the same-origin Next.js auth proxy. The SDK's
// session cache can contain an opaque session token; it is not a Data API JWT.
const getToken=createTokenProvider();
export const client=createClient({dataApi:{url:process.env.NEXT_PUBLIC_NEON_DATA_API_URL!,getToken}});
