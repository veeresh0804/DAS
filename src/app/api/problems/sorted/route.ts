import { positiveInteger } from '@/lib/utils/validation';
import { NextRequest, NextResponse } from 'next/server';
import packedCatalog from '@/lib/curriculum/problems-sorted.json';
import { decodeCatalog } from '@/lib/curriculum/codec';
const problemsSorted = decodeCatalog(packedCatalog);

export async function GET(req: NextRequest) {
  try {
  const { searchParams } = new URL(req.url);
  const all = searchParams.get('all') === '1';

  if (all) {
    return NextResponse.json({
      problems: problemsSorted,
      total: problemsSorted.length,
      page: 1,
      limit: problemsSorted.length,
    });
  }

  const page = positiveInteger(searchParams.get('page'), 1, 1000000);
  const limit = positiveInteger(searchParams.get('limit'), 5000, 5000);
  const from = (page - 1) * limit;
  const to = from + limit;

  const total = problemsSorted.length;
  const problems = problemsSorted.slice(from, to);

  return NextResponse.json({
    problems,
    total,
    page,
    limit,
  });
  } catch { return NextResponse.json({error:'Invalid pagination'}, {status:400}); }
}
