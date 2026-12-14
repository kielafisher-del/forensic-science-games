/* Retro Riff: an 8-bit rhythm game. Public-domain and original tunes arranged in code as chiptune, synthesized with WebAudio.
   Song data and chart builder live in songs.js (window.RIFF_LIB). No recordings or samples are used. Fictional code-named musicians.
   Roster: window.RIFF_ROSTER {house:{slot:token}, p:{token:{c:code, lk:[skin,hair,hairColor,shirt,acc], a:{tim,stk,star,sty}}}}.
   Gameplay (v3): tempo 0.5x-2x, combo multiplier, chords, hold notes, star power, and a performance.now clock with a latency offset.
   Scores stay on this site's board (FSGScores). No outside site, account, or paywall. */
(function(){
"use strict";
var R=window.RIFF_ROSTER,cv=document.getElementById("rr-canvas");if(!R||!cv||!window.RIFF_LIB)return;
var W=320,H=400,ctx=cv.getContext("2d");
var RFX=null,x0R=(320-52*5)/2;
var PL=window.FSGPolish;if(PL)ctx=PL.fit(cv,W,H,{maxH:function(){var narrow=window.matchMedia&&window.matchMedia("(max-width:820px)").matches;if(!narrow)return 0;return Math.max(220,(window.innerHeight||800)-548);}});else{cv.width=W;cv.height=H;ctx.imageSmoothingEnabled=false}
var ov=document.getElementById("rr-ov"),q=new URLSearchParams(location.search),local=/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
var LANES=[["LG","LEAD","#e4572e"],["RG","RHYTHM","#F27A1A"],["BS","BASS","#2a9d8f"],["DR","DRUMS","#4d7cfe"],["KY","KEYS","#b55dde"]];
var KEYS={d:0,f:1,j:2,k:3,l:4,"1":0,"2":1,"3":2,"4":3,"5":4};
var SLOTN={LV:"VOX",LG:"LEAD",RG:"RHYTHM",BS:"BASS",DR:"DRUMS",KY:"KEYS",WC:"WILD"};
var HIT_Y=352,TOP_Y=78,TRAVEL=1.6;/* TRAVEL is set per song in start() */
/* ---------- band ---------- */
var band={},drafted=false;
["LV","LG","RG","BS","DR","KY","WC"].forEach(function(s){if(!band[s]&&!(drafted&&s==="WC"))band[s]=R.house[s]});
function M(s){return band[s]?R.p[band[s]]:null}
/* ---------- songs ---------- */
var LIB=window.RIFF_LIB;if(!LIB)return;
var SONGS=LIB.songs,CATS=LIB.cats,curCat="",curLv=0;
try{var sc=localStorage.getItem("fsg-riff-cat");if(sc&&CATS.indexOf(sc)>-1)curCat=sc;var sl=localStorage.getItem("fsg-riff-lv");if(sl!==null&&+sl>=-1&&+sl<=2)curLv=+sl}catch(e){}
SONGS.forEach(function(S){S.name=S.t.toUpperCase();S.build=null});
function inCat(){return SONGS.filter(function(s){return(!curCat||s.cat===curCat)&&(curLv<0||levelOf(s)===curLv)})}
/* ---------- audio: square lead, triangle bass, 25% pulse stabs, noise drums, all synthesized (no samples) ---------- */
var AC=null,master=null,noiseBuf=null,muted=false;
function mkNoise(c){var b=c.createBuffer(1,Math.floor(c.sampleRate*0.6),c.sampleRate),d=b.getChannelData(0),s=7;for(var i=0;i<d.length;i++){s=(s*1664525+1013904223)>>>0;d[i]=s/2147483648-1}return b}
function pulseWave(c){if(c._pw)return c._pw;var n=48,re=new Float32Array(n),im=new Float32Array(n);for(var k=1;k<n;k++)re[k]=2/(k*Math.PI)*Math.sin(k*Math.PI*0.25);c._pw=c.createPeriodicWave(re,im);return c._pw}
function audio(){if(AC)return;try{AC=new (window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=muted?0:0.22;master.connect(AC.destination);noiseBuf=mkNoise(AC)}catch(e){AC=null}}
function tone(c,dest,type,f,at,d,v){var o=c.createOscillator(),g=c.createGain(),a=0.006,end=at+Math.max(0.04,d);
 if(type==="pulse")o.setPeriodicWave(pulseWave(c));else o.type=type;o.frequency.value=f;
 g.gain.setValueAtTime(0.0001,at);g.gain.linearRampToValueAtTime(v,at+a);g.gain.setValueAtTime(v*0.85,Math.max(at+a,end-0.02));g.gain.exponentialRampToValueAtTime(0.0005,end+0.03);
 o.connect(g);g.connect(dest);o.start(at);o.stop(end+0.05)}
function drum(c,dest,nb,k,at){if(k==="k"){var o=c.createOscillator(),g=c.createGain();o.frequency.setValueAtTime(150,at);o.frequency.exponentialRampToValueAtTime(40,at+0.12);g.gain.setValueAtTime(0.7,at);g.gain.exponentialRampToValueAtTime(0.001,at+0.15);o.connect(g);g.connect(dest);o.start(at);o.stop(at+0.16);return}
 var s=c.createBufferSource(),g2=c.createGain(),fl=c.createBiquadFilter();s.buffer=nb;fl.type=k==="h"?"highpass":"bandpass";fl.frequency.value=k==="h"?7000:k==="c"?5000:1800;var d=k==="h"?0.04:k==="c"?0.6:0.12;
 g2.gain.setValueAtTime(k==="h"?0.2:0.5,at);g2.gain.exponentialRampToValueAtTime(0.001,at+d);s.connect(fl);fl.connect(g2);g2.connect(dest);s.start(at);s.stop(at+d+0.02)}
function playEv(c,dest,nb,k,e,at,star,dm){dm=dm||1;
 if(k==="lead")tone(c,dest,star?"sawtooth":"square",e.f,at,Math.max(0.05,e.d*dm*0.95-0.01),star?0.12:0.15);
 else if(k==="bass")tone(c,dest,"triangle",e.f,at,Math.max(0.06,e.d*dm*0.96-0.01),0.5);
 else if(k==="stab"){e.fs.forEach(function(f){tone(c,dest,"pulse",f,at,Math.max(0.05,e.d*dm*0.85),0.045)})}
 else drum(c,dest,nb,e.k,at)}
/* ---------- settings: tempo, scroll speed, latency offset (saved on this device) ---------- */
var RATES=[0.5,0.75,1,1.25,1.5,2],RATE=1,SCROLL=1,OFFSET=0,LVMUL=[1,1.2,1.4];
try{var rs0=+localStorage.getItem("fsg-riff-speed");if(RATES.indexOf(rs0)>-1)RATE=rs0;var ss0=+localStorage.getItem("fsg-riff-scroll");if(RATES.indexOf(ss0)>-1)SCROLL=ss0;var os0=+localStorage.getItem("fsg-riff-offset");if(isFinite(os0)&&Math.abs(os0)<=300)OFFSET=Math.round(os0)}catch(e){}
function saveSet(){try{localStorage.setItem("fsg-riff-speed",RATE);localStorage.setItem("fsg-riff-scroll",SCROLL);localStorage.setItem("fsg-riff-offset",OFFSET)}catch(e){}}
function rateLbl(r){return String(r)+"x"}
/* score factor: slower tempo scores less, faster scores more (half rate above 1x), harder charts score more */
function sfOf(){var lv=G&&G.chart&&G.chart.lv!=null?G.chart.lv:1;return (RATE<1?RATE:1+(RATE-1)*0.5)*LVMUL[Math.max(0,Math.min(2,lv))]}
/* ---------- chart decoration: chords and hold notes, seeded per song so a chart is always the same ---------- */
function rngS(str){var h=2166136261;for(var i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}return function(){h+=0x6D2B79F5;var t=Math.imul(h^h>>>15,1|h);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
var DENS=[{ch:.08,ho:.16,k:1,dual:0},{ch:.16,ho:.2,k:2,dual:.3},{ch:.26,ho:.26,k:2,dual:.5}];
function starFix(N){var runs=[],i=0;while(i<N.length){if(N[i].star){var j=i;while(j+1<N.length&&N[j+1].star)j++;runs.push([i,j]);i=j+1}else i++}
 runs.forEach(function(r,k){var need=4-(r[1]-r[0]+1),lo=k?runs[k-1][1]+1:0,hi=k<runs.length-1?runs[k+1][0]-1:N.length-1;
  while(need>0&&r[0]-1>=lo&&N[r[0]].t-N[r[0]-1].t<3){r[0]--;N[r[0]].star=true;need--}
  while(need>0&&r[1]+1<=hi&&N[r[1]+1].t-N[r[1]].t<3){r[1]++;N[r[1]].star=true;need--}});
 function fill(fromT,toT){var guard=0;while(toT-fromT>14&&guard++<8){var idx=-1;for(var qi=0;qi<N.length-3;qi++){if(N[qi].t>=fromT+9&&!N[qi].star&&!N[qi+1].star&&!N[qi+2].star&&!N[qi+3].star&&N[qi+3].t<toT-1&&N[qi+3].t-N[qi].t<4){idx=qi;break}}
  if(idx<0)break;for(qi=idx;qi<idx+4;qi++)N[qi].star=true;fromT=N[idx+3].t}}
 if(N.length>=6){var prev=N[0].t,runs2=[],i2=0;while(i2<N.length){if(N[i2].star){var j2=i2;while(j2+1<N.length&&N[j2+1].star)j2++;runs2.push([N[i2].t,N[j2].t]);i2=j2+1}else i2++}
  runs2.forEach(function(r){fill(prev,r[0]);prev=r[1]});fill(prev,N[N.length-1].t)}}
function decorate(c,S){var lv=Math.max(0,Math.min(2,c.lv||0)),D=DENS[lv],rnd=rngS(S.id+":"+lv),i,j;
 var N=c.notes.slice().sort(function(a,b){return a.t-b.t||a.l-b.l}).map(function(n){return{t:n.t,l:n.l,star:!!n.star,h:0,len:0,te:n.t}});
 starFix(N);
 for(i=4;i<N.length-1;i++){var n=N[i];if(n.star||rnd()>D.ho)continue;j=Math.min(N.length-1,i+(D.k>1&&rnd()<.55?D.k:1));var span=N[j].t-n.t,len=Math.min(2.4,span-0.25);if(len<0.5)continue;n.len=len;n.te=n.t+len;i=j}
 var extra=[],lastCh=-9;
 for(i=4;i<N.length;i++){var a=N[i];if(a.t-lastCh<0.45||rnd()>D.ch)continue;
  var aEnd=a.len?a.te:a.t+0.05,busy={};N.forEach(function(x){if(x.len&&x!==a&&x.t<aEnd&&x.te>a.t-0.05)busy[x.l]=1});
  var cand=[0,1,2,3,4].filter(function(l){return l!==a.l&&!busy[l]});if(!cand.length)continue;
  var far=cand.filter(function(l){return Math.abs(l-a.l)>=2});if(far.length&&rnd()<.6)cand=far;var l2=cand[Math.floor(rnd()*cand.length)];
  var b={t:a.t,l:l2,star:false,h:0,len:0,te:a.t};
  if(a.len&&rnd()<D.dual){b.len=a.len;b.te=a.te}
  else if(!a.len&&rnd()<D.dual*.35){var nx=N[i+1],spn=nx?nx.t-a.t:0;if(spn>0.9){b.len=Math.min(1.4,spn-0.3);b.te=b.t+b.len}}
  extra.push(b);lastCh=a.t}
 N=N.concat(extra).sort(function(a,b){return a.t-b.t||a.l-b.l});
 var out=[];
 N.forEach(function(n){var used={};out.forEach(function(x){if(Math.abs(x.t-n.t)<0.02)used[x.l]=1;if(x.len&&x.t<n.t&&x.te+0.08>n.t)used[x.l]=1});
  if(used[n.l]){var alt=[0,1,2,3,4].filter(function(l){return!used[l]});if(!alt.length)return;alt.sort(function(p,q2){return Math.abs(p-n.l)-Math.abs(q2-n.l)});n.l=alt[0]}
  out.push(n)});
 var sr=out.filter(function(n){return n.star}),gi=0;while(gi<sr.length){var gj=gi;while(gj+1<sr.length&&sr[gj+1].t-sr[gj].t<2.5)gj++;for(var gk=gi;gk<=gj;gk++)sr[gk].sg=gj-gi+1;gi=gj+1}
 out.forEach(function(n,k){n.pair=-1;for(var qi=0;qi<out.length;qi++)if(qi!==k&&Math.abs(out[qi].t-n.t)<0.001)n.pair=out[qi].l});
 c.notes=out;return c}
/* ---------- state ---------- */
var G=window.RetroRiff={band:band,songs:SONGS,phase:"title",keysDown:{},laneIn:{0:{},1:{},2:{},3:{},4:{}},holding:{},notes:[]};
function abil(s,a){var m=M(s);return m?m.a[a]:5}
var NOW=document.getElementById("rr-now");
function nowLine(S){if(!NOW)return;NOW.innerHTML=S?(S.cat==="Originals"||/^Original/.test(S.pd||"")?"<b>Now playing:</b> "+esc(S.t)+", an original tune made for this game. No recordings are used.":"<b>Now playing:</b> "+esc(S.t)+" by "+esc(S.c)+" ("+esc(S.y)+"). Public domain: "+esc(S.pd)+". 8-bit arrangement made for this game; no recordings are used."):"<b>Pick a category and a song.</b> Every tune is arranged here as 8-bit chiptune, with the composer and year shown for each."}
/* clock: song position is anchored to performance.now(), so it never depends on the frame rate. sp(realTime) = sA + (realTime - rA) * RATE */
function pnow(){return performance.now()/1000}
function spAt(rt){return G.sA+(rt-G.rA)*RATE}
function paused(){return !!(PL&&PL.paused)}
function now(){return G.phase==="play"&&paused()&&G.pt!=null?G.pt:spAt(pnow())}
G.sp=now;G.sf=function(){return sfOf()};
function setRate(r){if(RATES.indexOf(r)<0)return;var t=G.phase==="play"&&!paused()?spAt(pnow()):0;RATE=r;if(G.phase==="play"&&!paused()){G.sA=t;G.rA=pnow()}saveSet();syncSpeed();if(G.phase==="title")menu()}
function setScroll(r){if(RATES.indexOf(r)<0)return;SCROLL=r;saveSet();syncSpeed()}
function setOffset(ms){OFFSET=Math.max(-300,Math.min(300,Math.round(ms)));saveSet();syncSpeed()}
G.setRate=setRate;G.setScroll=setScroll;G.setOffset=setOffset;G.rate=function(){return RATE};G.scroll=function(){return SCROLL};G.offset=function(){return OFFSET};
var SPD=document.getElementById("rr-speed");
function syncSpeed(){if(!SPD)return;SPD.querySelectorAll("[data-rate]").forEach(function(b){b.setAttribute("aria-pressed",String(+b.dataset.rate===RATE))});var s=SPD.querySelector("#rr-scroll");if(s)s.value=String(SCROLL);var o=SPD.querySelector("#rr-off");if(o)o.textContent=(OFFSET>0?"+":"")+OFFSET+" ms";var f=SPD.querySelector("#rr-sf");if(f)f.textContent="Score x"+sfOf().toFixed(2)}
function buildSpeedBar(){if(!SPD)return;SPD.innerHTML='<div class="rr-sp-row"><b class="rr-sp-l">TEMPO</b><div class="rr-sp-b" role="group" aria-label="Song tempo">'+RATES.map(function(r){return'<button type="button" data-rate="'+r+'" aria-pressed="false">'+rateLbl(r)+'</button>'}).join("")+'</div></div><div class="rr-sp-row rr-sp-row2"><label class="rr-sp-l" for="rr-scroll">SCROLL</label><select id="rr-scroll" aria-label="Note scroll speed">'+RATES.map(function(r){return'<option value="'+r+'">'+rateLbl(r)+'</option>'}).join("")+'</select><span class="rr-sp-l">LATENCY <b id="rr-off">0 ms</b></span><button type="button" id="rr-cal">CALIBRATE</button><span class="rr-sp-sf" id="rr-sf"></span></div>';
 SPD.addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;if(b.dataset.rate)setRate(+b.dataset.rate);else if(b.id==="rr-cal"){if(G.phase==="title"||G.phase==="results")calib()}});
 SPD.addEventListener("change",function(e){if(e.target.id==="rr-scroll")setScroll(+e.target.value)});syncSpeed()}
function start(i){audio();if(AC&&AC.state==="suspended")AC.resume();var S=SONGS[i],c=decorate(LIB.build(S),S);
 var stk=LANES.reduce(function(a,l){return a+abil(l[0],"stk")},0)/5;
 G.song=S;G.chart=c;TRAVEL=c.travel;G.notes=c.notes;G.sched={lead:0,bass:0,stab:0,drum:0};
 G.win=LANES.map(function(l){return c.win*(0.75+0.05*abil(l[0],"tim"))});
 G.step=Math.max(6,Math.min(12,Math.round(10-(stk-5)*0.6)));G.starDur=4+0.6*abil("LV","star");G.shields=M("WC")?Math.floor(abil("WC","sty")/3):0;
 if(window.FSGScores&&FSGScores.enabled)FSGScores.start(gidOf(S));
 G.score=0;G.combo=0;G.maxCombo=0;G.mult=1;G.perfect=0;G.great=0;G.good=0;G.miss=0;G.meter=0;G.starOn=0;G.fx=[];G.lastJ="";G.lastJt=-9;G.shieldUsed=0;
 G.starTot=1;G.starFx=-9;G.lmt=-9;G.holding={};G.laneIn={0:{},1:{},2:{},3:{},4:{}};G.holdTicks=0;G.holdDone=0;G.holdBroken=0;G.chordHits=0;G.breakFx=null;G.multFx=null;G.minRate=RATE;G.maxRate=RATE;G.t0r=pnow();
 G.rA=pnow();G.sA=-(c.lead_in||0)*RATE;G.pt=null;G.lt=null;G.phase="play";ov.hidden=true;ov.innerHTML="";nowLine(S);syncSpeed()}
function multOf(c){return c>=3*G.step?4:c>=2*G.step?3:c>=G.step?2:1}
function addCombo(n){G.combo+=n;if(G.combo>G.maxCombo)G.maxCombo=G.combo;var m=multOf(G.combo);if(m>G.mult){G.multFx={t:pnow(),m:m}}G.mult=m}
function breakCombo(why){var lost=G.combo;G.combo=0;G.mult=1;G.lastJ=why||"MISS";G.lastJt=pnow();if(lost>=2)G.breakFx={t:pnow(),lost:lost}}
function pts(base){var p=Math.round(base*G.mult*(G.starOn>0?2:1)*sfOf());G.score+=p;return p}
/* judgement: PERFECT <= 30% of the lane window, GREAT <= 62%, GOOD <= 100%. Real-time windows, so tempo never widens them. */
function judge(l,sp){var best=null,bd=9,w=G.win[l]*RATE;for(var i=0;i<G.notes.length;i++){var n=G.notes[i];if(n.h||n.l!==l)continue;if(n.t-sp>w)break;var d=Math.abs(n.t-sp);if(d<=w&&d<bd){bd=d;best=n}}
 if(!best){G.fx.push({l:l,t:pnow(),k:"x"});return}
 var fr=bd/w,k=fr<=0.3?"p":fr<=0.62?"r":"g";best.h=k==="p"?3:k==="r"?2:1;
 if(k==="p")G.perfect++;else if(k==="r")G.great++;else G.good++;
 if(best.pair>=0)G.chordHits++;
 addCombo(1);if(best.star)G.meter=Math.min(100,G.meter+(best.sg?Math.min(30,60/best.sg):12.5));
 pts(k==="p"?100:k==="r"?80:50);G.lastJ=k==="p"?"PERFECT":k==="r"?"GREAT":"GOOD";G.lastJt=pnow();G.fx.push({l:l,t:pnow(),k:k});
 if(RFX)RFX.burst((x0R+l*52+26)/W,352/H,k==="p"?[[1,.85,.65],[.7,.9,1]]:[.8,.8,1],k==="p"?14:7,k==="p"?.2:.12);
 if(best.len>0){best.hold=1;best.nt=best.t+HTICK*RATE;G.holding[l]=best}}
var HTICK=0.12;/* real seconds between hold ticks */
function tickUp(n,upto){var lim=Math.min(upto,n.te);while(n.nt<=lim+1e-9){addCombo(1);pts(12);G.holdTicks++;n.nt+=HTICK*RATE}}
function endHold(l,sp,released){var n=G.holding[l];if(!n)return;delete G.holding[l];tickUp(n,sp);
 if(!released||sp>=n.te-0.1*RATE){n.hold=2;G.holdDone++;pts(60);G.lastJ="HOLD!";G.lastJt=pnow();G.fx.push({l:l,t:pnow(),k:"h"})}
 else{n.hold=-1;G.holdBroken++;if(G.shields>G.shieldUsed&&G.combo>0){G.shieldUsed++;G.lastJ="SAVED";G.lastJt=pnow()}else breakCombo("DROPPED")}}
function laneHeld(l){for(var k in G.laneIn[l])return true;return false}
G.laneHeld=laneHeld;
/* input: each key or touch is its own source on its lane, so chords and holds never interfere */
function evT(e){var ts=e&&e.timeStamp;var pn=performance.now();return (ts>0&&Math.abs(ts-pn)<5000?ts:pn)/1000}
function down(l,src,rt){if(G.phase!=="play"||paused())return;if(!G.laneIn[l])G.laneIn[l]={};if(G.laneIn[l][src])return;G.laneIn[l][src]=1;G.keysDown[l]=performance.now();judge(l,spAt(rt-OFFSET/1000))}
function up(l,src,rt){if(!G.laneIn||!G.laneIn[l]||!G.laneIn[l][src])return;delete G.laneIn[l][src];if(G.phase==="play"&&G.holding[l]&&!laneHeld(l))endHold(l,spAt(rt-OFFSET/1000),true)}
function releaseAll(){if(!G.laneIn)return;var rt=pnow();for(var l=0;l<5;l++){G.laneIn[l]={};if(G.holding&&G.holding[l]&&G.phase==="play")endHold(l,spAt(rt-OFFSET/1000),true)}}
function press(l){down(l,"api",pnow());setTimeout(function(){up(l,"api",pnow())},90)}
function release(l){up(l,"api",pnow())}
function star(){if(G.phase==="play"&&!paused()&&G.meter>=50&&G.starOn<=0){G.starTot=Math.max(5,G.starDur*G.meter/100);G.starOn=G.starTot;G.meter=0;G.lastJ="STAR POWER";G.lastJt=pnow();G.starFx=pnow();G.fx.push({l:2,t:pnow(),k:"s"})}}
G.press=press;G.release=release;G.down=down;G.up=up;G.star=star;G.start=start;
function update(){if(G.phase!=="play"||paused())return;var rt=pnow(),t=spAt(rt);
 if(AC&&!muted){var ahead=t+0.25*RATE,dm=1/RATE;["lead","bass","stab","drum"].forEach(function(k){var arr=G.chart[k];while(G.sched[k]<arr.length&&arr[G.sched[k]].t<ahead){var e=arr[G.sched[k]++],at=AC.currentTime+Math.max(0,(e.t-t)/RATE);playEv(AC,master,noiseBuf,k,e,at,G.starOn>0,dm)}})}
 for(var i=0;i<G.notes.length;i++){var n=G.notes[i];if(n.h)continue;if(n.t>t)break;if(t-n.t>G.win[n.l]*RATE){n.h=-1;
  if(G.shields>G.shieldUsed&&G.combo>0){G.shieldUsed++;G.lastJ="SAVED";G.lastJt=pnow()}else breakCombo("MISS");G.miss++}}
 for(var l=0;l<5;l++){var hn=G.holding[l];if(!hn)continue;
  if(t>=hn.te){endHold(l,hn.te,false);continue}
  if(!laneHeld(l)){endHold(l,t,true);continue}
  tickUp(hn,t)}
 var dt=Math.min(0.1,rt-(G.lt||rt));G.lt=rt;if(G.starOn>0)G.starOn=Math.max(0,G.starOn-dt);
 if(RATE<G.minRate)G.minRate=RATE;if(RATE>G.maxRate)G.maxRate=RATE;
 if(t>G.chart.end){releaseAll();results()}}
/* ---------- results and save (this site's Top 25, not an outside board) ---------- */
function grade(a){return a>=95?"S":a>=88?"A":a>=75?"B":a>=60?"C":"D"}
function results(){G.phase="results";var tot=G.notes.length,cred=G.perfect+0.8*G.great+0.5*G.good-0.25*G.holdBroken,acc=tot?Math.max(0,cred)/tot*100:0;G.acc=acc;G.grade=grade(acc);
 var spdTxt=G.minRate===G.maxRate?rateLbl(RATE):rateLbl(G.minRate)+"-"+rateLbl(G.maxRate);
 var k="fsg-riff-best-"+G.song.id,best=0;try{best=+localStorage.getItem(k)||0;if(G.score>best)localStorage.setItem(k,G.score)}catch(e){}
 ov.innerHTML='<div class="rr-menu rr-res"><p class="rr-kick">RESULTS: '+esc(G.song.name)+' ('+esc(G.chart.level)+' &middot; '+esc(spdTxt)+')</p><p class="rr-comp">'+esc(G.song.c)+' ('+esc(G.song.y)+')</p><div class="rr-rg" data-em="off"><div class="rr-grade g'+G.grade+'">'+G.grade+'</div><div><b class="rr-big">'+G.score.toLocaleString()+'</b><span>SCORE'+(G.score>best?' &middot; NEW BEST':' &middot; BEST '+best.toLocaleString())+'</span></div></div>'+
 '<div class="rr-st" data-em="off"><div class="rr-mc"><b>'+G.maxCombo+'</b><span>MAX COMBO</span></div><div><b>'+acc.toFixed(1)+'%</b><span>ACCURACY</span></div><div><b>'+G.perfect+'</b><span>PERFECT</span></div><div><b>'+G.great+'</b><span>GREAT</span></div><div><b>'+G.good+'</b><span>GOOD</span></div><div><b>'+G.miss+'</b><span>MISS</span></div></div>'+
 '<p class="rr-hint rr-res-x">Holds '+G.holdDone+' done, '+G.holdBroken+' dropped &middot; chord notes '+G.chordHits+' &middot; score x'+sfOf().toFixed(2)+' for '+esc(spdTxt)+' on '+esc(G.chart.level)+'</p>'+
 '<div class="rr-opts rr-opts3" data-em="off"><button type="button" data-save="1">SAVE SCORE</button><button type="button" data-go="'+SONGS.indexOf(G.song)+'">RETRY</button><button type="button" data-menu="1">SONG SELECT</button></div></div>';ov.hidden=false;var b=ov.querySelector("button");if(b)b.focus()}
function bestOf(id){var b=0;try{b=+localStorage.getItem("fsg-riff-best-"+id)||0}catch(e){}return b}
function levelOf(S){if(S.lv==null){var c=LIB.build(S);S.lv=c.lv}return S.lv}
function lvName(S){return LIB.levels[levelOf(S)].n.toLowerCase()}
function gidOf(S){return "retro-riff-"+lvName(S)}
function lsGetJ(k,d){try{var v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}}
function lsSetJ(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
var BADINI="ASS AZZ ARS BCH BJS BUM CNT COC COK CUM CUK DIK DIC DIX DMN FAG FAP FCK FGT FKN FKU FUC FUK FUQ FUX HOE HOR JAP JIZ JZZ KIK KKK KUM KYS LSD MFR MOF NAZ NGA NGR NIG NIP PCP PIS PNS POO PUS PUZ RAP SEX SHT SLT SMD SOB STD SUK TIT TWT VAG WAP WTF WHR XXX".split(" ");
function badIni(s){return !/^[A-Z]{3}$/.test(s)||BADINI.indexOf(s)>=0}
function addLocal(g,ini,sc){var k="fsg-riff-hs-"+g,a=lsGetJ(k,[]);a.push({i:ini,s:sc});a.sort(function(x,y){return y.s-x.s});a=a.slice(0,10);lsSetJ(k,a);for(var r=0;r<a.length;r++)if(a[r].i===ini&&a[r].s===sc)return r+1;return 0}
function localBoard(g){var a=lsGetJ("fsg-riff-hs-"+g,[]);return a.length?'<table class="rr-hs"><caption>Top 10 on this device ('+esc(g.replace("retro-riff-",""))+')</caption><tbody>'+a.map(function(x,i){return"<tr><td>"+(i+1)+"</td><td>"+esc(x.i)+"</td><td>"+x.s.toLocaleString()+"</td></tr>"}).join("")+"</tbody></table>":'<p class="rr-hint">No saved scores yet on this device.</p>'}
function saveScreen(){var S=G.song,g=gidOf(S),sc=G.score,SS=window.FSGScores,online=!!(SS&&SS.enabled);
 var ini=localStorage.getItem("fsg-arc-ini")||"",gr=localStorage.getItem("fsg-arc-grade")||"freshman",lv=localStorage.getItem("fsg-arc-level")||"fs1";
 var GR=(SS&&SS.GRADES)||[["freshman","Freshman"],["sophomore","Sophomore"],["junior","Junior"],["senior","Senior"]],LV=(SS&&SS.LEVELS)||[["fs1","Forensic Science 1"],["fs2","Forensic Science 2"],["as","Advanced Studies"]];
 function opts(L,v){return L.map(function(x){return'<option value="'+x[0]+'"'+(x[0]===v?" selected":"")+">"+x[1]+"</option>"}).join("")}
 ov.innerHTML='<div class="rr-menu rr-save"><p class="rr-kick">SAVE YOUR SCORE</p><h3>'+sc.toLocaleString()+'</h3><label>Initials (3 letters)<input id="rr-ini" maxlength="3" autocomplete="off" autocapitalize="characters" spellcheck="false" value="'+(/^[A-Z]{3}$/.test(ini)?ini:"")+'"></label>'+
  (online?'<label>Grade<select id="rr-gr">'+opts(GR,gr)+'</select></label><label>Course<select id="rr-lv">'+opts(LV,lv)+'</select></label>':'')+
  '<div class="rr-opts rr-opts3"><button type="button" id="rr-do">SAVE</button><button type="button" data-go="'+SONGS.indexOf(S)+'">RETRY</button><button type="button" data-menu="1">SONG SELECT</button></div><p class="rr-hint" id="rr-msg" aria-live="polite">'+(online?"Only 3 initials, grade, course and score are saved. No names.":"Saved only on this device. No names.")+'</p><div id="rr-savelb"></div></div>';
 var inp=document.getElementById("rr-ini"),msg=document.getElementById("rr-msg"),btn=document.getElementById("rr-do"),lb=document.getElementById("rr-savelb");
 inp.addEventListener("input",function(){inp.value=inp.value.toUpperCase().replace(/[^A-Z]/g,"")});
 inp.addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();btn.click()}});
 btn.addEventListener("click",function(){var s=inp.value.toUpperCase();if(badIni(s)){msg.textContent="Please type 3 different letters for your initials.";return}
  btn.disabled=true;localStorage.setItem("fsg-arc-ini",s);var rank=addLocal(g,s,sc);msg.textContent="Saved on this device"+(rank?". Device rank #"+rank+".":".");lb.innerHTML=localBoard(g);window.dispatchEvent(new CustomEvent("fsg-riff-saved",{detail:{d:lvName(S)}}));
  if(online){var gv=document.getElementById("rr-gr").value,lvv=document.getElementById("rr-lv").value;localStorage.setItem("fsg-arc-grade",gv);localStorage.setItem("fsg-arc-level",lvv);msg.textContent="Saving to the Top 25 list...";
   SS.submit(g,sc,s,gv,lvv).then(function(r){if(r&&r.ok){msg.textContent="Saved to the Top 25 list. Rank #"+r.rank+(r.rank>25?" (outside the top 25).":".");try{window.dispatchEvent(new Event("fsg-saved"))}catch(e){}}else msg.textContent=(r&&r.status===429)?"Saved on this device. Too many tries, wait a minute.":"Saved on this device only. The Top 25 list is offline."})}});
 inp.focus()}
function spdRow(){return '<div class="rr-spd" data-em="off"><span>TEMPO</span>'+RATES.map(function(r){return'<button type="button" data-rate="'+r+'" aria-pressed="'+(r===RATE)+'">'+rateLbl(r)+'</button>'}).join("")+'</div><div class="rr-spd rr-spd2" data-em="off"><span>LATENCY '+(OFFSET>0?"+":"")+OFFSET+' ms</span><button type="button" data-cal="open">CALIBRATE</button><span>SCORE x'+(RATE<1?RATE:1+(RATE-1)*0.5).toFixed(2)+'</span></div>'}
function menu(focusId){G.phase="title";nowLine(null);var list=inCat();
 var gopt='<option value="">All genres ('+SONGS.length+')</option>'+CATS.map(function(c){var n=SONGS.filter(function(s){return s.cat===c}).length;return'<option value="'+esc(c)+'"'+(c===curCat?" selected":"")+">"+esc(c)+" ("+n+")</option>"}).join("");
 var lopt=[["-1","Any level"],["0","Easy"],["1","Medium"],["2","Hard"]].map(function(x){return'<option value="'+x[0]+'"'+(+x[0]===curLv?" selected":"")+">"+x[1]+"</option>"}).join("");
 ov.innerHTML='<div class="rr-menu rr-pick"><p class="rr-kick">FORENSIC SCIENCE GAMES</p><h3>RETRO RIFF</h3><div class="rr-filters" data-em="off"><label>Genre<select id="rr-genre" aria-label="Genre">'+gopt+'</select></label><label>Level<select id="rr-level" aria-label="Level">'+lopt+'</select></label></div>'+spdRow()+'<div class="rr-list" data-em="off">'+(list.length?list.map(function(s,i){var bs=bestOf(s.id),lv=levelOf(s);
  return'<button type="button" data-go="'+SONGS.indexOf(s)+'" class="d'+lv+'"><b>'+(i+1)+'</b> '+esc(s.t)+'<small>'+esc(s.cat)+' &middot; '+LIB.levels[lv].n+(bs?' &middot; BEST '+bs.toLocaleString():'')+'</small></button>'}).join(""):'<p class="rr-hint">No songs match. Try another level.</p>')+'</div><p class="rr-hint">Tap a song, or press its number. Arrows change genre. [ and ] change tempo in play.</p><p class="rr-hint rr-how"><b>STAR POWER:</b> hit the white notes to fill the meter, then press Space or tap STAR (or double-tap the meter) for 2x points.</p></div>';ov.hidden=false;
 if(focusId){var f=document.getElementById(focusId);if(f)try{f.focus({preventScroll:true})}catch(e){}}}
function setCat(dir){var all=[""].concat(CATS),i=all.indexOf(curCat);curCat=all[(i+dir+all.length)%all.length];try{localStorage.setItem("fsg-riff-cat",curCat)}catch(e){}menu()}
ov.addEventListener("change",function(e){var t=e.target;if(t.id==="rr-genre"){curCat=t.value;try{localStorage.setItem("fsg-riff-cat",curCat)}catch(e2){}menu("rr-genre")}else if(t.id==="rr-level"){curLv=+t.value;try{localStorage.setItem("fsg-riff-lv",curLv)}catch(e2){}menu("rr-level")}});
ov.addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;if(b.dataset.save)saveScreen();else if(b.dataset.go!=null)start(+b.dataset.go);else if(b.dataset.menu)menu();else if(b.dataset.rate){setRate(+b.dataset.rate);if(G.phase==="title")menu()}else if(b.dataset.cal==="open")calib();else if(b.dataset.cal==="run")calRun();else if(b.dataset.cal==="zero"){setOffset(0);cal.res="Offset reset to 0 ms.";calView()}});
/* ---------- latency calibration ---------- */
var cal={clicks:[],taps:[],on:false,res:null,timer:0};
function calib(){if(G.phase==="play")return;G.phase="calib";cal.on=false;cal.res=null;calView()}
function calView(msg){ov.innerHTML='<div class="rr-menu rr-cal"><p class="rr-kick">LATENCY CALIBRATION</p><h3>TAP TEST</h3><p class="rr-hint">Tap along with the 8 clicks (keys D F J K L, Space, or the TAP button). The median delay is saved as your offset. Positive means you tap late, so hits are judged earlier.</p><div class="rr-calv"><b id="rr-calv">'+(OFFSET>0?"+":"")+OFFSET+' ms</b></div><input type="range" id="rr-offr" min="-250" max="250" step="5" value="'+OFFSET+'" aria-label="Latency offset in milliseconds"><p class="rr-hint" id="rr-calm">'+(msg||(cal.res||"Use the slider for a manual offset, or run the tap test."))+'</p><div class="rr-opts" data-em="off"><button type="button" data-cal="run">START TAP TEST</button><button type="button" data-cal="tapbtn">TAP</button><button type="button" data-cal="zero">RESET TO 0</button><button type="button" data-menu="1">DONE</button></div></div>';ov.hidden=false}
function calRun(){audio();if(!AC){calView("Audio is not available in this browser. Use the slider.");return}if(AC.state==="suspended")AC.resume();if(muted){calView("Sound is off. Turn sound on to run the tap test.");return}
 var base=AC.currentTime+1.0,pb=pnow()+1.0,lat=(AC.outputLatency||0);cal.clicks=[];cal.taps=[];for(var i=0;i<8;i++){tone(AC,master,"square",1500,base+i*0.6,0.04,0.6);cal.clicks.push(pb+i*0.6+lat)}cal.on=true;calView("Listen, then tap on every click...");clearTimeout(cal.timer);cal.timer=setTimeout(calDone,1000+8*600+700)}
