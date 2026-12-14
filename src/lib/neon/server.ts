import 'server-only';
import { createClient as createDataClient } from '@neon/neon-js';
import { auth } from './auth-server';
import { ensureProfile } from './database';
export async function createClient() {
  const {data:session,error} = await auth.getSession();
  const user = error ? null : session?.user ?? null;
  if(user) await ensureProfile(user);
  const db = createDataClient({dataApi:{url:process.env.NEON_DATA_API_URL!,getToken:async()=>{
    if(!user) return null;
    // The SDK exposes configured plugin endpoints at runtime with an unknown index type.
    const token = auth.token as () => Promise<{data:{token:string}|null;error:unknown}>;
    const result = await token();
    if(result.error) throw new Error('Session token unavailable');
    return result.data?.token ?? null;
  }}});
  return Object.assign(db,{auth:{getUser:async()=>({data:{user}})}});
}
