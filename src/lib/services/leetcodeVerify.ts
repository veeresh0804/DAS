// This file must only be imported in API routes (server-side)
//
// LeetCode submission verification via Puppeteer.
//
// It logs in using cookies from the environment (a single LeetCode account),
// opens a submission-detail URL, and scrapes the submission result.
//
// IMPORTANT LIMITATION: because it authenticates as ONE fixed account
// (LEETCODE_SESSION / LEETCODE_CSRF), it can only read submissions that
// belong to that account. A submission URL from a different LeetCode user
// will render as "not found" / redirect, not as that user's result.
//
// DEPLOYMENT NOTE: full `puppeteer` bundles Chromium (~150MB+), which exceeds
// most serverless function size limits (e.g. Vercel). For production you will
// likely need `puppeteer-core` + `@sparticuz/chromium`. Local/self-hosted Node
// works with plain `puppeteer` and the launch args below.

import type { Browser } from 'puppeteer';

async function launchPuppeteerBrowser(): Promise<Browser> {
  const isProduction = process.env.VERCEL || process.env.NODE_ENV === 'production';
  
  if (isProduction) {
    // Vercel / production: use chromium-only Puppeteer (lighter)
    try {
      // Try to import puppeteer-core first (for Vercel)
      const puppeteerCoreModule = await import('puppeteer-core');
      const puppeteerCore = puppeteerCoreModule.default || puppeteerCoreModule;
      
      // Try to import @sparticuz/chromium
      let chromiumArgs: string[] = [];
      let executablePath: string | undefined;
      try {
        const ChromiumModule = await import('@sparticuz/chromium');
        const Chromium = ChromiumModule.default || ChromiumModule;
        chromiumArgs = Chromium.args;
        executablePath = await Chromium.executablePath();
      } catch (chromiumError) {
        console.error('Failed to import @sparticuz/chromium, falling back to full puppeteer:', chromiumError);
      }
      
      // Launch with Chromium arguments if available
      return await puppeteerCore.launch({
        executablePath,
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox', ...chromiumArgs],
      });
    } catch (coreError) {
      console.error('Failed to import puppeteer-core, falling back to full puppeteer:', coreError);
      // Continue to fallback below
    }
    
    // Fallback to regular puppeteer
  }
  
  // Local / development or fallback: use full puppeteer with system Chromium
  const puppeteerModule = await import('puppeteer');
  const puppeteer = puppeteerModule.default || puppeteerModule;
  return await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
}

/** Result of a verification attempt. `success` means we scraped a page and
 *  read a submission status — NOT that the submission was Accepted. */
export interface LeetCodeVerifyResult {
  success: boolean;
  /** Numeric submission id extracted from the URL (always present when the URL was valid). */
  submissionId: string;
  /** Verdict text as shown by LeetCode, e.g. "Accepted", "Wrong Answer". */
  status?: string;
  /** Problem title, e.g. "Two Sum". */
  problemName?: string;
  problemSlug?: string;
  /** Programming language, e.g. "Java", "Python3". */
  language?: string;
  /** Human-readable submission timestamp scraped from the page. */
  submittedAt?: string;
  /** Username the submission belongs to. */
  submittedBy?: string;
  error?: 'INVALID_URL' | 'SESSION_EXPIRED' | 'TIMEOUT' | 'PARSE_ERROR' | string;
}

// Must match EXACTLY: https://leetcode.com/submissions/detail/<digits>[/]
const SUBMISSION_URL_PATTERN = /^https:\/\/leetcode\.com\/submissions\/detail\/(\d+)\/?$/;

// Known LeetCode verdicts, used to locate the status on the page by text.
const KNOWN_STATUSES = [
  'Accepted',
  'Wrong Answer',
  'Time Limit Exceeded',
  'Memory Limit Exceeded',
  'Output Limit Exceeded',
  'Runtime Error',
  'Compile Error',
  'Internal Error',
];

// Navigation + render timings (ms).
const NAV_TIMEOUT = 30000;
const RENDER_WAIT = 3000;

/**
 * Verify a LeetCode submission by scraping its detail page.
 *
 * NOTE ON SELECTORS: LeetCode is a React SPA and changes its markup often, so
 * the field extraction below is intentionally defensive — it prefers robust
 * text-based heuristics over brittle CSS class selectors. The `status` read is
 * the only one required for a successful result; the other fields are
 * best-effort and may come back undefined until selectors are confirmed
 * against a live, authenticated page (see the module docstring / KT note).
 */