function calTap(rt){if(cal.on)cal.taps.push(rt)}
function calDone(){if(!cal.on)return;cal.on=false;var d=[];cal.taps.forEach(function(tp){var b=null,bd=9;cal.clicks.forEach(function(c){var x=tp-c;if(Math.abs(x)<Math.abs(bd)){bd=x;b=c}});if(b!==null&&Math.abs(bd)<0.4)d.push(bd)});
 if(d.length<4){cal.res="Not enough taps ("+d.length+"). Try again.";calView();return}
 d.sort(function(a,b){return a-b});var med=d[Math.floor(d.length/2)];setOffset(Math.round(med*1000/5)*5);cal.res="Measured "+(med*1000>0?"+":"")+Math.round(med*1000)+" ms from "+d.length+" taps. Saved.";calView()}
/* ---------- input ---------- */
document.addEventListener("keydown",function(e){if(e.target&&/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;var k=e.key.toLowerCase();
 if(G.phase==="play"){if(k in KEYS&&!e.repeat){down(KEYS[k],"k:"+k,evT(e));e.preventDefault()}else if(k===" "){star();e.preventDefault()}else if(!e.repeat&&(k==="["||k==="]")){var ix=RATES.indexOf(RATE)+(k==="]"?1:-1);if(ix>=0&&ix<RATES.length)setRate(RATES[ix]);e.preventDefault()}}
 else if(G.phase==="calib"){if(k in KEYS||k===" "){calTap(evT(e));e.preventDefault()}}
 else if(G.phase==="title"&&/^[1-9]$/.test(k)){var L=inCat(),s=L[+k-1];if(s)start(SONGS.indexOf(s))}else if(G.phase==="title"&&(k==="arrowright"||k==="arrowleft")){setCat(k==="arrowright"?1:-1);e.preventDefault()}else if(G.phase==="results"&&(k==="enter"||k===" ")){start(SONGS.indexOf(G.song));e.preventDefault()}});
document.addEventListener("keyup",function(e){var k=(e.key||"").toLowerCase();if(k in KEYS)up(KEYS[k],"k:"+k,evT(e))});
window.addEventListener("blur",function(){releaseAll()});
document.querySelectorAll("[data-lane]").forEach(function(b){var l=+b.dataset.lane,ids={};
 b.addEventListener("pointerdown",function(e){if(e.button!=null&&e.button!==0)return;e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch(x){}ids[e.pointerId]=1;down(l,"p:"+e.pointerId,evT(e))});
 var end=function(e){if(!ids[e.pointerId])return;delete ids[e.pointerId];up(l,"p:"+e.pointerId,evT(e))};
 b.addEventListener("pointerup",end);b.addEventListener("pointercancel",end);b.addEventListener("lostpointercapture",end);b.addEventListener("contextmenu",function(e){e.preventDefault()})});
function padSync(){document.querySelectorAll("[data-lane]").forEach(function(b){var l=+b.dataset.lane,on=laneHeld(l)||(G.keysDown[l]&&performance.now()-G.keysDown[l]<110);if(b.classList.contains("on")!==!!on)b.classList.toggle("on",!!on)})}
var sb=document.querySelector("[data-star]"),sbs=sb&&sb.querySelector("small");if(sb){sb.addEventListener("pointerdown",function(e){e.preventDefault();star()});sb.addEventListener("contextmenu",function(e){e.preventDefault()})}
function starSync(){if(!sb)return;var act=G.phase==="play"&&G.starOn>0,rdy=G.phase==="play"&&!act&&G.meter>=50;if(sb.classList.contains("ready")!==rdy)sb.classList.toggle("ready",rdy);if(sb.classList.contains("act")!==act)sb.classList.toggle("act",act);var tx=act?G.starOn.toFixed(1)+"s":rdy?"READY":"SPACE";if(sbs&&sbs.textContent!==tx)sbs.textContent=tx}
cv.addEventListener("pointerdown",function(e){if(G.phase!=="play")return;var rct=cv.getBoundingClientRect(),lx=(e.clientX-rct.left)/rct.width*W,ly=(e.clientY-rct.top)/rct.height*H;if(lx<=x0R&&ly>=TOP_Y+40&&ly<=HIT_Y){var tn=pnow();if(tn-G.lmt<0.45){star();G.lmt=-9}else G.lmt=tn}});
var mb=document.getElementById("rr-mute");if(mb)mb.addEventListener("click",function(){muted=!muted;if(master)master.gain.value=muted?0:0.22;mb.textContent=muted?"Sound: off":"Sound: on";mb.setAttribute("aria-pressed",muted)});
ov.addEventListener("input",function(e){if(e.target.id==="rr-offr"){setOffset(+e.target.value);var v=document.getElementById("rr-calv");if(v)v.textContent=(OFFSET>0?"+":"")+OFFSET+" ms"}});
ov.addEventListener("pointerdown",function(e){var b=e.target.closest&&e.target.closest("[data-cal=tapbtn]");if(b){e.preventDefault();calTap(evT(e))}});
buildSpeedBar();
/* ---------- drawing ---------- */
var SKIN=["#f1c7a3","#d9a77a","#b07a4f","#8a5a3a","#5e3b26"],HAIRC=["#1b1b1b","#5a3a1e","#a0522d","#d8c27a","#9a9a9a","#e8e8e8"],SHIRT=["#e4572e","#2a9d8f","#4d7cfe","#b55dde","#F27A1A","#3c3c3c","#ffffff"];
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x|0,y|0,w,h)}
var R3=null;function txt(s,x,y,c,sz,al){var px=Math.max(6,Math.round((sz||8)*0.86*2)/2);ctx.font=R3?"800 "+(px*1.3).toFixed(1)+"px system-ui,\"Segoe UI\",Roboto,Arial,sans-serif":px+"px "+(PL?PL.FONT:'"Courier New",monospace');if(R3){ctx.textAlign=al||"left";ctx.save();ctx.shadowColor="rgba(0,0,0,.85)";ctx.shadowBlur=4;ctx.fillStyle=c||"#fff";ctx.fillText(s,x,y);ctx.restore();return}ctx.textAlign=al||"left";ctx.fillStyle="#000";ctx.fillText(s,x+1,y+1);ctx.fillStyle=c||"#fff";ctx.fillText(s,x,y)}
G.drawMusician=function(c,m,x,y,s,bob,slot){var lk=m.art?[5,0,4,0,0]:m.lk,R2=function(a,b,w,h,col){c.fillStyle=col;c.fillRect(Math.round(x+a*s),Math.round(y+b*s),Math.round(w*s),Math.round(h*s))},hc=m.art?"#3b4351":HAIRC[lk[2]];
 y+=bob?s:0;
 if(lk[1]===4)R2(1,1,8,9,hc);
 R2(2,2,6,6,m.art?"#c3ccd4":SKIN[lk[0]]);R2(3,4,1,1,"#111");R2(6,4,1,1,"#111");
 if(lk[1]===0)R2(2,1,6,2,hc);if(lk[1]===1){R2(1,1,8,2,hc);R2(1,3,1,4,hc);R2(8,3,1,4,hc)}if(lk[1]===2){R2(2,0,6,3,hc)}if(lk[1]===3){R2(1,0,8,2,"#333");R2(0,2,10,1,"#333")}if(lk[1]===5){R2(4,0,2,2,hc)}
 if(lk[4]===1)R2(2,6,6,2,hc);if(lk[4]===2){R2(2,4,6,1,"#111")}if(lk[4]===3)R2(3,7,4,1,"#c33");
 R2(2,8,6,6,SHIRT[lk[3]]);R2(1,9,1,4,m.art?"#c3ccd4":SKIN[lk[0]]);R2(8,9,1,4,m.art?"#c3ccd4":SKIN[lk[0]]);R2(3,14,2,4,"#223");R2(5,14,2,4,"#223");
 if(slot==="LG"||slot==="RG")R2(0,10,10,2,"#8b5a2b");if(slot==="BS")R2(0,11,11,2,"#444");if(slot==="KY")R2(-1,13,12,2,"#ddd");if(slot==="DR"){R2(0,13,10,4,"#c33");R2(-1,10,3,1,"#ccc")}if(slot==="LV")R2(9,6,1,6,"#999")};
