// An illustrative arrangement. No source sessions, sample names or audio are embedded.
export function arrangement(screen) {
  const ctx = screen.getContext('2d');
  const base = document.createElement('canvas');
  const mono = document.createElement('canvas');
  const b = base.getContext('2d');
  let w, h, left, right, top, row, bars, trackX, mixerX, tracks, mobile;
  const ink = '#181818', text = '#e0e0e0', grey = '#565656';
  function box(x,y,width,height,c) { b.fillStyle=c; b.fillRect(x,y,width,height); }
  function label(t,x,y,size=12,c=text,weight=400) {
    b.fillStyle=c; b.font=weight+' '+size+'px Arial, sans-serif'; b.fillText(t,x,y);
  }
  function field(t,x,y,width,c=ink,fg=text) {
    box(x,y,width,16,c); label(t,x+4,y+12,12,fg);
  }
  const parts = [
    ['Drums & Percussion','#bc7ac9','group'],['Kick','#ffc470','kick'],['Snare','#ffff87','snare'],
    ['Hi Hat','#aeef71','hat'],['Overhead L','#49eee0','hat'],['Overhead R','#98eeff','hat'],
    ['Bass','#ef74af','bass'],['Electric Guitar L','#8ae48a','guitar'],['Electric Guitar R','#46c8f9','guitar'],
    ['Piano','#ffbc76','keys'],['Synth Pad','#b7a0ff','pad'],['Lead Vocal','#ff8282','vocal'],
    ['Backing Vocal L','#ffa3cf','back'],['Backing Vocal R','#91d1ff','back']
  ];
  function drawClip(i, x, y, width, name, color, kind, start, seed) {
    const head=mobile?16:13, waveH=row-head-3, mid=y+head+waveH/2;
    box(x,y,width-1,row-2,color);
    box(x,y+head-1,width-1,1,'#0005');
    if(width>65)label(name,x+4,y+head-3,mobile?14:11,ink,500);
    for(let p=0;p<width-1;p++){
      const beat=start+p*bars*4/(right-left);
      const env=beat%1, half=(beat*2)%1;
      let a=.3;
      if(kind==='kick')a=Math.exp(-env*10)*(Math.floor(beat)%2?.21:.96);
      if(kind==='snare')a=Math.exp(-env*13)*(Math.floor(beat)%2?.97:.075);
      if(kind==='hat')a=Math.exp(-half*7)*(.32+.45*(1-env));
      if(kind==='bass')a=(1-env*.76)*(.55+.33*Math.sin(beat*1.9)**2);
      if(kind==='guitar')a=(.3+.7*Math.exp(-half*5))*(.42+.38*Math.sin(beat*.51+i)**2);
      if(kind==='keys')a=(1-(beat%2)*.39)*.7;
      if(kind==='pad')a=.24+.24*Math.sin(beat*.22)**2;
      if(kind==='vocal'||kind==='back')a=(.2+.76*Math.sin(beat*2.2+seed)**2)*Math.min(1,Math.max(0,Math.sin(beat*.91+seed)+.42)*2);
      const gain=a*waveH*.49;
      const up=Math.round(gain*(.24+.76*Math.random()));
      const down=Math.round(gain*(.24+.76*Math.random()));
      box(x+p,Math.round(mid)-up,1,1+up+down,'#131313e8');
    }
    for(let p=0;p<width-1;p+=((right-left)/(bars*4))) box(Math.round(x+p),y+head,1,waveH,'#10101038');
  }
  function build(index) {
    mobile=screen.clientWidth<650;
    w=mobile?1040:1920;h=mobile?790:810;bars=mobile?12:24;
    for(const c of [screen,base,mono]){c.width=w;c.height=h}
    left=mobile?9:268;right=w-(mobile?248:370);trackX=right+6;mixerX=w-(mobile?90:208);
    top=110;row=mobile?49:42;
    tracks=mobile?parts.filter((_,i)=>![4,5].includes(i)):parts;
    box(0,0,w,h,'#292929');
    box(0,0,w,43,'#303030');
    box(9,15,20,13,'#ffb95e');box(18,15,2,13,ink);
    field(' Link',46,13,47,grey);field('Tap',98,13,34,grey);field('120.00',136,13,54,grey);
    field(' 4 / 4',198,13,53,grey);field('1 Bar  ▾',258,13,60,grey);
    if(!mobile){field(' C  ▾',338,13,45,grey);field('Major    ▾',387,13,75,grey)}
    field('',w/2-148,13,106,grey);
    label('▶',w/2-21,27,17,'#96e680');box(w/2+5,15,13,13,text);label('●',w/2+26,27,19);
    field('  1  .  1  .  1',w/2+66,13,93,grey);field('↻',w/2+166,13,24,grey);
    field('Key',w-207,13,34,grey);field('MIDI',w-168,13,40,grey);field('48.0 kHz',w-121,13,64,grey);label('☰',w-32,28,20,'#ffba61');
    if(!mobile) {
      box(8,46,left-15,h-67,'#353535');field('⌕   Search (Ctrl + F)',12,50,left-24,'#484848','#aaa');
      box(111,70,2,h-93,'#232323');
      const folders=['Collections','Favorites','Instruments','Audio Effects','Samples','Library','Sounds','Drums','Instruments','Audio Effects','MIDI Effects','Max for Live','Plug-Ins','Clips','Samples','Grooves','Templates','Places','Packs','User Library','Current Project'];
      folders.forEach((f,i)=>{
        const y=91+i*23;
        if([0,5,17].includes(i))label(f,16,y,12,'#aeaeae',600);
        else {if(i===12)box(9,y-15,101,20,'#476872');box(16,y-10,8,8,['','#fa6161','#ff9c39','#ffea62','#89e251'][i]||'#aaa');label(f,30,y,11)}
      });
      label('Name',120,90,12,'#bfbfbf');box(115,97,142,1,ink);
      ['Audio Units','Chorus','Compressor','Delay','Drum Buss','Echo','EQ Eight','Filter Delay','Gate','Glue Compressor','Hybrid Reverb','Limiter','Multiband','Overdrive','Pedal','Phaser','Reverb','Saturator','Utility','Vocoder'].slice(1).forEach((f,i)=>label('›   '+f,121,119+i*23,12,'#d0d0d0'));
    }
    box(left,45,w-left-8,22,'#424242');
    tracks.forEach((p,i)=>box(left+1+(i%4)*8,46+i*1.32,(right-left)*.68,1.6,p[1]));
    box(left,68,right-left,40,'#383838');
    const barWidth=(right-left)/bars;
    for(let i=0;i<bars;i++){
      if(i%2===0)label(String(i+1),left+i*barWidth+3,85,mobile?15:12);
      box(left+i*barWidth,88,1,20,'#797979');
    }
    box(left,91,right-left-1,1,'#ccc');box(left,100,right-left-1,1,'#aaa');
    field('Set',trackX,74,42);label('◀   ▶',trackX+3,106);
    tracks.forEach(([name,color,kind],i)=>{
      const y=top+i*row;
      box(left,y,right-left,row-1,'#474747');
      for(let n=0;n<bars*4;n++){
        if(n%16===0)box(left+n*barWidth/4,y,barWidth*2,row-1,'#ffffff0a');
        box(Math.round(left+n*barWidth/4),y,1,row-1,n%4?'#373737':'#222');
      }
      const seed=(index+1)*7+i;
      if(kind!=='group'){
        const blocks=kind==='back'?[[4,7],[12,15],[19,23]]:
          kind==='vocal'?[[.25,3.8],[4.1,7.5],[8.4,11.85],[12.4,15.8],[16,21],[21.5,23.9]]:
          kind==='pad'?[[2,8],[12,22]]:kind==='guitar'?[[i%2?0:2,8],[8,15],[16,24]]:
          kind==='keys'?[[0,4],[5,12],[12,20],[21,24]]:[[0,8],[8,16],[16,24]];
        const scale=bars/24;
        for(const [a,z] of blocks){
          const start=(a+(index && a===0 && i%3===0 ? index:0))*scale;
          drawClip(i,Math.round(left+start*barWidth),y,Math.round((z*scale-start)*barWidth),name,color,kind,start*4,seed);
        }
      }
      box(trackX,y,mixerX-trackX-3,row-1,color);
      const indent=i>0 && i<(mobile?4:6)?7:0;
      if(indent)box(trackX,y,5,row-1,parts[0][1]);
      label('⊖',trackX+3+indent,y+15,15,ink);
      label(mobile?name.replace('Drums & Percussion','Drums').replace('Electric Guitar','Guitar'):name,trackX+21+indent,y+15,mobile?15:13,ink,500);
      const mx=w-109;
      if(!mobile){field('Ext. In       ▾',mixerX,y+2,84);field(indent?'Drums & P ▾':'Main          ▾',mixerX,y+21,84)}
      const x=mobile?mixerX:mx;
      field(String(i+1),x,y+2,32,'#ffb357',ink);field('S',x+35,y+2,18);field('●',x+55,y+2,19);
      field('  0',x,y+21,32,'#167f89');field(name.endsWith(' L')?'50L':name.endsWith(' R')?'50R':' C',x+35,y+21,39);
      box(w-14,y+2,6,row-4,ink);
    });
    ['A Reverb','B Delay','Main'].forEach((name,i)=>{
      const y=top+tracks.length*row+i*22;
      box(left,y,right-left,21,'#3a3a3a');box(trackX,y,mixerX-trackX-3,21,['#b1fa75','#ffc059','#54e2c0'][i]);label(name,trackX+6,y+15,14,ink);
      field(i<2?'Post':'–6.0',w-69,y+3,46,i<2?'#ffb357':'#27889e',ink);
    });
    for(let i=0;i<bars;i+=2)label('0:'+String(i*2).padStart(2,'0'),left+barWidth*i+3,h-16,12,'#ccc');
    const g=mono.getContext('2d');g.filter='grayscale(1)';g.drawImage(base,0,0);
  }
  function paint(phase, reveal, running) {
    const split=Math.round(w*reveal/100);
    ctx.drawImage(mono,0,0);
    if(split>0)ctx.drawImage(base,0,0,split,h,0,0,split,h);
    const x=Math.round(left+(right-left)*phase);
    ctx.fillStyle='#fff';ctx.fillRect(x,93,2,h-126);
    ctx.fillStyle='#151515';ctx.fillRect(x+2,93,1,h-126);
    ctx.fillStyle=text;ctx.font='13px monospace';
    ctx.fillText((1+Math.floor(phase*bars))+' . '+(1+Math.floor(phase*bars*4)%4)+' . '+(1+Math.floor(phase*bars*16)%4),w/2-132,26);
    if(running)tracks.forEach((_,i)=>{
      const n=Math.round((row-6)*(.25+.62*Math.abs(Math.cos(phase*bars*10+i))));
      ctx.fillStyle=w-14<split?'#a1ee61':'#ccc';ctx.fillRect(w-14,top+(i+1)*row-3-n,5,n);
    });
  }
  return {build,paint};
}
