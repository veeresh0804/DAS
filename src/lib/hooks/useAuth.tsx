'use client';
import {createContext,useContext,useState,useEffect,useCallback,useMemo,ReactNode} from 'react';
import {authClient} from '@/lib/neon/auth-client';
import type {StudentUser} from '@/lib/types';
interface AuthUser {id:string;email:string;name?:string}
interface AuthState {
 user:AuthUser|null;profile:StudentUser|null;loading:boolean;
 signInWithGithub:()=>Promise<void>;
 signInWithEmail:(email:string,password:string)=>Promise<string|null>;
 signUp:(email:string,password:string,name:string,leetcodeUsername?:string)=>Promise<string|null>;
 signOut:()=>Promise<void>;refreshProfile:()=>Promise<void>;
}
const AuthContext=createContext<AuthState>({user:null,profile:null,loading:true,signInWithGithub:async()=>{},signInWithEmail:async()=>null,signUp:async()=>null,signOut:async()=>{},refreshProfile:async()=>{}});
async function loadProfile():Promise<StudentUser> {
 const response=await fetch('/api/account/profile',{cache:'no-store'});
 if(!response.ok)throw new Error('Could not load your profile');
 return (await response.json()).profile;
}
export function AuthProvider({children}:{children:ReactNode}) {
 const {data:session,isPending}=authClient.useSession();
 const user=session?.user ?? null;
 const [profile,setProfile]=useState<StudentUser|null>(null);
 const [profileLoading,setProfileLoading]=useState(false);
 useEffect(()=>{
  let active=true;
  setProfile(null);
  if(!user?.id){setProfileLoading(false);return;}
  setProfileLoading(true);
  loadProfile().then(p=>{if(active)setProfile(p);}).catch(()=>{if(active)setProfile(null);}).finally(()=>{if(active)setProfileLoading(false);});
  return()=>{active=false;};
 },[user?.id]);
 const signInWithEmail=useCallback(async(email:string,password:string)=>{
  try{const {error}=await authClient.signIn.email({email,password});return error?.message ?? null;}
  catch{return 'Could not sign in. Please try again.';}
 },[]);
 const signUp=useCallback(async(email:string,password:string,name:string,leetcodeUsername?:string)=>{
  try{
   const {data,error}=await authClient.signUp.email({email,password,name});
   if(error)return error.message ?? 'Could not create account';
   if(data?.user && leetcodeUsername){
    await loadProfile();
    const {client}=await import('@/lib/neon/client');
    const result=await client.from('profiles').update({leetcode_username:leetcodeUsername}).eq('id',data.user.id);
    if(result.error)return 'Account created. You can set your LeetCode username on the Profile page.';
   }
   return null;
  }catch{return 'Could not create account. Please try again.';}
 },[]);
 const signInWithGithub=useCallback(async()=>{
  const {error}=await authClient.signIn.social({provider:'github',callbackURL:'/auth/callback'});
  if(error)throw new Error(error.message ?? 'GitHub sign-in is not configured yet. Use email and password.');
 },[]);
 const signOut=useCallback(async()=>{const {error}=await authClient.signOut();if(error)throw new Error('Could not sign out');setProfile(null);},[]);
 const refreshProfile=useCallback(async()=>{if(user)setProfile(await loadProfile());},[user]);
 const value=useMemo(()=>({user,profile,loading:isPending||profileLoading,signInWithEmail,signInWithGithub,signUp,signOut,refreshProfile}),[user,profile,isPending,profileLoading,signInWithEmail,signInWithGithub,signUp,signOut,refreshProfile]);
 return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export const useAuth=()=>useContext(AuthContext);