var ORDER=["LG","RG","LV","BS","DR","KY","WC"];
var JT={PERFECT:"#ffffff",GREAT:"#7dffb2",GOOD:"#9fd8ff",MISS:"#ff6b6b",DROPPED:"#ff6b6b","STAR POWER":"#e3b7ff","HOLD!":"#8fe9ff",SAVED:"#8fe9ff"},MC=["#6a4c93","#2a9d8f","#4d7cfe","#ff5ea8"];
function lighten(h,a){var n=parseInt(h.slice(1),16),r=(n>>16)&255,g=(n>>8)&255,b=n&255;r=Math.round(r+(255-r)*a);g=Math.round(g+(255-g)*a);b=Math.round(b+(255-b)*a);return"rgb("+r+","+g+","+b+")"}
function drawHud(rt,t){var lw=52,x0=(W-lw*5)/2;
 rect(2,TOP_Y+2,72,30,"rgba(0,0,0,0.6)");txt("SCORE",6,TOP_Y+12,"#7d8aa8",6);txt(String(G.score),6,TOP_Y+25,"#fff",9);
 var mm=G.mult*(G.starOn>0?2:1),nxt=G.mult<4?G.mult*G.step:0,floor=(G.mult-1)*G.step,prog=G.mult>=4?1:Math.min(1,(G.combo-floor)/Math.max(1,G.step));
 rect(W-66,TOP_Y+2,64,60,"rgba(0,0,0,0.6)");txt("MULTIPLIER",W-34,TOP_Y+12,"#7d8aa8",6,"center");txt("x"+mm,W-34,TOP_Y+32,G.starOn>0?"#e3b7ff":"#ffffff",15,"center");
 rect(W-62,TOP_Y+38,56,8,"#2c3550");rect(W-62,TOP_Y+38,56*prog,8,MC[Math.max(0,G.mult-1)]);for(var q2=1;q2<3;q2++)rect(W-62+Math.round(56*q2/3),TOP_Y+38,1,8,"#0b0f1a");
 txt(G.mult>=4?"MAX":"x"+(G.mult+1)+" IN "+(nxt-G.combo),W-34,TOP_Y+58,G.mult>=4?"#ff9ac8":"#9fb0cc",6,"center");
 if(G.chart)rect(x0,TOP_Y,lw*5*Math.min(1,Math.max(0,t)/G.chart.end),2,"#2a9d8f");
 var smx=6,smy=TOP_Y+50,smh=HIT_Y-48-smy,smw=18,sact=G.starOn>0,sfr=sact?Math.min(1,G.starOn/(G.starTot||1)):Math.min(1,G.meter/100),srdy=!sact&&G.meter>=50,spl=Math.sin(rt*10)>0;
 rect(smx-2,smy-2,smw+4,smh+4,srdy||sact?(spl?"#ffffff":"#e3b7ff"):"#3a4466");rect(smx,smy,smw,smh,"#0b0f1a");var sfh=Math.round(smh*sfr);rect(smx,smy+smh-sfh,smw,sfh,sact?"#e3b7ff":srdy?"#b55dde":"#6a4c93");rect(smx,smy+Math.round(smh/2),smw,2,"#ffffff");txt("50",smx+smw/2,smy+Math.round(smh/2)-3,"#ffffff",6,"center");txt("STAR",smx+smw/2,smy-6,srdy||sact?"#e3b7ff":"#7d8aa8",6,"center");txt(sact?G.starOn.toFixed(1)+"s":Math.round(G.meter)+"%",smx+smw/2,smy+smh+12,srdy||sact?"#ffffff":"#9fb0cc",6,"center");
 if(sact){var cbx=78,cbw=W-78-70;rect(cbx-1,TOP_Y+13,cbw+2,9,"#ffffff");rect(cbx,TOP_Y+14,cbw,7,"#2a1a4a");rect(cbx,TOP_Y+14,Math.round(cbw*sfr),7,spl?"#e3b7ff":"#c08cf0");txt("STAR POWER 2X",W/2,TOP_Y+11,"#e3b7ff",6,"center");rect(x0-5,TOP_Y,3,H-TOP_Y,spl?"#e3b7ff":"#8a4fc2");rect(x0+lw*5+2,TOP_Y,3,H-TOP_Y,spl?"#e3b7ff":"#8a4fc2")}
 if(srdy){ctx.fillStyle="rgba(30,10,60,0.82)";ctx.fillRect(x0+8,HIT_Y-132,lw*5-16,36);rect(x0+8,HIT_Y-132,lw*5-16,2,spl?"#ffffff":"#b55dde");rect(x0+8,HIT_Y-98,lw*5-16,2,spl?"#ffffff":"#b55dde");txt("STAR POWER READY!",W/2,HIT_Y-118,"#ffffff",8,"center");txt("PRESS SPACE OR TAP STAR",W/2,HIT_Y-104,"#e3b7ff",7,"center")}
 if(rt-G.starFx<1.1){var fa=1-(rt-G.starFx)/1.1,fr2=Math.round((1-fa)*150);ctx.fillStyle="rgba(227,183,255,"+(0.35*fa)+")";ctx.fillRect(x0,TOP_Y,lw*5,H-TOP_Y);ctx.strokeStyle="rgba(255,255,255,"+fa+")";ctx.lineWidth=3;ctx.strokeRect(W/2-fr2,HIT_Y-120-fr2*0.6,fr2*2,fr2*1.2);ctx.globalAlpha=Math.min(1,fa*1.6);txt("STAR POWER!",W/2,HIT_Y-150,"#ffffff",14,"center");txt("DOUBLE POINTS",W/2,HIT_Y-134,"#e3b7ff",8,"center");ctx.globalAlpha=1}
 var jt=rt-G.lastJt;if(jt<0.6&&G.lastJ&&G.lastJ!=="STAR POWER"){txt(G.lastJ,W/2,TOP_Y+34,JT[G.lastJ]||"#fff",jt<0.08?16:14,"center")}
 if(G.combo>=2){var pop=rt-(G.cpt||0);if(G.cl!==G.combo){G.cl=G.combo;G.cpt=rt;pop=0}var cs=pop<0.12?26:22,cc=MC[Math.max(0,G.mult-1)];ctx.globalAlpha=0.9;txt(String(G.combo),W/2,TOP_Y+84,cc==="#6a4c93"?"#cfd6e4":cc,cs,"center");txt("COMBO",W/2,TOP_Y+97,"#cfd6e4",7,"center");ctx.globalAlpha=1}
 else G.cl=G.combo;
 if(G.multFx&&rt-G.multFx.t<0.9){var ma=1-(rt-G.multFx.t)/0.9;ctx.globalAlpha=ma;txt("MULTIPLIER x"+G.multFx.m+"!",W/2,TOP_Y+122-(1-ma)*10,MC[G.multFx.m-1],10,"center");ctx.globalAlpha=1}
 var bf=G.breakFx&&rt-G.breakFx.t<0.45?G.breakFx:null,ba=bf?1-(rt-bf.t)/0.45:0;
 if(bf){txt("COMBO BREAK",W/2,TOP_Y+84,"#ff6b6b",14,"center");txt("LOST "+bf.lost,W/2,TOP_Y+98,"#ffb3b3",8,"center")}
 if(t<2)txt(t<1?"READY":"GO!",W/2,200,"#fff",20,"center")}
