import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/neon/server';
import { sql } from '@/lib/neon/database';
import { leetcodeVerify } from '@/lib/services/leetcodeVerify';

// Puppeteer needs the Node.js runtime (not Edge) and time to scrape.
export const runtime = 'nodejs';
export const maxDuration = 60;

interface VerifyResponse {
  success: boolean;
  verified: boolean;
  status?: string;
  problemName?: string;
  language?: string;
  submittedAt?: string;
  error?: string;
}

export async function POST(request: NextRequest) {
  try {
    // 1) Authenticate the caller (session cookie -> Supabase user).
    const client = await createClient();
    const {
      data: { user },
    } = await client.auth.getUser();
    if (!user) {
      return NextResponse.json<VerifyResponse>(
        { success: false, verified: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // 2) Rate limit per user.
    const { data: allowed, error: limitError } = await client.rpc('claim_verification');
    if (limitError) return NextResponse.json<VerifyResponse>({success:false,verified:false,error:'Verification temporarily unavailable'}, {status:503});
    if (!allowed) {
      return NextResponse.json<VerifyResponse>(
        { success: false, verified: false, error: 'Too many requests. Please wait a minute and try again.' },
        { status: 429 }
      );
    }

    // 3) Parse and validate the body.
    const body = await request.json().catch(() => null);
    const submissionUrl = body?.submissionUrl;
    const problemId = body?.problemId;
    // dayId is accepted but optional; progress is keyed by (user_id, problem_id).
    if (typeof submissionUrl !== 'string' || typeof problemId !== 'string' || !submissionUrl || !problemId) {
      return NextResponse.json<VerifyResponse>(
        { success: false, verified: false, error: 'Missing or invalid submissionUrl or problemId' },
        { status: 400 }
      );
    }

    // Account links must be set by a trusted account-linking process, never editable profile metadata.
    const profiles = await sql.query('select verified_leetcode_username from public.profiles where id=$1',[user.id]);
    const linkedUsername = profiles[0]?.verified_leetcode_username;
    if (typeof linkedUsername !== 'string' || !linkedUsername) return NextResponse.json<VerifyResponse>(
      {success:false, verified:false, error:'Automatic verification requires a verified LeetCode account link. You can save manually.'}, {status:422});
    if (!/^leetcode:[a-z0-9-]{1,200}$/.test(problemId)) return NextResponse.json<VerifyResponse>(
      {success:false, verified:false, error:'Invalid problem identifier'}, {status:400});
    // 4) Scrape LeetCode.
    const result = await leetcodeVerify(submissionUrl);

    // 5) Handle scrape failures.
    if (!result.success) {
      switch (result.error) {
        case 'SESSION_EXPIRED':
          console.error(
            '[api/verify] LeetCode session expired or invalid. ' +
              'Refresh LEETCODE_SESSION / LEETCODE_CSRF in the environment.'
          );
          return NextResponse.json<VerifyResponse>(
            { success: false, verified: false, error: 'Verification service needs reconfiguration' },
            { status: 503 }
          );
        case 'INVALID_URL':
          return NextResponse.json<VerifyResponse>(
            { success: false, verified: false, error: 'Invalid LeetCode submission URL' },
            { status: 400 }
          );
        case 'TIMEOUT':
          return NextResponse.json<VerifyResponse>(
            { success: false, verified: false, error: 'Verification timed out. Please try again.' },
            { status: 504 }
          );
        case 'PARSE_ERROR':
        default:
          return NextResponse.json<VerifyResponse>(
            { success: false, verified: false, error: 'Could not read the submission. Mark manually instead.' },
            { status: 502 }
          );
      }
    }

    // 6) Scrape succeeded but the verdict is not Accepted — NOT an error.
    //    Return the real status with HTTP 200 and leave progress untouched.
    if (result.status !== 'Accepted') {
      return NextResponse.json<VerifyResponse>(
        {
          success: true,
          verified: false,
          status: result.status,
          problemName: result.problemName,
          language: result.language,
          submittedAt: result.submittedAt,
        },
        { status: 200 }
      );
    }

    if (result.problemSlug !== problemId.slice(9) || result.submittedBy?.toLowerCase() !== linkedUsername.toLowerCase()) {
      return NextResponse.json<VerifyResponse>({success:false, verified:false, error:'Submission does not match the problem and linked account'}, {status:422});
    }
    // 7) Accepted -> persist as verified using the service-role client.
    let dbError: {message:string}|null = null;
    try {
      await sql.query("insert into public.user_progress(user_id,problem_id,status,verification,submission_url,solved_at) values($1,$2,'solved','verified',$3,now()) on conflict(user_id,problem_id) do update set status='solved',verification='verified',submission_url=excluded.submission_url,solved_at=excluded.solved_at",[user.id,problemId,submissionUrl]);
    }catch(error){dbError={message:error instanceof Error?error.message:'Database error'};}

    if (dbError) {
      console.error('[api/verify] Failed to save verified progress:', dbError.message);
      return NextResponse.json<VerifyResponse>(
        { success: true, verified: false, status: result.status, error: 'Verified, but saving failed. Please try again.' },
        { status: 500 }
      );
    }

    return NextResponse.json<VerifyResponse>(
      {
        success: true,
        verified: true,
        status: result.status,
        problemName: result.problemName,
        language: result.language,
        submittedAt: result.submittedAt,
      },
      { status: 200 }
    );
  } catch (err) {
    console.error('[api/verify] Unexpected error:', err instanceof Error ? err.message : err);
    return NextResponse.json<VerifyResponse>(
      { success: false, verified: false, error: 'Verification failed. Mark manually instead.' },
      { status: 500 }
    );
  }
}
