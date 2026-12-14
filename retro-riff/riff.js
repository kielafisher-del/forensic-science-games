/* Retro Riff: an 8-bit rhythm game. Public-domain compositions (Baroque to Holiday) arranged in code as chiptune, synthesized with WebAudio.
   Song data and chart builder live in songs.js (window.RIFF_LIB). No recordings or samples are used. Fictional code-named musicians.
   Roster: window.RIFF_ROSTER {house:{slot:token}, p:{token:{c:code, lk:[skin,hair,hairColor,shirt,acc], a:{tim,stk,star,sty}}}}. */
(function(){
"use strict";
var R=window.RIFF_ROSTER,cv=document.getElementById("rr-canvas");if(!R||!cv||!window.RIFF_LIB)return;
var W=320,H=400,ctx=cv.getContext("2d");
var RFX=null,x0R=(320-52*5)/2;
var PL=window.FSGPolish;if(PL)ctx=PL.fit(cv,W,H);else{cv.width=W;cv.height=H;ctx.imageSmoothingEnabled=false}
var ov=document.getElementById("rr-ov"),q=new URLSearchParams(location.search),local=/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
var LANES=[["LG","LEAD","#e4572e"],["RG","RHYTHM","#F27A1A"],["BS","BASS","#2a9d8f"],["DR","DRUMS","#4d7cfe"],["KY","KEYS","#b55dde"]];
var KEYS={d:0,f:1,j:2,k:3,l:4,"1":0,"2":1,"3":2,"4":3,"5":4};
var SLOTN={LV:"VOX",LG:"LEAD",RG:"RHYTHM",BS:"BASS",DR:"DRUMS",KY:"KEYS",WC:"WILD"};
var HIT_Y=352,TOP_Y=78,TRAVEL=1.6;/* TRAVEL is set per song in start() */
/* ---------- band ---------- */
var band={},drafted=false;
["LV","LG","RG","BS","DR","KY","WC"].forEach(function(s){if(!band[s]&&!(drafted&&s==="WC"))band[s]=R.house[s]});
function M(s){return band[s]?R.p[band[s]]:null}
/* ---------- songs: public-domain compositions, arranged as 8-bit chiptune (see songs.js) ---------- */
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
function playEv(c,dest,nb,k,e,at,star){
 if(k==="lead")tone(c,dest,star?"sawtooth":"square",e.f,at,Math.max(0.05,e.d*0.95-0.01),star?0.12:0.15);
 else if(k==="bass")tone(c,dest,"triangle",e.f,at,Math.max(0.06,e.d*0.96-0.01),0.5);
 else if(k==="stab"){e.fs.forEach(function(f){tone(c,dest,"pulse",f,at,Math.max(0.05,e.d*0.85),0.045)})}
 else drum(c,dest,nb,e.k,at)}
/* ---------- state ---------- */
var G=window.RetroRiff={band:band,songs:SONGS,phase:"title",keysDown:{}};
function abil(s,a){var m=M(s);return m?m.a[a]:5}
var NOW=document.getElementById("rr-now");
function nowLine(S){if(!NOW)return;NOW.innerHTML=S?(S.cat==='Originals'?'<b>Now playing:</b> '+S.t+', an original tune made for this game. No recordings are used.':'<b>Now playing:</b> '+S.t+' by '+S.c+' ('+S.y+'). Public domain: '+S.pd+'. 8-bit arrangement made for this game; no recordings are used.'):'<b>Pick a category and a song.</b> Every tune is a public-domain composition arranged here as 8-bit chiptune, with the composer and year shown for each.'}
function start(i){audio();if(AC&&AC.state==="suspended")AC.resume();var S=SONGS[i],c=LIB.build(S);
 var stk=LANES.reduce(function(a,l){return a+abil(l[0],"stk")},0)/5;
 G.song=S;G.chart=c;TRAVEL=c.travel;G.notes=c.notes.map(function(n){return{t:n.t,l:n.l,star:n.star,h:0}});G.sched={lead:0,bass:0,stab:0,drum:0};
 G.win=LANES.map(function(l){return c.win*(0.75+0.05*abil(l[0],"tim"))});
 G.step=Math.round(12-stk*0.6);G.starDur=4+0.6*abil("LV","star");G.shields=M("WC")?Math.floor(abil("WC","sty")/3):0;
 if(window.FSGScores&&FSGScores.enabled)FSGScores.start(gidOf(S));G.score=0;G.combo=0;G.maxCombo=0;G.mult=1;G.perfect=0;G.good=0;G.miss=0;G.meter=0;G.starOn=0;G.fx=[];G.lastJ="";G.lastJt=-9;G.shieldUsed=0;
 G.t0=performance.now()/1000+(c.lead_in||0);G.at0=AC?AC.currentTime:0;G.phase="play";ov.hidden=true;ov.innerHTML="";nowLine(S);}
function now(){return performance.now()/1000-G.t0}
function judge(l,t){var best=null,bd=9;for(var i=0;i<G.notes.length;i++){var n=G.notes[i];if(n.h||n.l!==l)continue;var d=Math.abs(n.t-t);if(n.t-t>G.win[l])break;if(d<=G.win[l]&&d<bd){bd=d;best=n}}
 if(!best){G.fx.push({l:l,t:t,k:"x"});return}
 var p=bd<=G.win[l]*0.4;best.h=p?2:1;if(p)G.perfect++;else G.good++;if(RFX)RFX.burst((x0R+l*52+26)/W,352/H,p?[[1,.85,.65],[.7,.9,1]]:[.8,.8,1],p?14:7,p?.2:.12);
 G.combo++;if(G.combo>G.maxCombo)G.maxCombo=G.combo;G.mult=Math.min(4,1+Math.floor(G.combo/G.step));
 if(best.star)G.meter=Math.min(100,G.meter+12.5);
 G.score+=(p?100:60)*G.mult*(G.starOn>0?2:1);G.lastJ=p?"PERFECT":"GOOD";G.lastJt=t;G.fx.push({l:l,t:t,k:p?"p":"g"})}
function press(l){if(G.phase!=="play"||(PL&&PL.paused))return;G.keysDown[l]=performance.now();judge(l,now())}
function star(){if(G.phase==="play"&&!(PL&&PL.paused)&&G.meter>=50&&G.starOn<=0){G.starOn=G.starDur*G.meter/100;G.meter=0;G.lastJ="STAR POWER";G.lastJt=now()}}
G.press=press;G.star=star;G.start=start;
function update(){if(G.phase!=="play"||(PL&&PL.paused))return;var t=now();
 if(AC&&!muted){var ahead=t+0.25;["lead","bass","stab","drum"].forEach(function(k){var arr=G.chart[k];while(G.sched[k]<arr.length&&arr[G.sched[k]].t<ahead){var e=arr[G.sched[k]++],at=AC.currentTime+Math.max(0,e.t-t);playEv(AC,master,noiseBuf,k,e,at,G.starOn>0)}})}
 for(var i=0;i<G.notes.length;i++){var n=G.notes[i];if(n.h)continue;if(n.t>t)break;if(t-n.t>G.win[n.l]){n.h=-1;
  if(G.shields>G.shieldUsed&&G.combo>0){G.shieldUsed++;G.lastJ="SAVED";G.lastJt=t}else{G.combo=0;G.mult=1;G.lastJ="MISS";G.lastJt=t}G.miss++}}
 var dt=Math.min(0.1,t-(G.lt||t));G.lt=t;if(G.starOn>0)G.starOn=Math.max(0,G.starOn-dt);
 if(t>G.chart.end)results()}
/* ---------- results ---------- */
function grade(a){return a>=95?"S":a>=88?"A":a>=75?"B":a>=60?"C":"D"}
function results(){G.phase="results";var tot=G.notes.length,acc=tot?(G.perfect+0.6*G.good)/tot*100:0;G.acc=acc;G.grade=grade(acc);
 /* scores: see the save screen (initials) below */
 var k="fsg-riff-best-"+G.song.id,best=0;try{best=+localStorage.getItem(k)||0;if(G.score>best)localStorage.setItem(k,G.score)}catch(e){}
 ov.innerHTML='<div class="rr-menu rr-res"><p class="rr-kick">RESULTS: '+G.song.name+' ('+G.chart.level+')</p><p class="rr-comp">'+G.song.c+' ('+G.song.y+')</p><div class="rr-rg" data-em="off"><div class="rr-grade g'+G.grade+'">'+G.grade+'</div><div><b class="rr-big">'+G.score.toLocaleString()+'</b><span>SCORE'+(G.score>best?' · NEW BEST':' · BEST '+best.toLocaleString())+'</span></div></div>'+
 '<div class="rr-st" data-em="off"><div><b>'+acc.toFixed(1)+'%</b><span>ACCURACY</span></div><div><b>'+G.maxCombo+'</b><span>MAX COMBO</span></div><div><b>'+G.perfect+'</b><span>PERFECT</span></div><div><b>'+G.good+'</b><span>GOOD</span></div><div><b>'+G.miss+'</b><span>MISS</span></div></div>'+
 '<div class="rr-opts rr-opts3" data-em="off"><button type="button" data-save="1">SAVE SCORE</button><button type="button" data-go="'+SONGS.indexOf(G.song)+'">RETRY</button><button type="button" data-menu="1">SONG SELECT</button></div></div>';ov.hidden=false;var b=ov.querySelector("button");if(b)b.focus()}
function bestOf(id){var b=0;try{b=+localStorage.getItem("fsg-riff-best-"+id)||0}catch(e){}return b}
function levelOf(S){if(S.lv==null){var c=LIB.build(S);S.lv=c.lv}return S.lv}

/* ---------- save score: 3 initials, saved on this device (and to the Top 25 list when the score service is on) ---------- */
function lvName(S){return LIB.levels[levelOf(S)].n.toLowerCase()}
function gidOf(S){return "retro-riff-"+lvName(S)}
function lsGetJ(k,d){try{var v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}}
function lsSetJ(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
var BADINI="ASS AZZ ARS BCH BJS BUM CNT COC COK CUM CUK DIK DIC DIX DMN FAG FAP FCK FGT FKN FKU FUC FUK FUQ FUX HOE HOR JAP JIZ JZZ KIK KKK KUM KYS LSD MFR MOF NAZ NGA NGR NIG NIP PCP PIS PNS POO PUS PUZ RAP SEX SHT SLT SMD SOB STD SUK TIT TWT VAG WAP WTF WHR XXX".split(" ");
function badIni(s){return !/^[A-Z]{3}$/.test(s)||BADINI.indexOf(s)>=0}
function addLocal(g,ini,sc){var k="fsg-riff-hs-"+g,a=lsGetJ(k,[]);a.push({i:ini,s:sc});a.sort(function(x,y){return y.s-x.s});a=a.slice(0,10);lsSetJ(k,a);for(var r=0;r<a.length;r++)if(a[r].i===ini&&a[r].s===sc)return r+1;return 0}
function localBoard(g){var a=lsGetJ("fsg-riff-hs-"+g,[]);return a.length?'<table class="rr-hs"><caption>Top 10 on this device ('+g.replace("retro-riff-","")+')</caption><tbody>'+a.map(function(x,i){return"<tr><td>"+(i+1)+"</td><td>"+esc(x.i)+"</td><td>"+x.s.toLocaleString()+"</td></tr>"}).join("")+"</tbody></table>":'<p class="rr-hint">No saved scores yet on this device.</p>'}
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
function menu(focusId){G.phase="title";nowLine(null);var list=inCat();
 var gopt='<option value="">All genres ('+SONGS.length+')</option>'+CATS.map(function(c){var n=SONGS.filter(function(s){return s.cat===c}).length;return'<option value="'+esc(c)+'"'+(c===curCat?" selected":"")+">"+esc(c)+" ("+n+")</option>"}).join("");
 var lopt=[["-1","Any level"],["0","Easy"],["1","Medium"],["2","Hard"]].map(function(x){return'<option value="'+x[0]+'"'+(+x[0]===curLv?" selected":"")+">"+x[1]+"</option>"}).join("");
 ov.innerHTML='<div class="rr-menu rr-pick"><p class="rr-kick">FORENSIC SCIENCE GAMES</p><h3>RETRO RIFF</h3><div class="rr-filters" data-em="off"><label>Genre<select id="rr-genre" aria-label="Genre">'+gopt+'</select></label><label>Level<select id="rr-level" aria-label="Level">'+lopt+'</select></label></div><div class="rr-list" data-em="off">'+(list.length?list.map(function(s,i){var bs=bestOf(s.id),lv=levelOf(s);
  return'<button type="button" data-go="'+SONGS.indexOf(s)+'" class="d'+lv+'"><b>'+(i+1)+'</b> '+esc(s.t)+'<small>'+esc(s.cat)+' &middot; '+LIB.levels[lv].n+(bs?' &middot; BEST '+bs.toLocaleString():'')+'</small></button>'}).join(""):'<p class="rr-hint">No songs match. Try another level.</p>')+'</div><p class="rr-hint">Tap a song, or press its number. Left and right arrows change genre.</p></div>';ov.hidden=false;
 if(focusId){var f=document.getElementById(focusId);if(f)try{f.focus({preventScroll:true})}catch(e){}}}
function setCat(dir){var all=[""].concat(CATS),i=all.indexOf(curCat);curCat=all[(i+dir+all.length)%all.length];try{localStorage.setItem("fsg-riff-cat",curCat)}catch(e){}menu()}
ov.addEventListener("change",function(e){var t=e.target;if(t.id==="rr-genre"){curCat=t.value;try{localStorage.setItem("fsg-riff-cat",curCat)}catch(e2){}menu("rr-genre")}else if(t.id==="rr-level"){curLv=+t.value;try{localStorage.setItem("fsg-riff-lv",curLv)}catch(e2){}menu("rr-level")}});
ov.addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;if(b.dataset.save)saveScreen();else if(b.dataset.go!=null)start(+b.dataset.go);else if(b.dataset.menu)menu()});
/* ---------- input ---------- */
document.addEventListener("keydown",function(e){if(e.target&&/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;var k=e.key.toLowerCase();
 if(G.phase==="play"){if(k in KEYS&&!e.repeat){press(KEYS[k]);e.preventDefault()}else if(k===" "){star();e.preventDefault()}else if(k==="escape"){/* Escape pauses (see polish.js); leave to song select with the menu button */}}
 else if(G.phase==="title"&&/^[1-9]$/.test(k)){var L=inCat(),s=L[+k-1];if(s)start(SONGS.indexOf(s))}else if(G.phase==="title"&&(k==="arrowright"||k==="arrowleft")){setCat(k==="arrowright"?1:-1);e.preventDefault()}else if(G.phase==="results"&&(k==="enter"||k===" ")){start(SONGS.indexOf(G.song));e.preventDefault()}});
document.querySelectorAll("[data-lane]").forEach(function(b){var l=+b.dataset.lane;var fire=function(e){e.preventDefault();press(l);b.classList.add("on");setTimeout(function(){b.classList.remove("on")},110)};
 b.addEventListener("touchstart",fire,{passive:false});b.addEventListener("mousedown",fire)});
var sb=document.querySelector("[data-star]");if(sb){var sf=function(e){e.preventDefault();star()};sb.addEventListener("touchstart",sf,{passive:false});sb.addEventListener("mousedown",sf)}
var mb=document.getElementById("rr-mute");if(mb)mb.addEventListener("click",function(){muted=!muted;if(master)master.gain.value=muted?0:0.22;mb.textContent=muted?"Sound: off":"Sound: on";mb.setAttribute("aria-pressed",muted)});
/* ---------- drawing ---------- */
var SKIN=["#f1c7a3","#d9a77a","#b07a4f","#8a5a3a","#5e3b26"],HAIRC=["#1b1b1b","#5a3a1e","#a0522d","#d8c27a","#9a9a9a","#e8e8e8"],SHIRT=["#e4572e","#2a9d8f","#4d7cfe","#b55dde","#F27A1A","#3c3c3c","#ffffff"];
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x|0,y|0,w,h)}
var R3=null;function txt(s,x,y,c,sz,al){var px=Math.max(6,Math.round((sz||8)*0.86*2)/2);ctx.font=R3?"800 "+(px*1.3).toFixed(1)+"px system-ui,\"Segoe UI\",Roboto,Arial,sans-serif":px+"px "+(PL?PL.FONT:'"Courier New",monospace');if(R3){ctx.textAlign=al||"left";ctx.save();ctx.shadowColor="rgba(0,0,0,.85)";ctx.shadowBlur=4;ctx.fillStyle=c||"#fff";ctx.fillText(s,x,y);ctx.restore();return}ctx.textAlign=al||"left";ctx.fillStyle="#000";ctx.fillText(s,x+1,y+1);ctx.fillStyle=c||"#fff";ctx.fillText(s,x,y)}
G.drawMusician=function(c,m,x,y,s,bob,slot){var lk=m.art?[5,0,4,GCOL[m.g]||0,0]:m.lk,R2=function(a,b,w,h,col){c.fillStyle=col;c.fillRect(Math.round(x+a*s),Math.round(y+b*s),Math.round(w*s),Math.round(h*s))},hc=m.art?"#3b4351":HAIRC[lk[2]];
 y+=bob?s:0;
 if(lk[1]===4)R2(1,1,8,9,hc);
 R2(2,2,6,6,m.art?"#c3ccd4":SKIN[lk[0]]);R2(3,4,1,1,"#111");R2(6,4,1,1,"#111");
 if(lk[1]===0)R2(2,1,6,2,hc);if(lk[1]===1){R2(1,1,8,2,hc);R2(1,3,1,4,hc);R2(8,3,1,4,hc)}if(lk[1]===2){R2(2,0,6,3,hc)}if(lk[1]===3){R2(1,0,8,2,"#333");R2(0,2,10,1,"#333")}if(lk[1]===5){R2(4,0,2,2,hc)}
 if(lk[4]===1)R2(2,6,6,2,hc);if(lk[4]===2){R2(2,4,6,1,"#111")}if(lk[4]===3)R2(3,7,4,1,"#c33");
 R2(2,8,6,6,SHIRT[lk[3]]);R2(1,9,1,4,m.art?"#c3ccd4":SKIN[lk[0]]);R2(8,9,1,4,m.art?"#c3ccd4":SKIN[lk[0]]);R2(3,14,2,4,"#223");R2(5,14,2,4,"#223");
 if(slot==="LG"||slot==="RG")R2(0,10,10,2,"#8b5a2b");if(slot==="BS")R2(0,11,11,2,"#444");if(slot==="KY")R2(-1,13,12,2,"#ddd");if(slot==="DR"){R2(0,13,10,4,"#c33");R2(-1,10,3,1,"#ccc")}if(slot==="LV")R2(9,6,1,6,"#999")};