function draw(){var rt=pnow(),playing=G.phase==="play",t=playing?now():rt,beat=G.chart&&playing?Math.floor((t-2)/G.chart.b):Math.floor(t*2);
 R3=window.__riff3d&&window.__riff3d.on()?window.__riff3d:null;
 var TW=(TRAVEL/(SCROLL||1))*RATE,YS=HIT_Y-TOP_Y,SC=ctx.getTransform?ctx.getTransform().a:1;
 function Y(tt){return HIT_Y-(tt-t)/TW*YS}function fy(v){return Math.round(v*SC)/SC}function rf(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x*SC)/SC,fy(y),Math.round(w*SC)/SC,Math.round(h*SC)/SC)}
 if(R3){ctx.clearRect(0,0,W,H);R3.frame(G,t,{TRAVEL:TRAVEL,HIT_Y:HIT_Y,TOP_Y:TOP_Y,TW:TW});
  if(playing&&G.song){rect(0,0,W,14,"rgba(0,0,0,0.55)");txt(rateLbl(RATE)+" "+(G.chart?G.chart.level:""),W-4,11,RATE===1?"#9fd8ff":"#7dffb2",7,"right");drawHud(rt,t)}
  return}
 var bf=playing&&G.breakFx&&rt-G.breakFx.t<0.45?G.breakFx:null,ba=bf?1-(rt-bf.t)/0.45:0;ctx.save();if(bf)ctx.translate(Math.round((Math.random()-.5)*6*ba),Math.round((Math.random()-.5)*4*ba));
 rect(-8,-8,W+16,H+16,"#0b0f1a");
 rect(0,0,W,TOP_Y,"#141b2d");for(var y=0;y<TOP_Y;y+=4)rect(0,y,W,1,"rgba(255,255,255,0.03)");rect(0,TOP_Y-6,W,6,"#3a2a1c");
 var bm=ORDER.filter(function(s){return M(s)}),gap=W/(bm.length+1);
 bm.forEach(function(s,i){G.drawMusician(ctx,M(s),Math.round(gap*(i+1)-10),18,2,(beat+i)%2===0&&playing,s);txt(SLOTN[s],Math.round(gap*(i+1)),70,"#cfd6e4",7,"center")});
 if(G.starOn>0){ctx.fillStyle="rgba(181,93,222,"+(0.15+0.1*Math.sin(t*12))+")";ctx.fillRect(0,0,W,TOP_Y)}
 if(playing&&G.song){var hl=G.song.name+" | "+G.song.c,hs=7;ctx.font=hs*0.86+"px "+(PL?PL.FONT:"monospace");var tg=rateLbl(RATE)+" "+G.chart.level;var avail=W-8-ctx.measureText(tg).width-8;if(ctx.measureText(hl).width>avail)hl=G.song.name;while(hl.length>4&&ctx.measureText(hl).width>avail)hl=hl.slice(0,-4).replace(/\s+$/,"")+"...";rect(0,0,W,13,"rgba(0,0,0,0.6)");txt(hl,4,10,"#ffffff",hs,"left");txt(tg,W-4,10,RATE===1?"#9fd8ff":"#7dffb2",hs,"right")}
 var lw=52,x0=(W-lw*5)/2;rect(x0-3,TOP_Y,lw*5+6,H-TOP_Y,"#1a1f2e");
 for(var l=0;l<5;l++){if(playing&&laneHeld(l)){ctx.fillStyle=lighten(LANES[l][2],0.1).replace("rgb","rgba").replace(")",",0.16)");ctx.fillRect(x0+l*lw+1,TOP_Y,lw-1,HIT_Y-TOP_Y)}rect(x0+l*lw,TOP_Y,1,H-TOP_Y,"#2c3550")}
 if(G.chart){var bb=G.chart.b;for(var bl=Math.ceil((t-2-TW*0.12)/bb);bl*bb+2<t+TW;bl++){var yy=Y(bl*bb+2);if(yy>TOP_Y&&yy<H)rect(x0,yy,lw*5,1,"#232b42")}}
 rect(x0,HIT_Y-2,lw*5,4,G.starOn>0?"#b55dde":"#cfd6e4");
 for(l=0;l<5;l++){var on=playing&&(laneHeld(l)||(G.keysDown[l]&&performance.now()-G.keysDown[l]<110));rect(x0+l*lw+6,HIT_Y-7,lw-12,14,on?LANES[l][2]:"#2c3550");rect(x0+l*lw+10,HIT_Y-3,lw-20,6,"#0b0f1a");txt(LANES[l][1],x0+l*lw+lw/2,H-24,LANES[l][2],7,"center");txt("DFJKL"[l],x0+l*lw+lw/2,H-12,"#7d8aa8",8,"center")}
 if(playing){var i,n,cx,hw=lw-30;
  for(i=0;i<G.notes.length;i++){n=G.notes[i];if(n.t>t+TW)break;if(n.pair>n.l&&n.h<=0&&!n.hold){var cy=Y(n.t);if(cy>TOP_Y-8&&cy<H)rf(x0+n.l*lw+lw/2,cy-1.5,(n.pair-n.l)*lw,3,"#ffffff")}}
  for(i=0;i<G.notes.length;i++){n=G.notes[i];if(n.t>t+TW)break;var hold=n.len>0,ny=Y(n.t);
   if(hold){if(n.hold===2)continue;var act=n.hold===1,dead=n.hold===-1||n.h<0,top=Math.max(TOP_Y,Y(n.te)),bot=Math.min(H,act?HIT_Y:ny);
    if(bot>top){cx=x0+n.l*lw+lw/2;var base=dead?"#4a4f5e":LANES[n.l][2],bc=dead?"#2f3340":"#000";rf(cx-hw/2-1,top,hw+2,bot-top,bc);rf(cx-hw/2,top,hw,bot-top,act?lighten(base,0.45+0.2*Math.sin(rt*18)):dead?base:lighten(base,0.1));
     if(!dead)rf(cx-hw/2+2,top,3,bot-top,"rgba(255,255,255,0.35)");
     if(Y(n.te)>=TOP_Y){rf(cx-hw/2-2,Y(n.te)-3,hw+4,5,dead?"#5d6372":"#ffffff")}}
    if(act){rf(x0+n.l*lw+4,HIT_Y-9,lw-8,18,"#ffffff");rf(x0+n.l*lw+6,HIT_Y-7,lw-12,14,lighten(LANES[n.l][2],0.5));continue}
    if(n.hold===-1)continue}
   else if(n.h>0)continue;
   if(ny<TOP_Y-8||ny>H)continue;var col=(n.h<0)?"#555":n.star?"#ffffff":LANES[n.l][2];
   rf(x0+n.l*lw+7,ny-5,lw-14,10,"#000");rf(x0+n.l*lw+8,ny-4,lw-16,8,col);rf(x0+n.l*lw+8,ny-4,lw-16,2,"rgba(255,255,255,0.5)");if(n.star)rf(x0+n.l*lw+lw/2-3,ny-2,6,4,LANES[n.l][2]);if(hold&&n.h>=0)rf(x0+n.l*lw+lw/2-5,ny-1,10,2,"#000")}
  G.fx=G.fx.filter(function(f){return rt-f.t<0.32});G.fx.forEach(function(f){var a=1-(rt-f.t)/0.32;if(f.k==="x")return;var c=f.k==="p"?"255,255,255":f.k==="r"?"125,255,178":f.k==="h"?"143,233,255":"159,216,255";
   ctx.fillStyle="rgba("+c+","+(a*0.85)+")";ctx.fillRect(x0+f.l*lw+3,HIT_Y-14-(1-a)*14,lw-6,3)});
  drawHud(rt,t)}
 else{txt("RETRO RIFF",W/2,190,"#fff",22,"center");txt("HOUSE BAND",W/2,212,"#9fd8ff",9,"center");txt(SONGS.length+" SONGS",W/2,230,"#F27A1A",9,"center")}
 ctx.restore()}