export async function leetcodeVerify(submissionUrl: string): Promise<LeetCodeVerifyResult> {
  // 1) Validate the URL BEFORE launching a browser.
  const match = typeof submissionUrl === 'string' ? submissionUrl.match(SUBMISSION_URL_PATTERN) : null;
  if (!match) {
    return { success: false, submissionId: '', error: 'INVALID_URL' };
  }
  const submissionId = match[1];

  // 2) Require cookies from the environment.
  const session = process.env.LEETCODE_SESSION;
  const csrf = process.env.LEETCODE_CSRF;
  if (!session || !csrf) {
    throw new Error('LEETCODE_SESSION or LEETCODE_CSRF environment variable is not set');
  }

  let browser: Browser | undefined;
  try {
    browser = await launchPuppeteerBrowser();

    const page = await browser.newPage();
    await page.setUserAgent(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36'
    );

    // 3) Inject auth cookies for leetcode.com. The session cookie is named
    //    LEETCODE_SESSION; the CSRF token cookie is named `csrftoken`.
    await page.setCookie(
      {
        name: 'LEETCODE_SESSION',
        value: session,
        domain: 'leetcode.com',
        path: '/',
        httpOnly: true,
        secure: true,
      },
      {
        name: 'csrftoken',
        value: csrf,
        domain: 'leetcode.com',
        path: '/',
        secure: true,
      }
    );

    // 4) Navigate.
    try {
      await page.goto(submissionUrl, { waitUntil: 'networkidle2', timeout: NAV_TIMEOUT });
    } catch (navErr) {
      if (isTimeout(navErr)) {
        return { success: false, submissionId, error: 'TIMEOUT' };
      }
      throw navErr;
    }

    // 5) Detect a redirect to the login page → the session cookies are invalid/expired.
    const currentUrl = page.url();
    if (/\/accounts\/login/.test(currentUrl) || /leetcode\.com\/(login|signin)/.test(currentUrl)) {
      return { success: false, submissionId, error: 'SESSION_EXPIRED' };
    }

    // 6) Give the React app time to render the submission result.
    await new Promise((resolve) => setTimeout(resolve, RENDER_WAIT));

    // 7) Extract fields. Runs in the page context.
    const scraped = await page.evaluate((statuses: string[]) => {
      const clean = (s: string | null | undefined) => (s ? s.replace(/\s+/g, ' ').trim() : '');

      // -- status --------------------------------------------------------------
      // Find the first element whose text is (or starts with) a known verdict.
      let status = '';
      const allEls = Array.from(document.querySelectorAll('span, div, h1, h2, h3, p, strong'));
      for (const el of allEls) {
        const text = clean(el.textContent);
        if (!text || text.length > 40) continue; // skip large containers
        const hit = statuses.find((s) => text === s || text.startsWith(s));
        if (hit) {
          status = hit;
          break;
        }
      }
      // Fallback: scan the whole body text for the earliest occurring verdict.
      if (!status) {
        const body = clean(document.body?.textContent);
        let bestIdx = Infinity;
        for (const s of statuses) {
          const idx = body.indexOf(s);
          if (idx !== -1 && idx < bestIdx) {
            bestIdx = idx;
            status = s;
          }
        }
      }

      // -- problemName ---------------------------------------------------------
      // Prefer a link to /problems/<slug>; fall back to the document title.
      let problemName = '';
      let problemSlug = '';
      const problemLink = document.querySelector<HTMLAnchorElement>('a[href*="/problems/"]');
      if (problemLink) { problemName = clean(problemLink.textContent); problemSlug = problemLink.pathname.match(/\/problems\/([^/]+)/)?.[1] ?? ''; }
      if (!problemName && document.title) {
        // Titles look like "Two Sum - LeetCode" or "... - LeetCode Submission".
        problemName = clean(document.title.replace(/\s*[-|]\s*LeetCode.*$/i, ''));
      }

      // -- language ------------------------------------------------------------
      let language = '';
      const langLabels = [
        'C++', 'Java', 'Python3', 'Python', 'C#', 'JavaScript', 'TypeScript',
        'C', 'Go', 'Kotlin', 'Swift', 'Rust', 'Ruby', 'Scala', 'PHP',
        'MySQL', 'Dart', 'Elixir', 'Erlang', 'Racket',
      ];
      for (const el of allEls) {
        const text = clean(el.textContent);
        if (langLabels.includes(text)) {
          language = text;
          break;
        }
      }

      // -- submittedAt ---------------------------------------------------------
      // Look for a relative/absolute time near the submission header.
      let submittedAt = '';
      const timeEl = document.querySelector('time');
      if (timeEl) {
        submittedAt = clean(timeEl.getAttribute('datetime') || timeEl.textContent);
      }
      if (!submittedAt) {
        const relative = allEls
          .map((el) => clean(el.textContent))
          .find((t) => /\b(ago|AM|PM|\d{4}|Submitted)\b/i.test(t) && t.length < 60);
        if (relative) submittedAt = relative;
      }

      // -- submittedBy ---------------------------------------------------------
      // The username usually appears as a link to /u/<username>/ or /<username>/.
      let submittedBy = '';
      const userLink =
        document.querySelector<HTMLAnchorElement>('a[href*="/u/"]') ||
        document.querySelector<HTMLAnchorElement>('a[href^="https://leetcode.com/"][href$="/"]');
      if (userLink) {
        submittedBy = clean(userLink.textContent);
        if (!submittedBy) {
          const m = userLink.getAttribute('href')?.match(/\/u\/([^/]+)\/?/);
          if (m) submittedBy = m[1];
        }
      }

      return { status, problemName, problemSlug, language, submittedAt, submittedBy };
    }, KNOWN_STATUSES);

    // 8) If we couldn't even read a status, treat as a parse failure.
    if (!scraped.status) {
      return { success: false, submissionId, error: 'PARSE_ERROR' };
    }

    return {
      success: true,
      submissionId,
      status: scraped.status,
      problemName: scraped.problemName || undefined,
      problemSlug: scraped.problemSlug || undefined,
      language: scraped.language || undefined,
      submittedAt: scraped.submittedAt || undefined,
      submittedBy: scraped.submittedBy || undefined,
    };
  } catch (err) {
    if (isTimeout(err)) {
      return { success: false, submissionId, error: 'TIMEOUT' };
    }
    const message = err instanceof Error ? err.message : 'Unknown error';
    return { success: false, submissionId, error: message };
  } finally {
    // 9) Always close the browser.
    if (browser) {
      await browser.close();
    }
  }
}

/** Puppeteer throws a TimeoutError (name === 'TimeoutError') on navigation timeout. */
function isTimeout(err: unknown): boolean {
  return err instanceof Error && (err.name === 'TimeoutError' || /timeout/i.test(err.message));
}
