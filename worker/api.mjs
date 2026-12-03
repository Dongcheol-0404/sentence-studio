const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export function cleanDeck(d){
 if(!d||typeof d.title!=='string'||!d.title.trim()||d.title.length>60||!Array.isArray(d.questions)||d.questions.length<1||d.questions.length>50)throw Error('활동 형식을 확인하세요.');
 const questions=d.questions.map(q=>{if(!q||!Array.isArray(q.chunks)||q.chunks.length<2||q.chunks.length>20||q.chunks.some(c=>typeof c!=='string'||!c.trim()||c.length>200)||typeof q.meaning!=='string'||q.meaning.length>500)throw Error('문장 형식을 확인하세요.');const result={chunks:q.chunks.map(c=>c.trim()),meaning:q.meaning}; if(Array.isArray(q.easyChunks)&&q.easyChunks.length>=2&&q.easyChunks.length<q.chunks.length&&q.easyChunks.every(c=>typeof c==='string'&&c.trim()&&c.length<=200)&&q.easyChunks.join(' ').trim().replace(/\s+/g,' ')===q.chunks.join(' ').trim().replace(/\s+/g,' '))result.easyChunks=q.easyChunks.map(c=>c.trim());return result;});
 return {title:d.title.trim(),questions};
}
export async function api(request,env,fetcher=fetch){
 const url=new URL(request.url),path=url.pathname;
 if(path==='/api/dictionary'&&request.method==='GET'){
  const word=(url.searchParams.get('word')||'').trim().toLowerCase();
  if(!/^[a-z][a-z'-]{0,39}$/.test(word))return json({error:'영어 단어 하나를 입력하세요.'},400);
  try{const res=await fetcher('https://api.dictionaryapi.dev/api/v2/entries/en/'+encodeURIComponent(word),{signal:AbortSignal.timeout(8000)});if(res.status===404)return json({error:'사전에서 찾지 못했어요. 기본형으로 다시 검색해 보세요.'},404);if(!res.ok)throw Error();const entries=await res.json();if(!Array.isArray(entries)||!entries[0])throw Error();const e=entries[0];return json({word:e.word,phonetic:e.phonetic||e.phonetics?.find(p=>p.text)?.text||'',audio:e.phonetics?.map(p=>p.audio).find(a=>typeof a==='string'&&a.startsWith('https://'))||'',meanings:(e.meanings||[]).slice(0,3).map(m=>({partOfSpeech:m.partOfSpeech,definitions:(m.definitions||[]).slice(0,2).map(d=>({definition:d.definition,example:d.example||''}))})),source:'Free Dictionary API',sourceUrl:'https://dictionaryapi.dev/',license:e.license||null});}catch{return json({error:'사전 연결이 원활하지 않아요. 잠시 후 다시 시도하세요.'},502);}
 }
 if(path==='/api/activities'&&request.method==='POST'){
  if(request.headers.get('Origin')!==url.origin)return json({error:'같은 사이트에서 저장해 주세요.'},403);
  if(!request.headers.get('Content-Type')?.includes('application/json'))return json({error:'JSON 형식이 필요합니다.'},415);
  if(!env.DB)return json({error:'서버 저장소를 사용할 수 없습니다.'},503);
  try{const text=await request.text();if(new TextEncoder().encode(text).length>65536)return json({error:'활동이 너무 큽니다. 문장을 줄여 주세요.'},413);let d;try{d=cleanDeck(JSON.parse(text));}catch{return json({error:'활동 이름과 문장 형식을 확인하세요.'},400);}
   const count=await env.DB.prepare('SELECT count(*) AS n FROM shared_activities').first();if(count.n>=2000)return json({error:'공유 저장소가 가득 찼습니다. 활동 파일로 공유해 주세요.'},503);
   const code=crypto.randomUUID().replaceAll('-','').slice(0,16).toUpperCase();const now=Date.now(),expires=now+30*86400000;
   await env.DB.prepare('INSERT INTO shared_activities (code,payload,created_at,expires_at) VALUES (?,?,?,?)').bind(code,JSON.stringify(d),now,expires).run();return json({code,expiresAt:expires,title:d.title},201);
  }catch{return json({error:'서버 저장에 실패했어요. 잠시 후 다시 시도하세요.'},503);}
 }
 if(path.startsWith('/api/activities/')&&request.method==='GET'){
  const code=path.slice('/api/activities/'.length).toUpperCase();if(!/^[A-F0-9]{16}$/.test(code))return json({error:'16자리 공유 코드를 확인하세요.'},400);
  try{const row=await env.DB.prepare('SELECT payload,expires_at FROM shared_activities WHERE code=?').bind(code).first();if(!row||row.expires_at<Date.now())return json({error:'없는 코드이거나 30일 보관 기간이 지났어요.'},404);return json({deck:JSON.parse(row.payload),expiresAt:row.expires_at});}catch{return json({error:'활동을 불러오지 못했어요. 다시 시도하세요.'},503);}
 }
 return json({error:'지원하지 않는 요청입니다.'},404);
}
export default {async fetch(request,env){const url=new URL(request.url);if(url.pathname.startsWith('/api/'))return api(request,env);if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405});const asset=assets[url.pathname==='/'?'/index.html':url.pathname];return asset?new Response(request.method==='HEAD'?null:asset.body,{headers:{'Content-Type':asset.type,'X-Content-Type-Options':'nosniff','Cache-Control':'no-cache'}}):new Response('Not found',{status:404});}};
