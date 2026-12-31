(()=>{
'use strict';
const el=id=>document.getElementById('rv-'+id), dialog=el('dialog'), body=el('body');
const kinds=['전체','믹스','컨설팅','믹스 + 컨설팅'];
const previewCount=4;
const moreButton=el('more');
let rows=[],filter=0,more=false;
const escape=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const allowed=['youtube.com','youtu.be','melon.com','genie.co.kr','bugs.co.kr','music-flo.com','spotify.com','apple.com','soundcloud.com'];
function songUrl(v){if(!v)return '';try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&allowed.some(h=>u.hostname===h||u.hostname.endsWith('.'+h))?u.href:''}catch{return ''}}
const art=[
 '<rect width="64" height="64" fill="#ebb689"/><circle cx="38" cy="23" r="16" fill="#fff0cb"/><path d="M0 45Q21 16 45 35T79 25V70H0" fill="#c56846"/><path d="M0 39Q28 58 64 32V64H0" fill="#6e3834"/><path d="M0 55Q32 66 65 40V66H0" fill="#20222b"/>',
 '<rect width="64" height="64" fill="#233745"/><path fill="#95bec4" d="M6 0h36l-9 64H0z"/><path d="M0 54 55 12l-9 43H0Z" fill="#f4e6b6"/><path d="M0 52 64 34v30H0" fill="#467285"/><circle cx="19" cy="16" r="8" fill="#984b37"/>',
 '<rect width="64" height="64" fill="#a7a1c4"/><circle cx="41" cy="25" r="17" fill="#f6d8bf"/><path d="M0 34 8 25 30 44 49 32 64 39V64H0Z" fill="#676280"/><path d="M0 35Q23 49 64 45V65H0" fill="#29293e"/><path d="M33 46h18m-23 5h16m-9 5h5" stroke="#ffcea9"/>'
];
function stars(r){
 const n=r.rating;
 if(!Number.isInteger(n)||n<1||n>5)return '';
 return '<span class="rv-stars" role="img" aria-label="5점 만점에 '+n+'점">'+'★'.repeat(n)+'<span>'+'★'.repeat(5-n)+'</span></span>';
}
function idBlock(r){return '<div class="rv-id"><div class="rv-art" aria-hidden="true"><svg viewBox="0 0 64 64">'+art[r.art%3]+'</svg></div><div class="rv-author"><b>'+escape(r.name)+'</b><time>'+escape(r.date)+'</time></div><span class="rv-kind">'+escape(r.kind)+'</span></div>'}
const wave='<svg aria-hidden="true" viewBox="0 0 34 16" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M1 7v2M5 5v6M9 2v12M13 6v4M17 4v8M21 1v14M25 5v6M29 3v10M33 7v2"/></svg>';
function link(r){const url=songUrl(r.song);return url?'<a class="rv-btn" href="'+escape(url)+'" rel="noopener noreferrer nofollow" target="_blank">'+wave+' 음악 듣기 ↗</a>':''}
function card(r){
 const label=r.name+' · '+r.kind+' · 별점 '+r.rating+'점 · '+r.title+' 후기 전문 보기';
 return '<button type="button" class="rv-card" data-act="read" data-id="'+escape(r.id)+'" aria-haspopup="dialog" aria-label="'+escape(label)+'">'+
   '<span class="rv-note-top">'+stars(r)+'<span>'+escape(r.kind)+'</span></span>'+
   '<strong class="rv-card-title">'+escape(r.title)+'</strong>'+
   '<span class="rv-copy">'+escape(r.text.replace(/\s+/g,' '))+'</span>'+
   '<span class="rv-foot"><b>'+escape(r.name)+'</b><span>전문 보기 ↗</span></span></button>';
}
function render(){
 const all=rows,filtered=all.filter(r=>!filter||r.kind===kinds[filter]);
 el('filters').innerHTML=kinds.map((kind,i)=>'<button type="button" aria-pressed="'+(filter===i)+'" data-filter="'+i+'">'+kind+'<small>'+all.filter(r=>!i||r.kind===kind).length+'</small></button>').join('');
 const visible=moreButton&&!more?filtered.slice(0,previewCount):filtered;
 el('cards').innerHTML=visible.map(card).join('')||'<p class="rv-empty">아직 공개된 후기가 없어요.</p>';
 if(moreButton){
   moreButton.hidden=filtered.length<=previewCount;
   moreButton.setAttribute('aria-expanded',String(more));
   moreButton.textContent=more?'접어두기':'후기 전체보기 ('+filtered.length+')';
 }
}
function show(title,html){el('heading').textContent=title;body.innerHTML=html;if(!dialog.open)dialog.showModal();dialog.scrollTop=0;el('close').focus({preventScroll:true})}
const action=(act,caption,id='',main=false)=>'<button type="button" data-act="'+act+'" data-id="'+escape(id)+'" class="'+(main?'rv-main':'')+'">'+caption+'</button>';
function read(r){
 show('후기 읽기',idBlock(r)+stars(r)+'<h4 class="rv-review-title">'+escape(r.title)+'</h4><p class="rv-detail">'+escape(r.text)+'</p><div class="rv-actions">'+link(r)+action('close','닫기')+'</div>')
}
function write(){
 show('후기 작성하기',el('form').innerHTML);
 const f=body.querySelector('form'),field=n=>f.elements.namedItem(n);
 if(filter)field('kind').value=kinds[filter];
 field('anon').onchange=()=>{field('nickname').disabled=field('anon').checked;field('nickname').placeholder=field('anon').checked?'익명':'예명이나 별명';el('link-note').textContent=field('anon').checked?'음악 링크로 작성자를 알아볼 수 있으니 익명을 원하면 비워 두세요.':'유튜브, 멜론, 지니, 벅스, FLO, Spotify, Apple Music, SoundCloud'};
 field('content').oninput=()=>f.querySelector('.rv-count output').textContent=field('content').value.length+' / 1,200';
 f.querySelector('.rv-score').onchange=()=>{f.querySelector('.rv-score output').textContent=field('rating').value+'점 / 5점'};
 f.onsubmit=async e=>{
  e.preventDefault();const get=n=>field(n).value.trim(),name=field('anon').checked?'익명':get('nickname'),text=get('content'),title=get('headline'),kind=get('kind'),song=get('song');
  const err=m=>{f.querySelector('.rv-err').textContent=m};
  if(!name||!text||!title||!kinds.slice(1).includes(kind))return err('이름과 서비스, 후기 제목과 내용을 확인해 주세요.');
  if(song&&!songUrl(song))return err('지원하는 음악 서비스의 https 링크를 넣어 주세요.');
  if(/https?:\/\/|www\./i.test(title+' '+text+' '+name))return err('링크는 내 음악 링크 칸에만 넣어 주세요.');
  const rating=Number(get('rating'));
  if(!rating)return err('별점을 선택해 주세요.');
  const submit=f.querySelector('[type=submit]');
  if(submit.disabled)return;
  submit.disabled=true;
  submit.textContent='등록 중…';
  try{
    const response=await fetch('/api/reviews',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({name,kind,rating,title,text,song,agree:field('agree').checked})});
    const result=await response.json();
    if(!response.ok||result.state!=='public')return err(result.error||'등록하지 못했어요. 다시 시도해 주세요.');
    if(dialog.open&&f.isConnected){
      filter=0;
      more=true;
      show('후기가 등록됐어요','<p>작성해 주신 후기를 게시판에 공개했어요. 감사합니다!</p><div class="rv-actions">'+action('close','확인')+'</div>');
    }
    await load();
  }catch{err('연결을 확인하고 다시 시도해 주세요.')}
  finally{submit.disabled=false;submit.textContent='후기 등록하기'}
 };
}
el('filters').onclick=e=>{const b=e.target.closest('[data-filter]');if(!b)return;filter=Number(b.dataset.filter);more=false;render();el('filters').children[filter].focus({preventScroll:true})};
if(moreButton)moreButton.onclick=()=>{more=!more;render();if(!more)document.getElementById('reviews').scrollIntoView();else el('cards').children[previewCount]?.focus()};
el('close').onclick=()=>dialog.close();el('write').onclick=write;
document.getElementById('reviews').addEventListener('click',e=>{
 const b=e.target.closest('[data-act]');if(!b)return;
 const act=b.dataset.act,r=rows.find(x=>x.id===b.dataset.id);
 if(act==='close')dialog.close();
 if(act==='read'&&r)read(r);
});
const date=new Intl.DateTimeFormat('ko-KR',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'Asia/Seoul'});
async function load(){
 try{
   const response=await fetch('/api/reviews',{cache:'no-store'});
   if(!response.ok)throw Error();
   const data=await response.json();
   rows=data.rows.map((r,i)=>({...r,date:date.format(new Date(r.created)).replace(/\.$/,''),art:i%3}));
   render();
 }catch{
   el('cards').innerHTML='<p class="rv-empty">후기를 불러오지 못했어요. <button type="button">다시 시도</button></p>';
   el('cards').querySelector('button').onclick=load;
 }
}
load();
})();
