import { arrangement } from './arrangement.js';
const $=id=>document.getElementById(id);
const screen=$('screen'), desk=arrangement(screen);
let reveal=50,mode='after',muted=true,context,buffers,master,sources=[],gains=[],segments=[],total=0,loading=false,previous=0,activeTrack=-1,redraw=true;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const trackNames=["Lovebird (Feat.밀레나) - Lodive","Choyy - So Say","무중력 - 너의 마음속 책장안에"];
let epoch=performance.now()/1000,shift=0,audioEpoch=0,audioOffset=0,preparation;
function now(){const elapsed=sources.length&&context.state==='running'?audioOffset+context.currentTime-audioEpoch:performance.now()/1000-epoch+shift;return total?((elapsed%total)+total)%total:Math.max(0,elapsed)}
function fmt(t){return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')}
function ramp(param,value){param.cancelScheduledValues(context.currentTime);param.setValueAtTime(param.value,context.currentTime);param.linearRampToValueAtTime(value,context.currentTime+.055)}
function setMode(next){if(next!==mode){mode=next;if(context)gains.forEach((g,i)=>ramp(g.gain,i===(mode==='after'?1:0)?1:0))}$('before').setAttribute('aria-pressed',String(mode==='before'));$('after').setAttribute('aria-pressed',String(mode==='after'))}
function setReveal(value){reveal=Math.min(100,Math.max(0,Number(value)));$('divider').style.left=reveal+'%';redraw=true;setMode(reveal>=50?'after':'before')}
$('before').onclick=()=>setReveal(0);$('after').onclick=()=>setReveal(100);
let drag=false;function point(e){const r=$('stage').getBoundingClientRect();setReveal((e.clientX-r.left)/r.width*100)}$('stage').onpointerdown=e=>{if(e.button!==0)return;drag=true;$('stage').setPointerCapture(e.pointerId);point(e)};$('stage').onpointermove=e=>{if(drag)point(e)};for(const name of ['pointerup','pointercancel','lostpointercapture'])$('stage').addEventListener(name,()=>drag=false);
function status(){if(!total)return;$('status').hidden=true;$('status').textContent=''}
function syncMuteUI(){$('play-label').textContent=muted?'소리 켜기':'음소거';$('mute').setAttribute('aria-label',muted?'소리 켜기':'음소거');$('mute').setAttribute('aria-pressed',String(!muted));status()}
async function prepare(){
 if(buffers)return;if(preparation)return preparation;
 preparation=(async()=>{if(!context)context=new AudioContext();
 const urls=[['/audio/1B.mp3','/audio/1A.mp3'],['/audio/2B.mp3','/audio/2A.mp3'],['/audio/3B.mp3','/audio/3A.mp3']];
 const pairs=await Promise.all(urls.map(pair=>Promise.all(pair.map(async url=>{const r=await fetch(url);if(!r.ok)throw Error('음원 로드 실패: '+url);return context.decodeAudioData(await r.arrayBuffer())}))));
 const rate=context.sampleRate;let frames=0;
 segments=pairs.map((pair,i)=>{const length=Math.max(...pair.map(x=>x.length));const segment={index:i,start:frames/rate,duration:length/rate,length};frames+=length;return segment});
 buffers=[0,1].map(side=>{const out=context.createBuffer(2,frames,rate);let cursor=0;pairs.forEach((pair,i)=>{const src=pair[side],fade=Math.min(Math.round(rate*.005),Math.floor(src.length/2));for(let c=0;c<2;c++){const data=out.getChannelData(c),input=src.getChannelData(Math.min(c,src.numberOfChannels-1));data.set(input,cursor);for(let f=0;f<fade;f++){data[cursor+f]*=f/fade;data[cursor+src.length-1-f]*=f/fade}}cursor+=segments[i].length});return out});
 total=frames/rate;master=context.createGain();master.gain.value=0;master.connect(context.destination);$('seek').disabled=false;$('duration').textContent=fmt(total);segments.forEach((s,i)=>{const button=$('track'+i);$('stamp'+i).textContent=fmt(s.start);button.disabled=false;button.setAttribute('aria-label',trackNames[i]+' · '+fmt(s.start)+'부터 재생');$('stamp'+i).setAttribute('datetime','PT'+s.start.toFixed(3)+'S')});status();
 })();try{await preparation}catch(e){preparation=undefined;throw e}
}
function stop(){sources.forEach(s=>{try{s.stop()}catch{}s.disconnect()});gains.forEach(g=>g.disconnect());sources=[];gains=[]}
function beginAt(position){stop();audioOffset=position;audioEpoch=context.currentTime;sources=buffers.map((buffer,i)=>{const s=context.createBufferSource(),g=context.createGain();s.buffer=buffer;s.loop=true;g.gain.value=i===(mode==='after'?1:0)?1:0;s.connect(g).connect(master);gains.push(g);s.start(audioEpoch,position);return s})}
$('mute').onclick=async()=>{if(loading)return;
 if(!muted){muted=true;if(master)ramp(master.gain,0);syncMuteUI();return}
 loading=true;$('mute').disabled=true;
 try{if(!context)context=new AudioContext();await context.resume();await prepare();if(!sources.length)beginAt(now());muted=false;ramp(master.gain,1);syncMuteUI();}
 catch(e){$('status').hidden=false;$('status').textContent='음원 로드 실패. 잠시 후 다시 소리 켜기를 눌러 주세요.';console.error(e)}
 finally{loading=false;$('mute').disabled=false}
};
function seekTo(seconds){if(!total)return;const position=Math.max(0,Math.min(total-.001,seconds));shift=position;epoch=performance.now()/1000;if(sources.length)beginAt(position);$('elapsed').textContent=fmt(position);$('seek').value=String(position/total*100)}
$('seek').oninput=e=>seekTo(total*Number(e.target.value)/100);
for(let i=0;i<3;i++)$('track'+i).onclick=()=>{if(segments[i])seekTo(segments[i].start)};

let visible = true;
new IntersectionObserver(entries => {visible = entries[0].isIntersecting; redraw=true}).observe(screen);
new ResizeObserver(() => {activeTrack=-1;redraw=true}).observe(screen);
function frame(ms){
  requestAnimationFrame(frame);
  if(!visible || (!redraw && ms-previous<40))return;
  previous=ms;
  const t=now();
  const index=segments.length?segments.findIndex(s=>t<s.start+s.duration):0;
  const i=index<0?2:index, segment=segments[i];
  if(i!==activeTrack){
    activeTrack=i;
    desk.build(i);
    redraw=true;
    for(let j=0;j<3;j++){
      const tab=$('track'+j);
      tab.classList.toggle('active',j===i);
      tab.setAttribute('aria-current',j===i?'true':'false')
    }
    status()
  }
  if(redraw || !reduced.matches){
    const phase=reduced.matches ? .24:(segment?(t-segment.start)/segment.duration:t%26/26);
    desk.paint(phase,reveal,!reduced.matches);
    redraw=false
  }
  if(total){
    $('elapsed').textContent=fmt(t);
    $('seek').value=String(t/total*100)
  }
}
requestAnimationFrame(frame);
prepare().catch(()=>{$('status').hidden=false;$('status').textContent='음원 준비 실패. 소리 켜기를 눌러 다시 시도해 주세요.'});
window.addEventListener('pagehide',e=>{if(!e.persisted)stop()});