var GCOL={};var ORDER=["LG","RG","LV","BS","DR","KY","WC"];
function draw(){var t=G.phase==="play"?((PL&&PL.paused&&G.pt!=null)?G.pt:now()):performance.now()/1000,beat=G.chart?Math.floor((t-2)/G.chart.b):Math.floor(t*2);
 R3=window.__riff3d&&window.__riff3d.on()?window.__riff3d:null;
 if(R3){ctx.clearRect(0,0,W,H);R3.frame(G,t,{TRAVEL:TRAVEL,HIT_Y:HIT_Y,TOP_Y:TOP_Y})}
 if(!R3){rect(0,0,W,H,"#0b0f1a");
 // stage strip with band
 rect(0,0,W,TOP_Y,"#141b2d");for(var y=0;y<TOP_Y;y+=4)rect(0,y,W,1,"rgba(255,255,255,0.03)");rect(0,TOP_Y-6,W,6,"#3a2a1c")}
 var bm=ORDER.filter(function(s){return M(s)}),gap=W/(bm.length+1);
 if(!R3)bm.forEach(function(s,i){G.drawMusician(ctx,M(s),Math.round(gap*(i+1)-10),18,2,(beat+i)%2===0&&G.phase==="play",s);txt(SLOTN[s],Math.round(gap*(i+1)),70,"#cfd6e4",7,"center")});
 if(G.starOn>0&&!R3){ctx.fillStyle="rgba(181,93,222,"+(0.15+0.1*Math.sin(t*12))+")";ctx.fillRect(0,0,W,TOP_Y)}
 if(G.phase==="play"&&G.song){var hl=G.song.name+" | "+G.song.c,hs=7;ctx.font=hs*0.86+"px "+(PL?PL.FONT:"monospace");if(ctx.measureText(hl).width>W-8)hl=G.song.name;while(hl.length>4&&ctx.measureText(hl).width>W-8)hl=hl.slice(0,-4).replace(/\s+$/,"")+"...";rect(0,0,W,13,"rgba(0,0,0,0.6)");txt(hl,W/2,10,"#ffffff",hs,"center")}
 // highway
 var lw=52,x0=(W-lw*5)/2;if(!R3){rect(x0-3,TOP_Y,lw*5+6,H-TOP_Y,"#1a1f2e");
 for(var l=0;l<5;l++){rect(x0+l*lw,TOP_Y,1,H-TOP_Y,"#2c3550");}
 for(var bl=Math.ceil((t-TRAVEL)/((G.chart&&G.chart.b)||0.5));G.chart&&bl*G.chart.b<t+TRAVEL;bl++){var yy=HIT_Y-(bl*G.chart.b+2-t)/TRAVEL*(HIT_Y-TOP_Y);if(yy>TOP_Y&&yy<H)rect(x0,yy,lw*5,1,"#232b42")}
 rect(x0,HIT_Y-2,lw*5,4,G.starOn>0?"#b55dde":"#cfd6e4");
 for(l=0;l<5;l++){var on=G.keysDown[l]&&performance.now()-G.keysDown[l]<110;rect(x0+l*lw+6,HIT_Y-7,lw-12,14,on?LANES[l][2]:"#2c3550");rect(x0+l*lw+10,HIT_Y-3,lw-20,6,"#0b0f1a");txt(LANES[l][1],x0+l*lw+lw/2,H-24,LANES[l][2],7,"center");txt("DFJKL"[l],x0+l*lw+lw/2,H-12,"#7d8aa8",8,"center")}}
 if(G.phase==="play"){if(!R3)for(var i=0;i<G.notes.length;i++){var n=G.notes[i];if(n.t>t+TRAVEL)break;if(n.h>0)continue;var ny=HIT_Y-(n.t-t)/TRAVEL*(HIT_Y-TOP_Y);if(ny<TOP_Y-8||ny>H)continue;var col=n.h<0?"#555":n.star?"#ffffff":LANES[n.l][2];
   rect(x0+n.l*lw+7,ny-5,lw-14,10,"#000");rect(x0+n.l*lw+8,ny-4,lw-16,8,col);rect(x0+n.l*lw+8,ny-4,lw-16,2,"rgba(255,255,255,0.5)");if(n.star)rect(x0+n.l*lw+lw/2-3,ny-2,6,4,LANES[n.l][2])}
  G.fx=G.fx.filter(function(f){return t-f.t<0.25});if(!R3)G.fx.forEach(function(f){var a=1-(t-f.t)/0.25;if(f.k==="x")return;ctx.fillStyle=f.k==="p"?"rgba(255,255,255,"+a+")":"rgba(120,200,255,"+a+")";ctx.fillRect(x0+f.l*lw+4,HIT_Y-12-(1-a)*10,lw-8,3)});
  // HUD
  var HT=R3?6:TOP_Y;if(R3){var hg=ctx.createLinearGradient(0,0,0,70);hg.addColorStop(0,"rgba(6,8,20,.8)");hg.addColorStop(1,"rgba(6,8,20,0)");ctx.fillStyle=hg;ctx.fillRect(0,0,W,70)}else rect(0,TOP_Y,64,58,"rgba(0,0,0,0.55)");txt("SCORE",4,TOP_Y+11,"#7d8aa8",7);txt(String(G.score),4,TOP_Y+24,"#fff",10);txt("COMBO",4,TOP_Y+37,"#7d8aa8",7);txt(String(G.combo),4,TOP_Y+51,"#fff",11);
  rect(W-46,TOP_Y,46,58,"rgba(0,0,0,0.55)");txt("x"+(G.mult*(G.starOn>0?2:1)),W-23,TOP_Y+24,G.starOn>0?"#e3b7ff":"#fff",16,"center");
  rect(W-40,TOP_Y+34,34,8,"#2c3550");rect(W-40,TOP_Y+34,34*Math.min(1,G.meter/100),8,G.meter>=50?"#b55dde":"#6a4c93");txt("STAR",W-23,TOP_Y+53,G.meter>=50?"#e3b7ff":"#7d8aa8",7,"center");
  var pr=Math.min(1,t/G.chart.end);rect(x0,TOP_Y,lw*5*pr,2,"#2a9d8f");
  if(t-G.lastJt<0.6)txt(G.lastJ,W/2,TOP_Y+40,G.lastJ==="MISS"?"#ff6b6b":G.lastJ==="PERFECT"?"#ffffff":G.lastJ==="STAR POWER"?"#e3b7ff":"#9fd8ff",14,"center");
  if(t<2)txt(t<1?"READY":"GO!",W/2,200,"#fff",20,"center")}
 else{txt("RETRO RIFF",W/2,190,"#fff",22,"center");txt("HOUSE BAND",W/2,212,"#9fd8ff",9,"center");txt(SONGS.length+" PUBLIC-DOMAIN SONGS",W/2,230,"#F27A1A",9,"center")}}
