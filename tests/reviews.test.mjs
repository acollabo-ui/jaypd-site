import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { onRequest } from '../functions/api/reviews.js';
import { connect, digest, session, random } from '../lib/review-store.js';
import { login, finish } from '../lib/review-oauth.js';

function fixture(){
 const db=new DatabaseSync(':memory:');
 const env={REVIEWS_DB:{
   prepare(sql){
     const q=db.prepare(sql);
     let args=[];
     return {bind(...v){args=v;return this},async first(){return q.get(...args)},
       async all(){return {results:q.all(...args)}},async run(){return {meta:q.run(...args)}}};
   },
   async batch(statements){for(const q of statements)await q.run()}
 }};
 const token=random();
 const api=(method='GET',data,admin=false,path='',origin='https://jaypd.kr')=>onRequest({env,
   request:new Request('https://jaypd.kr/api/reviews'+path,{method,headers:{origin,'content-type':'application/json',
     cookie:admin?session+'='+token:''},body:data?JSON.stringify(data):undefined})});
 async function auth(){
   await connect(env);
   db.prepare('INSERT INTO review_sessions(digest,expires) VALUES (?,?)').run(await digest(token),Date.now()+10000);
 }
 return {api,auth,db,env};
}
const sample={name:'익명',kind:'믹스',title:'후기',text:'감사합니다',song:'',rating:5,agree:true};
test('Required rating, valid links and same-origin submission',async()=>{
 const {api}=fixture();
 for(const rating of [null,undefined,0,3.5,'5',6])assert.equal((await api('POST',{...sample,rating})).status,400);
 for(const song of ['https://youtube.com.example.org','javascript:alert(1)','https://user@example.org'])assert.equal((await api('POST',{...sample,song})).status,400);
 assert.equal((await api('POST',{...sample,state:'public'})).status,400);
 assert.equal((await api('POST',{...sample,agree:false})).status,400);
 assert.equal((await api('POST',sample,false,'','https://example.com')).status,403);
 assert.equal((await api('POST',{...sample,song:'https://youtu.be/example'})).status,201);
 assert.equal((await api('POST',sample)).status,409);
});
test('Immediate publication, highest stars first, latest within each rating and logout',async()=>{
 const {api,auth,db}=fixture();await auth();
 const read=async(admin=false)=>(await (await api('GET',undefined,admin,admin?'?admin=1':'')).json()).rows;
 assert.equal((await api('GET',undefined,false,'?admin=1')).status,401);
 for(const [i,rating] of [5,2,4,5,1].entries()){
   const title='글'+i;
   const res=await api('POST',{...sample,title,rating});
   assert.equal(res.status,201);
   assert.deepEqual(await res.json(),{state:'public'});
   db.prepare('UPDATE artist_reviews SET created=? WHERE title=?').run(i+1,title);
 }
 assert.equal((await api('POST',{...sample,title:'limit'})).status,429);
 assert.deepEqual((await read()).map(r=>r.title),['글3','글0','글2','글1','글4']);
 const rows=await read(true);
 assert.equal(rows.length,5);
 const id=rows[1].id;
 assert.equal((await api('PATCH',{id,state:'public'})).status,401);
 assert.equal((await api('DELETE',{id})).status,401);
 assert.ok(rows.every(r=>r.state==='public'));
 assert.equal((await api('PATCH',{id,state:'hidden'},true)).status,200);
 assert.deepEqual((await read()).map(r=>r.rating),[5,4,2,1]);
 assert.equal((await api('PATCH',{id,state:'public'},true)).status,200);
 assert.deepEqual((await read()).map(r=>r.title),['글3','글0','글2','글1','글4']);
 assert.equal((await api('DELETE',{id},true)).status,200);
 assert.equal((await read(true)).length,4);
 assert.equal((await api('PATCH',{logout:true},true)).status,200);
 assert.equal((await api('GET',undefined,true,'?admin=1')).status,401);
});
test('Existing pending reviews go live and hidden ones stay private',async()=>{
 const {api,db,env}=fixture();
 await connect(env);
 const add=db.prepare("INSERT INTO artist_reviews (id,created,name,kind,rating,title,body,song,fingerprint,state) VALUES (?,1,'익명','믹스',5,'제목','본문','',?,?)");
 for(const id of ['public','pending','hidden'])add.run(id,id,id);
 const restart=()=>connect({REVIEWS_DB:{...env.REVIEWS_DB}});
 await restart();
 const visible=async()=> (await (await api()).json()).rows.map(r=>r.id).sort();
 assert.deepEqual(await visible(),['pending','public']);
 db.prepare("UPDATE artist_reviews SET state='hidden' WHERE id='pending'").run();
 await restart();
 assert.deepEqual(await visible(),['public']);
});
test('OAuth sign-in uses a browser-bound challenge and rejects a mismatched return',async()=>{
 const {env}=fixture();Object.assign(env,{GITHUB_CLIENT_ID:'test',GITHUB_CLIENT_SECRET:'test'});
 const request=new Request('https://jaypd.kr/api/review-login');
 const res=await login({request,env});
 const url=new URL(res.headers.get('Location'));
 assert.match(url.searchParams.get('state'),/^rv_/);
 assert.equal(url.searchParams.get('code_challenge_method'),'S256');
 const denied=await finish({request:new Request('https://jaypd.kr/api/callback?code=test&state=rv_invalid'),env});
 assert.match(denied.headers.get('Location'),/error=login/);
});