var pausedAt=0;if(PL)PL.pauseCtl({canvas:cv,host:document.querySelector(".rr-tools"),playing:function(){return G.phase==="play"},onChange:function(p){if(p){pausedAt=performance.now();G.pt=spAt(pnow());try{AC&&AC.suspend()}catch(e){}}else{G.rA=pnow();G.sA=G.pt!=null?G.pt:G.sA;G.pt=null;try{AC&&AC.resume()}catch(e){}}}});
function loop(){update();draw();padSync();starSync();if(PL&&PL.paused&&G.phase==="play")PL.pauseScreen(ctx,W,H,performance.now()/1000);requestAnimationFrame(loop)}
/* roster table */
var tb=document.querySelector("#rr-roster tbody");
var AB=[["tim","Timing"],["stk","Streak"],["star","Star power"],["sty","Steadiness"]],SLN={LV:"Lead vocals",LG:"Lead guitar",RG:"Rhythm guitar",BS:"Bass",DR:"Drums",KY:"Keys",WC:"Wildcard"};
function esc(t){return String(t==null?"":t).replace(/[&<>"]/g,function(ch){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[ch]})}
function renderRoster(){if(!tb)return;
 tb.innerHTML=ORDER.filter(function(s){return M(s)}).map(function(s){var m=M(s),top=AB.reduce(function(a,b){return m.a[b[0]]>m.a[a[0]]?b:a});
  if(m.art)return"<tr><td><canvas class=\"rr-face\" width=\"24\" height=\"40\" data-s=\""+s+"\"></canvas></td><td><b>"+esc(m.c)+"</b><small>"+SLN[s]+"</small></td><td colspan=\"4\" class=\"rr-even\">Same ratings in every slot.</td></tr>";
  return"<tr><td><canvas class=\"rr-face\" width=\"24\" height=\"40\" data-s=\""+s+"\"></canvas></td><td><b>"+esc(m.c)+"</b><small>"+SLN[s]+"</small></td>"+AB.map(function(a){return'<td class="'+(a===top?"top":"")+'"><span class="rr-bar"><i style="width:'+m.a[a[0]]*10+'%"></i></span><b>'+m.a[a[0]]+"</b></td>"}).join("")+"</tr>"}).join("");
 tb.querySelectorAll("canvas").forEach(function(c){var x=c.getContext("2d");x.imageSmoothingEnabled=false;G.drawMusician(x,M(c.dataset.s),2,2,2,false,c.dataset.s)});
 var bn=document.getElementById("rr-bandnote");
 if(bn)bn.innerHTML="<b>House band.</b> Every musician is fictional and appears under a code name."}
renderRoster();
G.render=function(i,opt){opt=opt||{};var S=SONGS[i],c=LIB.build(S),sr=22050,secs=Math.min(opt.secs||c.end,c.end),OC=window.OfflineAudioContext||window.webkitOfflineAudioContext;
 var oc=new OC(1,Math.ceil(secs*sr),sr),m=oc.createGain();m.gain.value=0.22;m.connect(oc.destination);var nb=mkNoise(oc),only=opt.only;
 ["lead","bass","stab","drum"].forEach(function(k){if(only&&only!==k)return;c[k].forEach(function(e){if(e.t<secs)playEv(oc,m,nb,k,e,e.t,false)})});
 return oc.startRendering().then(function(buf){var d=buf.getChannelData(0),pk=0,sq=0,n=d.length;for(var j=0;j<n;j++){var v=Math.abs(d[j]);if(v>pk)pk=v;sq+=d[j]*d[j]}
  var checks=[];if(only==="lead"){for(var qi=0;qi<c.lead.length&&checks.length<(opt.n||14);qi++){var e=c.lead[qi],nx=c.lead[qi+1];if(e.d<0.12||(nx&&nx.t<e.t+0.12))continue;var a=Math.floor((e.t+0.03)*sr),b=Math.min(n,Math.floor((e.t+Math.min(e.d,0.3)-0.01)*sr)),z=0;for(var j2=a+1;j2<b;j2++)if((d[j2-1]<0)!==(d[j2]<0))z++;checks.push({want:+e.f.toFixed(1),got:+(z/2/((b-a)/sr)).toFixed(1)})}}
  return{peak:pk,rms:Math.sqrt(sq/n),secs:secs,checks:checks}})};
var demo=local&&q.get("demo");
if(demo==="play"){start(Math.max(0,Math.min(SONGS.length-1,+(q.get("song")||0))));G.sA+=+(q.get("at")||12);G.score=4820;G.combo=37;G.maxCombo=37;G.mult=4;G.meter=62;G.lastJ="PERFECT";G.lastJt=1e9;
 var tt=now();G.notes.forEach(function(n){if(n.t<tt-0.2){n.h=2;if(n.len)n.hold=2}});G.lastJt=tt;G.chart.lead=[];G.chart.bass=[];G.chart.drum=[];G.chart.stab=[]}
else if(demo==="results"){start(0);G.perfect=Math.round(G.notes.length*.6);G.great=Math.round(G.notes.length*.15);G.good=Math.round(G.notes.length*.12);G.miss=Math.max(0,G.notes.length-G.perfect-G.great-G.good);G.maxCombo=94;G.holdDone=6;G.holdBroken=1;G.chordHits=8;G.score=61240;G.chart.lead=[];G.chart.bass=[];G.chart.drum=[];G.chart.stab=[];results()}
else menu();
loop();
})();