var pausedAt=0;if(PL)PL.pauseCtl({canvas:cv,host:document.querySelector(".rr-tools"),playing:function(){return G.phase==="play"},onChange:function(p){if(p){pausedAt=performance.now();G.pt=now();try{AC&&AC.suspend()}catch(e){}}else{G.t0+=(performance.now()-pausedAt)/1000;G.pt=null;try{AC&&AC.resume()}catch(e){}}}});
function loop(){update();draw();if(PL&&PL.paused&&G.phase==="play")PL.pauseScreen(ctx,W,H,performance.now()/1000);requestAnimationFrame(loop)}
/* roster table */
var tb=document.querySelector("#rr-roster tbody");
var AB=[["tim","Timing"],["stk","Streak"],["star","Star power"],["sty","Steadiness"]],SLN={LV:"Lead vocals",LG:"Lead guitar",RG:"Rhythm guitar",BS:"Bass",DR:"Drums",KY:"Keys",WC:"Wildcard"};
function esc(t){return String(t).replace(/[&<>"]/g,function(ch){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[ch]})}
function renderRoster(){if(!tb)return;
 tb.innerHTML=ORDER.filter(function(s){return M(s)}).map(function(s){var m=M(s),top=AB.reduce(function(a,b){return m.a[b[0]]>m.a[a[0]]?b:a});
  if(m.art)return"<tr><td><canvas class=\"rr-face\" width=\"24\" height=\"40\" data-s=\""+s+"\"></canvas></td><td><b>"+esc(m.c)+"</b><small>"+SLN[s]+" slot &middot; "+esc(m.i)+" &middot; "+esc(m.g)+"</small></td><td colspan=\"4\" class=\"rr-even\">Same ratings for every artist (a game setting, not a ranking).</td></tr>";
  return"<tr><td><canvas class=\"rr-face\" width=\"24\" height=\"40\" data-s=\""+s+"\"></canvas></td><td><b>"+m.c+"</b><small>"+SLN[s]+"</small></td>"+AB.map(function(a){return'<td class="'+(a===top?"top":"")+'"><span class="rr-bar"><i style="width:'+m.a[a[0]]*10+'%"></i></span><b>'+m.a[a[0]]+"</b></td>"}).join("")+"</tr>"}).join("");
 tb.querySelectorAll("canvas").forEach(function(c){var x=c.getContext("2d");x.imageSmoothingEnabled=false;G.drawMusician(x,M(c.dataset.s),2,2,2,false,c.dataset.s)});
 var art=ORDER.some(function(s){return M(s)&&M(s).art}),bn=document.getElementById("rr-bandnote");
 if(bn)bn.innerHTML="<b>House band.</b> Every musician is fictional and appears under a code name."}
renderRoster();
/* band picker hook (bands.js): replace the lineup in place, save it, redraw the roster */
/* test hook: renders one song offline and reports level and pitch accuracy (used by the local test; harmless in production) */
G.render=function(i,opt){opt=opt||{};var S=SONGS[i],c=LIB.build(S),sr=22050,secs=Math.min(opt.secs||c.end,c.end),OC=window.OfflineAudioContext||window.webkitOfflineAudioContext;
 var oc=new OC(1,Math.ceil(secs*sr),sr),m=oc.createGain();m.gain.value=0.22;m.connect(oc.destination);var nb=mkNoise(oc),only=opt.only;
 ["lead","bass","stab","drum"].forEach(function(k){if(only&&only!==k)return;c[k].forEach(function(e){if(e.t<secs)playEv(oc,m,nb,k,e,e.t,false)})});
 return oc.startRendering().then(function(buf){var d=buf.getChannelData(0),pk=0,sq=0,n=d.length;for(var j=0;j<n;j++){var v=Math.abs(d[j]);if(v>pk)pk=v;sq+=d[j]*d[j]}
  var checks=[];if(only==="lead"){for(var q=0;q<c.lead.length&&checks.length<(opt.n||14);q++){var e=c.lead[q],nx=c.lead[q+1];if(e.d<0.12||(nx&&nx.t<e.t+0.12))continue;var a=Math.floor((e.t+0.03)*sr),b=Math.min(n,Math.floor((e.t+Math.min(e.d,0.3)-0.01)*sr)),z=0;for(var j2=a+1;j2<b;j2++)if((d[j2-1]<0)!==(d[j2]<0))z++;checks.push({want:+e.f.toFixed(1),got:+(z/2/((b-a)/sr)).toFixed(1)})}}
  return{peak:pk,rms:Math.sqrt(sq/n),secs:secs,checks:checks}})};
/* demo states for screenshots (localhost only) */
var demo=local&&q.get("demo");
if(demo==="play"){start(Math.max(0,Math.min(SONGS.length-1,+(q.get("song")||0))));G.t0-=+(q.get("at")||12);G.score=4820;G.combo=37;G.maxCombo=37;G.mult=4;G.meter=62;G.lastJ="PERFECT";G.lastJt=1e9;
 var tt=now();G.notes.forEach(function(n){if(n.t<tt-0.2)n.h=2});G.lastJt=tt;G.chart.lead=[];G.chart.bass=[];G.chart.drum=[];}
else if(demo==="results"){start(0);G.perfect=Math.round(G.notes.length*.78);G.good=Math.round(G.notes.length*.15);G.miss=G.notes.length-G.perfect-G.good;G.maxCombo=94;G.score=61240;results()}
else menu();
loop();
})();
