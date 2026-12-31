import { connect, authenticated, cookie, setCookie, session, digest, json, sameSite, isSite } from '../../lib/review-store.js';

const services = ['믹스','컨설팅','믹스 + 컨설팅'];
const hosts = ['youtube.com','youtu.be','melon.com','genie.co.kr','bugs.co.kr','music-flo.com','spotify.com','apple.com','soundcloud.com'];
const fail = (error,status=400) => json({error},status);
function validLink(value) {
  try {
    const u=new URL(value);
    return u.protocol==='https:' && !u.username && !u.password && !u.port &&
      hosts.some(h=>u.hostname===h||u.hostname.endsWith('.'+h));
  } catch {return false}
}
async function submit(data,request,db,env) {
  const {rating,kind}=data;
  const field=k=>typeof data[k]==='string'?data[k].trim().normalize('NFC'):'';
  const name=field('name'), title=field('title'), text=field('text'), song=field('song');
  if(!Number.isInteger(rating)||rating<1||rating>5)return fail('별점을 1~5점 중에서 선택해 주세요.');
  if(!services.includes(kind)||!name||name.length>24||!title||title.length>55||!text||text.length>1200||
    data.agree!==true||data.state!==undefined||/https?:\/\/|www\./i.test(name+' '+title+' '+text))
    return fail('입력 내용과 공개 동의를 확인해 주세요.');
  if(song&&(song.length>500||!validLink(song)))return fail('지원하는 음악 서비스의 https 링크를 넣어 주세요.');
  const now=Date.now(), hour=Math.floor(now/3600000);
  const key=await digest(JSON.stringify([env.GITHUB_CLIENT_SECRET,hour,request.headers.get('CF-Connecting-IP')]));
  await db.prepare('DELETE FROM review_limits WHERE expires<=?').bind(now).run();
  const {hits}=await db.prepare('INSERT INTO review_limits(digest,hits,expires) VALUES (?,1,?) ON CONFLICT(digest) DO UPDATE SET hits=hits+1 RETURNING hits')
    .bind(key,(hour+1)*3600000).first();
  if(hits>5)return fail('잠시 후 다시 시도해 주세요.',429);
  const hash=await digest(JSON.stringify([name,title,text]));
  const result=await db.prepare("INSERT INTO artist_reviews(id,created,name,kind,rating,title,body,song,fingerprint,state) VALUES (?,?,?,?,?,?,?,?,?,'public') ON CONFLICT(fingerprint) DO NOTHING")
    .bind(crypto.randomUUID(),now,name,kind,rating,title,text,song,hash).run();
  return result.meta.changes===1?json({state:'public'},201):fail('이미 같은 후기가 등록됐어요.',409);
}

export async function onRequest({request,env}) {
  try {
    const {method}=request, url=new URL(request.url);
    if(!isSite(url)&&!['localhost','127.0.0.1'].includes(url.hostname))return fail('사용할 수 없는 주소입니다.',403);
    if(!['GET','POST','PATCH','DELETE'].includes(method))return fail('잘못된 요청입니다.',405);
    if(method!=='GET'&&(!sameSite(request)||request.headers.get('content-type')?.split(';')[0]!=='application/json'))
      return fail('요청을 확인해 주세요.',403);
    const db=await connect(env);
    const admin=url.searchParams.has('admin')||method==='PATCH'||method==='DELETE';
    if(admin&&!await authenticated(request,db))return fail('관리자 로그인이 필요합니다.',401);
    if(method==='GET'){
      const query='SELECT id,created,name,kind,rating,title,body AS text,song'+
        (admin?",state FROM artist_reviews ORDER BY (state='pending') DESC, created DESC,id":
        " FROM artist_reviews WHERE state='public' ORDER BY rating DESC, created DESC,id");
      const {results}=await db.prepare(query).all();
      return json({rows:results});
    }
    if(Number(request.headers.get('content-length'))>16384)return fail('요청 용량이 너무 큽니다.',413);
    let data;
    try {
      const raw=await request.text();
      if(raw.length>16384)return fail('요청 용량이 너무 큽니다.',413);
      data=JSON.parse(raw);
    }catch{return fail('입력 내용을 확인해 주세요.')}
    if(!data||typeof data!=='object')return fail('입력 내용을 확인해 주세요.');
    if(method==='POST')return await submit(data,request,db,env);
    if(method==='PATCH'&&data.logout===true){
      await db.prepare('DELETE FROM review_sessions WHERE digest=?').bind(await digest(cookie(request,session))).run();
      const res=json({ok:true});
      res.headers.append('Set-Cookie',setCookie(session,'',0));
      return res;
    }
    if(typeof data.id!=='string'||(method==='PATCH'&&!['public','hidden'].includes(data.state)))return fail('잘못된 요청입니다.');
    const op=method==='DELETE'?db.prepare('DELETE FROM artist_reviews WHERE id=?').bind(data.id):
      db.prepare('UPDATE artist_reviews SET state=? WHERE id=?').bind(data.state,data.id);
    return (await op.run()).meta.changes?json({ok:true}):fail('해당 후기를 찾을 수 없습니다.',404);
  }catch{return fail('후기 게시판에 연결할 수 없어요. 잠시 후 다시 시도해 주세요.',503)}
}
