/* Game framework (shared by every game). Plain canvas + JS, no dependencies.
   FSGArcade.run(def) where def = {id, title, w, h, help, attract(g,ctx,t), start(g), update(g,dt), draw(g,ctx)}.
   Scores: saved on this device only. */
(function(){'use strict';var w=window,d=document;if(w.FSGArcade)return;
var FONT='"PS2P",ui-monospace,monospace',FONT3='700 {S}px system-ui,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif',API=null;
function hasGL(){try{var c=d.createElement('canvas');return !!(c.getContext('webgl2')||c.getContext('webgl'))}catch(e){return false}}
/* 3-letter blocklist */
var BLOCK='ASS AZZ ARS BCH BJS BUM CNT COC COK CUM CUK DIK DIC DIX DMN FAG FAP FCK FGT FKN FKU FUC FUK FUQ FUX HOE HOR JAP JIZ JZZ KIK KKK KUM KYS LSD MFR MOF NAZ NGA NGR NIG NIP PCP PIS PNS POO PUS PUZ RAP SEX SHT SLT SMD SOB STD SUK TIT TWT VAG WAP WTF WHR XXX'.split(' ');
function badIni(s){s=String(s||'').toUpperCase();return !/^[A-Z]{3}$/.test(s)||BLOCK.indexOf(s)>=0}
var LS={get:function(k,v){try{var x=localStorage.getItem(k);return x==null?v:JSON.parse(x)}catch(e){return v}},set:function(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
function devScores(id){return LS.get('fsg-arc-hs-'+id,[])}
function addDev(id,ini,s){var a=devScores(id);a.push({i:ini,s:s,d:Date.now()});a.sort(function(x,y){return y.s-x.s||x.d-y.d});a=a.slice(0,10);LS.set('fsg-arc-hs-'+id,a);for(var k=0;k<a.length;k++)if(a[k].s===s&&a[k].i===ini)return k+1;return 0}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function fmt(n){return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,',')}
/* ---------- account (shared, one fetch per page) ---------- */
var meP=null;function me(force){return Promise.resolve({online:false,signedIn:false,full:true})}
function post(){return Promise.resolve({ok:false})}
/* ---------- sound ---------- */
var AC=null,muted=LS.get('fsg-arc-mute',false);
function sfx(n){if(muted)return;try{AC=AC||new(w.AudioContext||w.webkitAudioContext)();if(AC.state==='suspended')AC.resume()}catch(e){return}
 var S={blip:[[660,.05]],hit:[[440,.04],[880,.05]],score:[[523,.06],[659,.06],[784,.09]],bad:[[220,.12],[150,.18]],over:[[392,.15],[330,.15],[262,.3]],start:[[262,.07],[392,.07],[523,.12]],coin:[[988,.06],[1319,.14]],tick:[[1200,.02]],win:[[523,.08],[659,.08],[784,.08],[1047,.2]]}[n]||[[500,.05]];
 var t=AC.currentTime;var E=w.__arcEnh;S.forEach(function(p){var L=E?[['square',p[0],.035,0],['triangle',p[0]/2,.06,0],['square',p[0]*1.005,.018,.09]]:[['square',p[0],.06,0]];L.forEach(function(v){var o=AC.createOscillator(),g=AC.createGain(),s0=t+v[3];o.type=v[0];o.frequency.value=v[1];g.gain.setValueAtTime(.0001,s0);g.gain.linearRampToValueAtTime(v[2],s0+.006);g.gain.exponentialRampToValueAtTime(.001,s0+p[1]*(E?1.6:1));o.connect(g);g.connect(AC.destination);o.start(s0);o.stop(s0+p[1]*(E?1.6:1)+.03)});t+=p[1]})}
function profileModal(){return Promise.resolve(null)}
/* ---------- device scores widget (this device only) ---------- */
function board(el,gid){if(w.FSGScores&&FSGScores.enabled)return FSGScores.renderBoard(el,gid);function draw(){var rows=devScores(gid);el.innerHTML=rows.length?'<table class="arc-hs"><caption>Top 10 on this device</caption><thead><tr><th>Rank</th><th>Initials</th><th class="n">Score</th></tr></thead><tbody>'+rows.map(function(r,i){return'<tr><td>'+(i+1)+'</td><td>'+esc(r.i)+'</td><td class="n">'+fmt(r.s)+'</td></tr>'}).join('')+'</tbody></table>':'<p class="arc-empty">No scores yet on this device.</p>'}draw();return{refresh:draw,show:draw}}
/* ---------- the cabinet ---------- */
function titleOf(n){var ws=String(n).toUpperCase().split(' '),ln=[],cur='';ws.forEach(function(x){if(cur&&(cur+' '+x).length>11){ln.push(cur);cur=x}else cur=cur?cur+' '+x:x});if(cur)ln.push(cur);return ln.join('\n')}
function run(def){var cv=d.getElementById('arc-canvas');if(!cv)return;var META=w.FSG_META||{};if(META.name&&META.id===def.id)def.title=titleOf(META.name);
 var W=def.w||240,H=def.h||320,enh=false,host=null,hostFail=false,SC=2,ctx=cv.getContext('2d'),cab=cv.closest('.arc-cab')||cv.parentNode,ftA=0,ftN=0,fellBack=false;
 var TILT={'hoop-shot':.26,'long-ball-derby':.24,'takedown':.22},FXO=null,THM={'hoop-shot':'gym','four-corners':'gym','takedown':'gym','long-ball-derby':'stadium','deadhead-dash':'stage','ranger-rank':'stage','print-match':'stage','evidence-locker':'stage','sky-watch':'stage'};
 function setMode(m,auto){enh=m==='enh';w.__arcEnh=enh;SC=enh&&!FXO?4:2;cv.width=W*SC;cv.height=H*SC;cv.style.imageRendering=enh?'auto':'pixelated';if(host)host.show(enh);if(!enh)g&&(g.gl=false);ctx.imageSmoothingEnabled=enh;if(cab&&cab.classList)cab.classList.toggle('is-enh',enh);try{d.documentElement.classList.toggle('fsg-enh',enh)}catch(e){}if(!auto){LS.set('fsg-arc-gfx',m);if(w.FSGEnhancedNone&&FSGEnhancedNone.set)try{FSGEnhancedNone.set(m==='enh'?'enhanced':'classic')}catch(e){}}g&&(g.enh=enh);ftA=0;ftN=0;syncMode();if(typeof bd!=='undefined'&&bd){var be2=d.getElementById('arc-board');if(be2)bd=board(be2,def.id)}}
 var msw=d.createElement('div');msw.className='arc-modesw';msw.setAttribute('role','group');msw.setAttribute('aria-label','Graphics mode');msw.innerHTML='<span>Graphics</span><button type="button" data-gfx="classic">Classic</button><button type="button" data-gfx="enh">Enhanced</button><em data-gfx-note></em>';
 var scr=cv.closest('.arc-screen');if(scr&&scr.parentNode)scr.parentNode.insertBefore(msw,scr);
 var TE=w.FSGEnhancedNone;if(TE&&TE.mountToggle){msw.innerHTML='<span>Graphics</span><em data-gfx-note></em>';try{TE.mountToggle(msw)}catch(e){}if(TE.onChange)TE.onChange(function(m){fellBack=false;if(mode==='play')mode='title';setMode(m==='enhanced'?'enh':'classic',true)})}
 function syncMode(){msw.querySelectorAll('button[data-gfx]').forEach(function(b){b.setAttribute('aria-pressed',String((b.dataset.gfx==='enh')===enh))})}
 msw.addEventListener('click',function(e){var b=e.target.closest('button');if(!b||!b.dataset.gfx)return;if(b.dataset.gfx==='enh'&&!hasGL()){msw.querySelector('[data-gfx-note]').textContent='This device cannot show 3D, so Classic stays on.';return}fellBack=false;msw.querySelector('[data-gfx-note]').textContent='';if(mode==='play'){mode='title'}setMode(b.dataset.gfx);cv.focus({preventScroll:true})});
 var mode='title',t=0,last=0,overT=0,ini=(LS.get('fsg-arc-ini','AAA')+'').slice(0,3).split(''),slot=0,msg='',msg2='',token=null,t0=0,attractI=0,acct={},hard=false,bd=null,rank=0;
 var K={left:0,right:0,up:0,down:0,a:0,b:0},P={left:0,right:0,up:0,down:0,a:0,b:0},B={left:0,right:0,up:0,down:0,a:0,b:0},BUF=.15;
 var g={W:W,H:H,ctx:ctx,score:0,lives:3,level:1,t:0,hard:false,held:K,hit:P,ptr:{x:0,y:0,down:false},taps:[],sfx:sfx,fmt:fmt,
  text:function(s,x,y,o){o=o||{};ctx.textAlign=o.align||'left';ctx.textBaseline='top';if(g.gl){var z=(o.size||8)*1.3;ctx.font=FONT3.replace('{S}',z.toFixed(1));if(o.shadow!==false){ctx.save();ctx.shadowColor='rgba(0,0,0,.85)';ctx.shadowBlur=4;ctx.shadowOffsetY=1;ctx.fillStyle=o.color||'#fff';ctx.fillText(s,x,y-1);ctx.restore()}else{ctx.fillStyle=o.color||'#fff';ctx.fillText(s,x,y-1)}return}ctx.font=(o.size||8)+'px '+FONT;if(o.shadow!==false){ctx.fillStyle=o.sh||'rgba(0,0,0,.75)';ctx.fillText(s,x+1,y+1)}ctx.fillStyle=o.color||'#fff';ctx.fillText(s,x,y)},
  wrap:function(str,x,y,mw,o,lh){o=o||{};ctx.font=g.gl?FONT3.replace('{S}',((o.size||8)*1.3).toFixed(1)):(o.size||8)+'px '+FONT;var ws=String(str).split(' '),ln=[],cur='';ws.forEach(function(wd){var t=cur?cur+' '+wd:wd;if(ctx.measureText(t).width>mw&&cur){ln.push(cur);cur=wd}else cur=t});if(cur)ln.push(cur);ln.forEach(function(l,i){g.text(l,x,y+i*(lh||(o.size||8)+4),o)});return ln.length},
  rect:function(x,y,w2,h2,c){ctx.fillStyle=c;ctx.fillRect(x,y,w2,h2)},
  add:function(n){g.score=Math.max(0,g.score+n);if(enh&&n>0){var f=g.fxAt||[W/2,H*.45];burst(f[0],f[1],'#FFD23F',Math.min(24,6+Math.round(n/60)),60)}},over:function(){if(mode!=='play')return;mode='over';overT=0;sfx('over')},
  burst:function(x,y,c,n,sp){burst(x,y,c,n,sp)},fxAt:null,enh:false,
  press:function(k){if(B[k]>0){B[k]=0;return true}return false},
  rnd:function(a,b){return a+Math.random()*(b-a)},pick:function(a){return a[Math.floor(Math.random()*a.length)]}};
 w.__arcG=g;
 function map(e){var r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*W,y:(e.clientY-r.top)/r.height*H}}
 cv.addEventListener('pointerdown',function(e){e.preventDefault();cv.focus({preventScroll:true});try{cv.setPointerCapture(e.pointerId)}catch(_){}var p=map(e);g.ptr.sx=p.x;g.ptr.sy=p.y;g.ptr.st=performance.now();g.ptr.x=p.x;g.ptr.y=p.y;g.ptr.down=true;tap(p)});
 cv.addEventListener('pointermove',function(e){var p=map(e);g.ptr.x=p.x;g.ptr.y=p.y});
 function pUp(e){if(g.ptr.down&&mode==='play'&&def.release){var p=map(e);def.release(g,p)}g.ptr.down=false}cv.addEventListener('pointerup',pUp);cv.addEventListener('pointercancel',function(){g.ptr.down=false});cv.addEventListener('contextmenu',function(e){e.preventDefault()});
 var KM={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',Space:'a',Enter:'a',NumpadEnter:'a',KeyJ:'a',KeyZ:'a',KeyX:'b',KeyK:'b',ShiftLeft:'b',ShiftRight:'b'};
 function typing(e){var x=e.target;return x&&x.closest&&x.closest('input,textarea,select,[contenteditable]')}
 function onScreen(){var r=cv.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight}
 function allUp(){for(var k in K){K[k]=0}g.ptr.down=false}
 d.addEventListener('keydown',function(e){if(typing(e)||d.querySelector('.arc-modal'))return;if(!onScreen()&&mode!=='play')return;if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(mode==='profile'&&e.code==='Backspace'){mode='initials';slot=2;e.preventDefault();return}
  if(mode==='initials'&&e.code==='Backspace'){slot=Math.max(0,slot-1);e.preventDefault();return}
  if(mode==='initials'&&/^Key[A-Z]$/.test(e.code)){if(slot>2)slot=2;ini[slot]=e.code.slice(3);slot=slot+1;sfx('blip');e.preventDefault();return}
  if(e.code==='KeyP'||e.code==='Escape'){if(!e.repeat)pauseT();e.preventDefault();return}if(e.code==='KeyM'){if(!e.repeat)toggleMute();return}
  var dm=/^(Digit|Numpad)([1-9])$/.exec(e.code);if(dm&&mode==='play'){B['d'+dm[2]]=BUF;e.preventDefault();return}
  var k=KM[e.code];if(!k)return;e.preventDefault();if(e.repeat&&mode!=='initials')return;if(!K[k]){P[k]=1;B[k]=BUF}K[k]=1;key(k)});
 d.addEventListener('keyup',function(e){var k=KM[e.code];if(k)K[k]=0;if(e.key==='Shift'){K.b=0}});
 w.addEventListener('blur',function(){allUp();if(mode==='play')pauseT()});
 d.addEventListener('visibilitychange',function(){allUp();if(d.hidden&&mode==='play')pauseT()});
 function key(k){if(mode==='title'&&k==='a')begin();else if(mode==='pause'&&k==='a')mode='play';else if(mode==='done'&&k==='a'&&overT>.6)begin();else if(mode==='initials')iniKey(k);else if(mode==='profile')profKey(k)}
 function tap(p){if(mode==='title')begin();else if(mode==='pause')mode='play';else if(mode==='done'&&overT>.6)begin();else if(mode==='initials')iniTap(p);else if(mode==='profile')profTap(p);else if(mode==='play')g.taps.push(p)}
 function begin(){if(gate())return;if(w.__arcFit)setTimeout(w.__arcFit,30);for(var k in B)B[k]=0;g.score=0;g.lives=3;g.level=1;g.t=0;g.taps.length=0;g.hard=hard;mode='play';t0=Date.now();token=null;sfx('start');if(def.start)def.start(g);
  if(S2.enabled)S2.start(def.id)}
 function gid(){return def.id+(hard?'-hard':'')+(enh?'-e':'')}
 function gate(){return false}
 function pauseT(){if(mode==='play'){mode='pause';sfx('tick')}else if(mode==='pause')mode='play';syncBtns()}
 /* initials */
 var S2=w.FSGScores||{enabled:false},grade=LS.get('fsg-arc-grade','freshman'),level=LS.get('fsg-arc-level','fs1'),prow=0,lbRows=null;
 var GR=S2.GRADES||[['freshman','Freshman'],['sophomore','Sophomore'],['junior','Junior'],['senior','Senior']],LV=S2.LEVELS||[['fs1','Forensic Science 1','FS1'],['fs2','Forensic Science 2','FS2'],['as','Advanced Studies','AS']];
 function cyc(list,v,dir){var i=0;for(var k=0;k<list.length;k++)if(list[k][0]===v)i=k;return list[(i+dir+list.length)%list.length][0]}
 var AL='ABCDEFGHIJKLMNOPQRSTUVWXYZ';
 function iniKey(k){if(slot>2){if(k==='a')iniDone();else if(k==='left'){slot=2}return}var c=AL.indexOf(ini[slot]);
  if(k==='up'){ini[slot]=AL[(c+1)%26];sfx('blip')}else if(k==='down'){ini[slot]=AL[(c+25)%26];sfx('blip')}else if(k==='right'||k==='a'){slot++;sfx('tick')}else if(k==='left'){slot=Math.max(0,slot-1)}else if(k==='b'){slot=Math.max(0,slot-1)}}
 function iniTap(p){var y0=H*0.42;for(var i=0;i<3;i++){var cx=W/2+(i-1)*44;if(Math.abs(p.x-cx)<20){if(p.y>y0-44&&p.y<y0-8){slot=i;iniKey('up');return}if(p.y>y0+28&&p.y<y0+64){slot=i;iniKey('down');return}if(p.y>=y0-8&&p.y<=y0+28){slot=i;return}}}
  if(p.y>y0+74&&p.y<y0+106&&Math.abs(p.x-W/2)<50)iniDone()}
 function iniDone(){var s=ini.join('');if(badIni(s)){msg='TRY OTHER INITIALS';ini=['A','A','A'];slot=0;sfx('bad');return}LS.set('fsg-arc-ini',s);
  if(S2.enabled){mode='profile';prow=(LS.get('fsg-arc-grade',null)&&LS.get('fsg-arc-level',null))?2:0;msg='';sfx('tick');return}
  rank=addDev(gid(),s,g.score);mode='done';overT=0;msg='SAVED ON THIS DEVICE';msg2=rank?'DEVICE RANK #'+rank:'';sfx('coin');if(bd)bd.refresh()}
 function profKey(k){if(k==='up')prow=Math.max(0,prow-1);else if(k==='down')prow=Math.min(2,prow+1);else if(k==='left'||k==='right'){var dr=k==='left'?-1:1;if(prow===0)grade=cyc(GR,grade,dr);else if(prow===1)level=cyc(LV,level,dr);else if(k==='left'){mode='initials';slot=2;return}sfx('blip')}else if(k==='a'){if(prow<2){prow++;sfx('tick')}else profSave()}else if(k==='b'){mode='initials';slot=2}}
 function profTap(p){var rows=[96,146];for(var i=0;i<2;i++){if(p.y>rows[i]-8&&p.y<rows[i]+36){prow=i;var dr=p.x<W/2?-1:1;if(i===0)grade=cyc(GR,grade,dr);else level=cyc(LV,level,dr);sfx('blip');return}}
  if(p.y>196&&p.y<232&&Math.abs(p.x-W/2)<56){prow=2;profSave()}else if(p.y>=238&&p.y<=262&&Math.abs(p.x-W/2)<56){mode='initials';slot=2}}
 function profSave(){var s=ini.join('');LS.set('fsg-arc-grade',grade);LS.set('fsg-arc-level',level);rank=addDev(gid(),s,g.score);mode='done';overT=0;lbRows=null;msg='SAVING...';msg2='';sfx('coin');if(bd)bd.refresh();
  S2.submit(def.id,g.score,s,grade,level).then(function(j){if(j.ok){msg='SAVED TO THE TOP 25 LIST';msg2='RANK #'+j.rank+(j.rank>25?' (OUTSIDE TOP 25)':'');sfx('win');S2.top(def.id).then(function(r){if(r)lbRows=r});try{w.dispatchEvent(new Event('fsg-saved'))}catch(e){}}else{msg='SAVED ON THIS DEVICE ONLY';msg2=j.status===429?'TOO MANY TRIES, WAIT A MINUTE':(j.status===422?'SCORE NOT ACCEPTED':'LEADERBOARD OFFLINE')}})}
  /* loop */
 function frame(ts){var raw=(ts-last)/1000||0,dt=Math.min(.05,raw);last=ts;t+=dt;ctx.setTransform(SC,0,0,SC,0,0);ctx.imageSmoothingEnabled=enh;g.enh=enh;
  if(enh&&!host&&!hostFail&&w.FSG3D&&FSG3D.ready){try{host=FSG3D.arcade(cv,W,H,def.id)}catch(e){host=null}if(!host)hostFail=!w.FSG3D.supported();else{host.show(true);SC=3;cv.width=W*SC;cv.height=H*SC;ctx.setTransform(SC,0,0,SC,0,0)}}
  g.gl=!!(enh&&host&&!host.lost);if(host&&host.lost&&enh&&!fellBack){fellBack=true;setMode('classic',true);msw.querySelector('[data-gfx-note]').textContent='Switched to Classic: the 3D view stopped on this device.'}
  if(g.gl){ctx.clearRect(0,0,W,H);host.frame(g,mode,t,dt)}
  if(enh&&raw>0&&raw<1&&!d.hidden){ftA+=raw;ftN++;if(ftN>=150){if(ftA/ftN>.036&&!fellBack){fellBack=true;setMode('classic',true);msw.querySelector('[data-gfx-note]').textContent='Switched to Classic: this device ran Enhanced slowly.'}ftA=0;ftN=0}}
  if(mode==='play'){g.t+=dt;def.update(g,dt);g.taps.length=0;DR();postFX(dt);hud()}
  else if(mode==='pause'){DR();postFX(0);hud();dim();g.text('PAUSED',W/2,H*.42,{size:16,align:'center',color:'#2EE6FF'});if(t%1<.6)g.text('TAP OR PRESS START',W/2,H*.42+28,{align:'center'})}
  else if(mode==='over'){overT+=dt;DR();postFX(dt);hud();dim();g.text('GAME OVER',W/2,H*.4,{size:16,align:'center',color:'#FF3EA5'});g.text('SCORE '+fmt(g.score),W/2,H*.4+28,{align:'center'});if(overT>1.6){if(g.score>0){mode='initials';slot=0;msg=''}else{mode='done';overT=0;msg='NO SCORE THIS TIME';msg2=''}}}
  else if(mode==='initials'){drawIni()}
  else if(mode==='profile'){drawProf()}
  else if(mode==='done'){overT+=dt;drawDone()}
  else drawTitle();
  for(var k in P){P[k]=0;if(B[k]>0)B[k]-=dt}requestAnimationFrame(frame)}
 function DR(){if(enh&&def.drawE)def.drawE(g,ctx);else def.draw(g,ctx)}
 var bloomC=null,vigC=null,FX=[];
 function postFX(dt){if(!enh||FXO||g.gl)return;ctx.save();ctx.setTransform(1,0,0,1,0,0);
  for(var i=FX.length-1;i>=0;i--){var p=FX[i];p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.gr*dt;if(p.t>p.life){FX.splice(i,1);continue}var a=1-p.t/p.life;ctx.globalAlpha=a;ctx.fillStyle=p.c;ctx.beginPath();ctx.arc(p.x*SC,p.y*SC,p.r*SC*(.5+a*.5),0,7);ctx.fill()}ctx.globalAlpha=1;
  if(!bloomC){bloomC=d.createElement('canvas');bloomC.width=W/4;bloomC.height=H/4}var bc=bloomC.getContext('2d');bc.imageSmoothingEnabled=true;bc.clearRect(0,0,bloomC.width,bloomC.height);bc.drawImage(cv,0,0,bloomC.width,bloomC.height);
  ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.22;ctx.imageSmoothingEnabled=true;ctx.drawImage(bloomC,0,0,cv.width,cv.height);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  if(!vigC||vigC.width!==cv.width){vigC=d.createElement('canvas');vigC.width=cv.width;vigC.height=cv.height;var vc=vigC.getContext('2d'),gr=vc.createRadialGradient(cv.width*.5,cv.height*.42,cv.width*.25,cv.width*.5,cv.height*.5,cv.width*.85);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,10,.5)');vc.fillStyle=gr;vc.fillRect(0,0,cv.width,cv.height);var lg=vc.createLinearGradient(0,0,cv.width,cv.height);lg.addColorStop(0,'rgba(255,255,255,.07)');lg.addColorStop(.4,'rgba(255,255,255,0)');vc.fillStyle=lg;vc.fillRect(0,0,cv.width,cv.height)}
  ctx.drawImage(vigC,0,0);ctx.restore()}
 function burst(x,y,c,n,sp){if(!enh)return;if(g.gl&&host){host.burst(x,y,c,n);return}if(FXO&&FXO.burst){try{FXO.burst(x/W,y/H,[1,.85,.4],n||14)}catch(e){}return}n=n||14;sp=sp||70;for(var i=0;i<n;i++){var a=Math.random()*6.283,v=sp*(.4+Math.random()*.8);FX.push({x:x,y:y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-20,gr:90,r:1+Math.random()*1.8,c:c||'#FFD23F',t:0,life:.5+Math.random()*.5})}if(FX.length>400)FX.splice(0,FX.length-400)}
 function dim(){ctx.fillStyle=g.gl?'rgba(4,3,12,.5)':'rgba(4,3,12,.66)';ctx.fillRect(0,0,W,H)}
 function hud(){if(g.gl){var hg=ctx.createLinearGradient(0,0,0,16);hg.addColorStop(0,'rgba(8,10,24,.85)');hg.addColorStop(1,'rgba(8,10,24,0)');ctx.fillStyle=hg;ctx.fillRect(0,0,W,16)}else{ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillRect(0,0,W,14)}g.text('SCORE '+fmt(g.score),4,3,{color:'#5BFF6A'});var hi=Math.max(g.score,(devScores(gid())[0]||{s:0}).s);g.text('HI '+fmt(hi),W-4,3,{align:'right',color:'#F27A1A'});if(def.hud)def.hud(g,ctx)}
 function bg(){if(g.gl){var vg=ctx.createLinearGradient(0,0,0,H);vg.addColorStop(0,'rgba(6,6,18,.72)');vg.addColorStop(.35,'rgba(6,6,18,.25)');vg.addColorStop(.7,'rgba(6,6,18,.3)');vg.addColorStop(1,'rgba(6,6,18,.8)');ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);return}var gr=ctx.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#14072E');gr.addColorStop(1,'#020208');ctx.fillStyle=gr;ctx.fillRect(0,0,W,H);ctx.strokeStyle='rgba(255,62,165,.35)';ctx.lineWidth=1;for(var i=0;i<9;i++){var y=H*.62+i*i*2.2;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}for(var j=-8;j<=8;j++){ctx.beginPath();ctx.moveTo(W/2+j*14,H*.62);ctx.lineTo(W/2+j*60,H);ctx.stroke()}}
 function drawTitle(){bg();var hue=(t*80)%360,ln=(def.title||'').split('\n');ln.forEach(function(s,i){if(g.gl){var tg=ctx.createLinearGradient(0,22+i*22,0,44+i*22);tg.addColorStop(0,'#FFFFFF');tg.addColorStop(.5,'#9FF3FF');tg.addColorStop(1,'#2E8BFF');g.text(s,W/2,24+i*22,{size:15,align:'center',color:tg})}else g.text(s,W/2,26+i*22,{size:16,align:'center',color:'hsl('+hue+',100%,65%)',sh:'#1B3BFF'})});
  if(def.sub)g.text(def.sub,W/2,30+ln.length*22,{align:'center',color:'#CFCBEA'});
  var ph=Math.floor(t/5)%2;ctx.save();ctx.beginPath();ctx.rect(14,96,W-28,140);ctx.clip();
  if(g.gl&&ph===0){}else if(g.gl){ctx.fillStyle='rgba(8,12,30,.6)';ctx.fillRect(40,96,W-80,124)}if(g.gl&&ph===0){}else if(ph===0&&def.attract){def.attract(g,ctx,t)}else{var a=devScores(gid()).slice(0,6);g.text('HIGH SCORES',W/2,104,{align:'center',color:'#2EE6FF'});if(!a.length)g.text('NO SCORES YET',W/2,140,{align:'center',color:'#8F89B8'});a.forEach(function(r,i){g.text((i+1)+'. '+r.i,W/2-64,124+i*16,{color:i?'#fff':'#FFD23F'});g.text(fmt(r.s),W/2+64,124+i*16,{align:'right',color:i?'#fff':'#FFD23F'})})}
  ctx.restore();if(t%1.1<.7)g.text('PRESS START',W/2,H-62,{size:10,align:'center',color:'#FF3EA5'});g.text('TAP SCREEN OR PRESS SPACE',W/2,H-44,{align:'center',color:'#CFCBEA'});g.text((hard?'HARD MODE  ':'')+'FORENSIC SCIENCE GAMES',W/2,H-18,{align:'center',color:'#6F69A0'})}
 function tri(x,y,up,c){ctx.fillStyle=c;ctx.beginPath();if(up){ctx.moveTo(x,y);ctx.lineTo(x-12,y+14);ctx.lineTo(x+12,y+14)}else{ctx.moveTo(x,y+14);ctx.lineTo(x-12,y);ctx.lineTo(x+12,y)}ctx.fill()}
 function drawIni(){bg();g.text('NEW HIGH SCORE',W/2,24,{size:12,align:'center',color:'hsl('+((t*120)%360)+',100%,65%)'});g.text(fmt(g.score),W/2,48,{size:16,align:'center',color:'#5BFF6A'});g.text('ENTER YOUR INITIALS',W/2,80,{align:'center',color:'#2EE6FF'});
  var y0=H*.42;for(var i=0;i<3;i++){var cx=W/2+(i-1)*44,on=i===slot;tri(cx,y0-38,true,on?'#FF3EA5':'#4A4380');tri(cx,y0+34,false,on?'#FF3EA5':'#4A4380');ctx.fillStyle=on?'#22305A':'#120F24';ctx.fillRect(cx-17,y0-12,34,36);if(!on||t%.6<.4)g.text(ini[i],cx,y0-4,{size:20,align:'center',color:on?'#fff':'#CFCBEA'});if(on)g.rect(cx-14,y0+20,28,2,t%.6<.4?'#FF3EA5':'#120F24')}
  var ok=slot>2;ctx.fillStyle=ok?'#FF3EA5':'#2A2350';ctx.fillRect(W/2-48,y0+76,96,28);g.text('END',W/2,y0+86,{size:10,align:'center',color:ok&&t%.6<.4?'#120F24':'#fff'});
  g.text('\u2191\u2193 LETTER  \u2192 NEXT  SPACE OK',W/2,H-40,{align:'center',color:'#8F89B8'});g.text('OR TYPE A-Z.  TAP ARROWS ON PHONE',W/2,H-26,{align:'center',color:'#8F89B8'});if(msg)g.text(msg,W/2,H-58,{align:'center',color:'#FF8A8A'})}
 function row(y,lab,val,on){g.text(lab,W/2,y-6,{size:8,align:'center',color:'#2EE6FF'});ctx.fillStyle=on?'#22305A':'#120F24';ctx.fillRect(18,y+6,W-36,28);if(on){ctx.strokeStyle='#FF3EA5';ctx.strokeRect(18,y+6,W-36,28)}tri2(30,y+20,false,on?'#FF3EA5':'#4A4380');tri2(W-30,y+20,true,on?'#FF3EA5':'#4A4380');g.text(val,W/2,y+16,{size:9,align:'center',color:on?'#fff':'#CFCBEA'})}
 function tri2(x,y,right,c){ctx.fillStyle=c;ctx.beginPath();if(right){ctx.moveTo(x+6,y);ctx.lineTo(x-4,y-7);ctx.lineTo(x-4,y+7)}else{ctx.moveTo(x-6,y);ctx.lineTo(x+4,y-7);ctx.lineTo(x+4,y+7)}ctx.fill()}
 function drawProf(){bg();g.text('SAVE TO TOP 25',W/2,16,{size:12,align:'center',color:'hsl('+((t*120)%360)+',100%,65%)'});g.text(fmt(g.score)+'  '+ini.join(''),W/2,44,{size:14,align:'center',color:'#5BFF6A'});g.text('NO NAMES. INITIALS ONLY.',W/2,66,{align:'center',color:'#8F89B8'});
  row(96,'GRADE',(GR.filter(function(x){return x[0]===grade})[0]||GR[0])[1].toUpperCase(),prow===0);row(146,'COURSE',(LV.filter(function(x){return x[0]===level})[0]||LV[0])[1].toUpperCase(),prow===1);
  ctx.fillStyle=prow===2?'#FF3EA5':'#2A2350';ctx.fillRect(W/2-56,200,112,30);g.text('SAVE',W/2,210,{size:10,align:'center',color:prow===2&&t%.6<.4?'#120F24':'#fff'});g.text('BACK TO INITIALS',W/2,246,{align:'center',color:'#8F89B8'});
  g.text('ARROWS OR TAP TO CHANGE',W/2,H-30,{align:'center',color:'#8F89B8'});g.text('SPACE OR TAP SAVE',W/2,H-16,{align:'center',color:'#8F89B8'})}
 function drawDone(){bg();g.text('SCORE',W/2,30,{size:10,align:'center',color:'#CFCBEA'});g.text(fmt(g.score),W/2,48,{size:20,align:'center',color:'#5BFF6A'});g.text(ini.join(''),W/2,80,{size:12,align:'center',color:'#FFD23F'});g.text(msg,W/2,112,{align:'center',color:'#2EE6FF'});if(msg2)g.text(msg2,W/2,128,{align:'center',color:'#fff'});
  var a=(lbRows&&lbRows.length?lbRows:devScores(gid())).slice(0,5);a.forEach(function(r,i){var me=r.s===g.score&&r.i===ini.join('');g.text((i+1)+'. '+r.i,W/2-60,156+i*14,{color:me?'#5BFF6A':'#CFCBEA'});g.text(fmt(r.s),W/2+60,156+i*14,{align:'right',color:me?'#5BFF6A':'#CFCBEA'})});
  if(overT>.6&&t%1.1<.7)g.text('PLAY AGAIN?',W/2,H-50,{size:10,align:'center',color:'#FF3EA5'});g.text('TAP OR PRESS START',W/2,H-32,{align:'center',color:'#CFCBEA'})}
 /* toolbar */
 var bP=d.getElementById('arc-pause'),bM=d.getElementById('arc-mute'),bH=d.getElementById('arc-hard');
 function toggleMute(){muted=!muted;LS.set('fsg-arc-mute',muted);syncBtns()}
 function syncBtns(){if(bM){bM.textContent='Sound: '+(muted?'Off':'On');bM.setAttribute('aria-pressed',!muted)}if(bP)bP.textContent=mode==='pause'?'Resume':'Pause';if(bH){bH.textContent='Difficulty: '+(hard?'Hard':'Normal');bH.setAttribute('aria-pressed',hard)}}
 if(bP)bP.onclick=function(){pauseT()};if(bM)bM.onclick=toggleMute;
 var scrEl=cv.closest('.arc-screen'),fsOK=scrEl&&(d.fullscreenEnabled||d.webkitFullscreenEnabled)&&(scrEl.requestFullscreen||scrEl.webkitRequestFullscreen);
 if(false&&bP&&bP.parentNode&&!d.getElementById('arc-fs')){var bF=d.createElement('button');bF.type='button';bF.className='arc-btn';bF.id='arc-fs';bF.textContent='Full screen';bF.setAttribute('aria-pressed','false');bP.parentNode.insertBefore(bF,bP.nextSibling);
  bF.onclick=function(){var on=d.fullscreenElement||d.webkitFullscreenElement;try{if(on){(d.exitFullscreen||d.webkitExitFullscreen).call(d)}else{(scrEl.requestFullscreen||scrEl.webkitRequestFullscreen).call(scrEl)}}catch(e){}};
  var fsc=function(){var on=!!(d.fullscreenElement||d.webkitFullscreenElement);bF.textContent=on?'Exit full screen':'Full screen';bF.setAttribute('aria-pressed',on)};d.addEventListener('fullscreenchange',fsc);d.addEventListener('webkitfullscreenchange',fsc)}
 function fitView(){var top=(d.querySelector('.arc-modesw')||scrEl);if(!top)return;var r=top.getBoundingClientRect(),bar=d.querySelector('.arc-bar'),br=bar?bar.getBoundingClientRect():r;if(d.fullscreenElement||d.webkitFullscreenElement)return;if(r.top<0||br.bottom>w.innerHeight||r.top>60)w.scrollBy({top:r.top-8,left:0,behavior:'instant'})}
 w.__arcFit=fitView;
 if(bH)bH.onclick=function(){if(!acct.full){var n=d.getElementById('arc-hard-note');if(n){n.hidden=false}return}hard=!hard;mode='title';syncBtns();if(bd)bd=board(d.getElementById('arc-board'),def.id)};
 if(!def.drawE&&w.FSGEnhancedNone&&FSGEnhancedNone.attach){try{FXO=FSGEnhancedNone.attach(cv,{theme:def.theme||THM[def.id]||'stage',hud:.044,shadow:def.id==='evidence-locker'?0:1,tilt:function(){return mode==='play'?(TILT[def.id]||.08):.05}})}catch(e){FXO=null}}
 var be=d.getElementById('arc-board');if(be)bd=board(be,def.id);setMode((w.FSGEnhancedNone&&FSGEnhancedNone.mode?FSGEnhancedNone.mode()==='enhanced':LS.get('fsg-arc-gfx',hasGL()?'enh':'classic')==='enh')?'enh':'classic',true);syncBtns();
 me().then(function(j){acct=j||{}});
 var qs=new URLSearchParams(location.search);if(qs.get('demo')){var dm=qs.get('demo');if(dm==='play'){begin();}if(dm==='initials'){g.score=+(qs.get('s')||1234);mode='initials'}}
 (d.fonts&&d.fonts.load?d.fonts.load('8px "PS2P"').catch(function(){}):Promise.resolve()).then(function(){requestAnimationFrame(frame)})}
w.FSGArcade={run:run,board:board,me:me,sfx:sfx,badIni:badIni,BLOCK:BLOCK,profile:profileModal,dev:devScores,addDev:addDev,post:post,fmt:fmt,esc:esc}})();
