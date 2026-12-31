import { connect, cookie, setCookie, digest, random, redirect, session, nonce, isSite } from './review-store.js';

// Same OAuth app as Decap. Never pass a GitHub token into the review UI.
const ownerId = 278078670;
const callback = 'https://jaypd.kr/api/callback';
const dest = '/admin/reviews/';
export async function login({request,env}) {
  if (!isSite(new URL(request.url)) || !env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET || !env.REVIEWS_DB)
    return new Response('Review login unavailable',{status:503});
  const verifier = random();
  const url = new URL('https://github.com/login/oauth/authorize');
  url.search = new URLSearchParams({
    client_id:env.GITHUB_CLIENT_ID, redirect_uri:callback, scope:'', state:'rv_'+await digest('state:'+verifier),
    code_challenge:await digest(verifier),code_challenge_method:'S256'
  });
  return redirect(url.href,[setCookie(nonce,verifier,600)]);
}
export async function finish({request,env}) {
  const url=new URL(request.url), code=url.searchParams.get('code'), verifier=cookie(request,nonce);
  const clear=setCookie(nonce,'',0);
  const denied=()=>redirect(dest+'?error=login',[clear]);
  if (!isSite(url)||!code||!verifier||url.searchParams.get('state')!=='rv_'+await digest('state:'+verifier)) return denied();
  try {
    const exchange=await fetch('https://github.com/login/oauth/access_token',{
      method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},
      body:JSON.stringify({client_id:env.GITHUB_CLIENT_ID,client_secret:env.GITHUB_CLIENT_SECRET,
        code,redirect_uri:callback,code_verifier:verifier})
    });
    if(!exchange.ok)return denied();
    const {access_token}=await exchange.json();
    if(!access_token)return denied();
    const profile=await fetch('https://api.github.com/user',{
      headers:{Authorization:'Bearer '+access_token,'User-Agent':'jaypd-review-moderation',Accept:'application/vnd.github+json'}
    });
    if(!profile.ok||(await profile.json()).id!==ownerId)return denied();
    const db=await connect(env),token=random(),ttl=8*3600;
    await db.batch([
      db.prepare('DELETE FROM review_sessions WHERE expires<=?').bind(Date.now()),
      db.prepare('INSERT INTO review_sessions(digest,expires) VALUES (?,?)').bind(await digest(token),Date.now()+ttl*1000)
    ]);
    return redirect(dest,[clear,setCookie(session,token,ttl)]);
  }catch{return denied()}
}
