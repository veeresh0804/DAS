import {NextRequest,NextResponse} from 'next/server';
import {queryCatalog} from '@/lib/neon/catalog';
import {positiveInteger} from '@/lib/utils/validation';
export async function GET(request:NextRequest) {
 try {
  const params=request.nextUrl.searchParams;
  const page=positiveInteger(params.get('page'),1,1000000),pageSize=positiveInteger(params.get('pageSize'),50,200);
  const {rows,total}=await queryCatalog('leetcode_problems',{search:params.get('search')||undefined,difficulty:params.get('difficulty')||undefined,topic:params.get('topic')||undefined,category:params.get('category')||undefined},page,pageSize);
  return NextResponse.json({problems:rows,total,page,pageSize});
 }catch(error){const invalid=error instanceof Error&&error.message.startsWith('Pagination');return NextResponse.json({error:invalid?'Invalid pagination':'Could not load problems'},{status:invalid?400:500});}
}
