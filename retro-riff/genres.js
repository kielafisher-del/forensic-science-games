/* Retro Riff genre tracks. Every track here is an ORIGINAL tune composed in code (seeded patterns, scales and chord loops).
   Nothing is copied or imitated from any existing song: no melody, lyric or title is taken from real music.
   There are no vocals or lyrics. Sounds are synthesized in the browser. Extends window.RIFF_LIB (songs.js). */
(function(root){
"use strict";
var L=root.RIFF_LIB;if(!L)return;
function hz(m){return 440*Math.pow(2,(m-69)/12)}
function rng(s){s=(s>>>0)||1;return function(){s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296}}
var SC={maj:[0,2,4,5,7,9,11],min:[0,2,3,5,7,8,10],pmin:[0,3,5,7,10],pmaj:[0,2,4,7,9],blues:[0,3,5,6,7,10],dor:[0,2,3,5,7,9,10],mix:[0,2,4,5,7,9,10]};
var CQ={"":[0,4,7],m:[0,3,7],d7:[0,4,7,10],m7:[0,3,7,10],M7:[0,4,7,11],s:[0,5,7],p:[0,7,12]};
function prog(str){return str.split(/\s+/).filter(Boolean).map(function(t){var m=/^(\d+)(m7|M7|d7|m|s|p)?$/.exec(t);if(!m)throw new Error("bad chord "+t);return{o:+m[1],q:m[2]||""}})}
/* pattern helpers: 16-character strings per bar, x = hit, r = hit plus a quick repeat, . = rest */
var STY={
 boombap:{d:{k:"x.....x..x......",s:"....x.......x...",h:"x.x.x.x.x.x.x.x."},sh16:0.3,fill:1,art:0.45,pool:[0,17],scale:"pmin",
  bass:[[0,0,4],[6,0,2],[10,7,3]],stab:[[0,6],[8,4]],
  rhy:[[[0,2],[3,1],[4,2],[8,2],[11,1],[12,2]],[[0,2],[2,1],[4,2],[7,1],[8,3],[12,2]],[[0,3],[4,2],[6,1],[8,2],[12,4]]],
  rhyH:[[[0,1],[2,1],[3,1],[4,2],[7,1],[8,1],[10,1],[11,1],[12,2],[15,1]],[[0,2],[2,1],[3,1],[4,1],[6,1],[8,2],[11,1],[12,1],[13,1],[14,2]],[[0,1],[1,1],[2,2],[4,2],[6,1],[7,1],[8,2],[10,1],[12,3]]]},
 trap:{d:{k:"x.....x...x.....",s:"........x.......",h:"x.xxx.xrx.xxx.xr"},sh16:0,fill:0,art:0.5,pool:[0,17],scale:"pmin",
  bass:[[0,0,6],[8,0,3],[12,3,2]],stab:[[0,8]],
  rhy:[[[0,2],[4,2],[6,1],[8,2],[12,2]],[[0,3],[4,1],[6,2],[10,2],[14,1]],[[0,2],[3,1],[6,2],[8,3]]],
  rhyH:[[[0,1],[2,1],[4,1],[6,1],[7,1],[8,2],[10,1],[12,1],[14,1],[15,1]],[[0,2],[3,1],[4,1],[6,1],[8,1],[10,1],[11,1],[12,2],[14,2]],[[0,1],[1,1],[2,1],[4,2],[6,2],[8,1],[9,1],[10,2],[12,3]]]},
 pop:{d:{k:"x.......x.x.....",s:"....x.......x...",h:"x.x.x.x.x.x.x.x."},sh16:0,fill:1,art:0.8,pool:[0,19],scale:"maj",
  bass:[[0,0,3],[4,0,2],[8,0,3],[12,7,2]],stab:[[0,4],[6,2],[8,4],[14,2]],
  rhy:[[[0,4],[4,2],[6,2],[8,4],[12,4]],[[0,2],[2,2],[4,4],[8,2],[10,2],[12,4]],[[0,3],[3,1],[4,4],[8,4],[12,2],[14,2]]],
  rhyH:[[[0,2],[2,2],[4,2],[6,2],[8,2],[10,1],[11,1],[12,2],[14,2]],[[0,1],[1,1],[2,2],[4,2],[6,1],[7,1],[8,2],[10,2],[12,4]],[[0,2],[2,1],[3,1],[4,2],[6,2],[8,2],[10,2],[12,2],[14,2]]]},
 country:{d:{k:"x.......x.......",s:"....x.......x...",h:"xxxxxxxxxxxxxxxx"},sh16:0,fill:1,art:0.7,pool:[0,19],scale:"maj",
  bass:[[0,0,3],[4,7,3],[8,0,3],[12,7,3]],stab:[[2,2],[6,2],[10,2],[14,2]],
  rhy:[[[0,3],[3,1],[4,4],[8,3],[11,1],[12,4]],[[0,2],[2,2],[4,4],[8,2],[10,2],[12,4]],[[0,4],[4,2],[6,2],[8,4],[12,4]]],
  rhyH:[[[0,2],[2,1],[3,1],[4,2],[6,1],[7,1],[8,2],[10,1],[11,1],[12,2],[14,2]],[[0,1],[1,1],[2,1],[3,1],[4,2],[6,2],[8,1],[9,1],[10,2],[12,4]],[[0,2],[2,2],[4,1],[5,1],[6,2],[8,2],[10,1],[11,1],[12,3]]]},
 rock:{d:{k:"x.....x.x.......",s:"....x.......x...",h:"x.x.x.x.x.x.x.x."},sh16:0,fill:1,art:0.8,pool:[0,19],scale:"pmin",
  bass:[[0,0,2],[2,0,2],[4,0,2],[6,0,2],[8,0,2],[10,0,2],[12,0,2],[14,0,2]],stab:[[0,6],[8,6]],
  rhy:[[[0,4],[4,2],[6,2],[8,4],[12,2],[14,2]],[[0,2],[2,2],[4,4],[8,2],[10,2],[12,4]],[[0,3],[3,1],[4,2],[6,2],[8,4],[12,4]]],
  rhyH:[[[0,2],[2,1],[3,1],[4,2],[6,2],[8,2],[10,1],[11,1],[12,2],[14,2]],[[0,1],[2,1],[4,2],[6,1],[7,1],[8,2],[10,2],[12,1],[13,1],[14,2]],[[0,2],[2,2],[4,1],[5,1],[6,2],[8,2],[10,2],[12,2],[14,2]]]},
 rnb:{d:{k:"x.....x...x.....",s:"....x.......x...",h:"x.x.x.x.x.x.x.x."},sh16:0.35,fill:0,art:0.9,pool:[0,19],scale:"pmaj",
  bass:[[0,0,6],[8,0,2],[12,7,3]],stab:[[0,6],[6,2],[8,6]],
  rhy:[[[0,3],[3,3],[6,2],[8,4],[12,4]],[[0,4],[4,2],[6,2],[8,3],[11,1],[12,4]],[[0,2],[2,2],[4,4],[8,2],[10,2],[12,4]]],
  rhyH:[[[0,2],[2,1],[3,1],[4,2],[6,1],[7,1],[8,2],[10,2],[12,1],[13,1],[14,2]],[[0,1],[1,1],[2,2],[4,2],[6,2],[8,1],[9,1],[10,2],[12,3],[15,1]],[[0,3],[3,1],[4,1],[5,1],[6,2],[8,2],[10,1],[11,1],[12,2],[14,2]]]},
 edm:{d:{k:"x...x...x...x...",s:"....x.......x...",h:"..x...x...x...x.",c:"x..............."},sh16:0,fill:1,art:0.6,pool:[0,19],scale:"min",
  bass:[[2,0,2],[6,0,2],[10,0,2],[14,0,2]],stab:[[0,6],[8,6]],
  rhy:[[[0,2],[2,2],[4,2],[6,2],[8,2],[10,2],[12,2],[14,2]],[[0,2],[2,2],[4,2],[6,2],[8,4],[12,4]],[[0,4],[4,2],[6,2],[8,2],[10,2],[12,4]]],
  rhyH:[[[0,1],[1,1],[2,1],[3,1],[4,1],[5,1],[6,1],[7,1],[8,1],[9,1],[10,1],[11,1],[12,1],[13,1],[14,1],[15,1]],[[0,2],[2,1],[3,1],[4,2],[6,1],[7,1],[8,2],[10,1],[11,1],[12,2],[14,2]],[[0,1],[1,1],[2,2],[4,1],[5,1],[6,2],[8,2],[10,2],[12,1],[13,1],[14,2]]]},
 latin:{d:{k:"x..x..x.x..x..x.",s:"....x.......x...",h:"x.x.x.x.x.x.x.x."},sh16:0,fill:0,art:0.65,pool:[0,19],scale:"min",
  bass:[[0,0,3],[3,0,3],[6,7,2],[8,0,3],[11,0,3],[14,7,2]],stab:[[3,2],[6,2],[11,2],[14,2]],
  rhy:[[[0,3],[3,3],[6,2],[8,3],[11,3],[14,2]],[[0,2],[2,1],[3,3],[6,2],[8,2],[10,1],[11,3],[14,2]],[[0,3],[3,3],[6,2],[8,4],[12,4]]],
  rhyH:[[[0,2],[2,1],[3,2],[5,1],[6,2],[8,2],[10,1],[11,2],[13,1],[14,2]],[[0,1],[1,1],[3,2],[5,1],[6,1],[7,1],[8,2],[11,2],[13,1],[14,1],[15,1]],[[0,2],[3,1],[4,1],[6,2],[8,1],[9,1],[11,2],[14,2]]]},
 bossa:{d:{k:"x.....x.x.....x.",s:"..x...x...x...x.",h:"x.x.x.x.x.x.x.x."},sh16:0,fill:0,art:0.8,pool:[0,19],scale:"maj",
  bass:[[0,0,3],[6,7,2],[8,0,3],[14,7,2]],stab:[[2,2],[6,2],[10,2],[14,2]],
  rhy:[[[0,3],[3,3],[6,2],[8,3],[11,3],[14,2]],[[0,4],[4,2],[6,2],[8,4],[12,4]],[[0,2],[2,2],[4,4],[8,3],[11,1],[12,4]]],
  rhyH:[[[0,2],[2,1],[3,2],[5,1],[6,2],[8,2],[10,1],[11,2],[13,1],[14,2]],[[0,2],[2,2],[4,1],[5,1],[6,2],[8,2],[10,2],[12,2],[14,2]],[[0,1],[1,1],[3,2],[6,2],[8,1],[9,1],[11,2],[14,2]]]},
 swing:{d:{k:"x.......x.......",s:"............x...",h:"x...x.x.x...x.x."},sh16:0,swing:0.667,fill:0,art:0.8,pool:[0,19],scale:"blues",bass:"walk",stab:[[6,3],[14,3]],
  rhy:[[[0,4],[6,2],[8,4],[14,2]],[[0,2],[2,2],[6,2],[8,2],[10,2],[12,4]],[[0,3],[4,2],[6,2],[8,4],[12,4]]],
  rhyH:[[[0,2],[2,2],[4,2],[6,2],[8,2],[10,2],[12,2],[14,2]],[[0,2],[2,1],[3,1],[4,2],[6,2],[8,2],[10,1],[11,1],[12,2],[14,2]],[[0,2],[2,2],[4,1],[5,1],[6,2],[8,2],[10,2],[12,4]]]},
 funk:{d:{k:"x..x..x...x..x..",s:"....x.......x...",h:"xxxxxxxxxxxxxxxx"},sh16:0.15,fill:1,art:0.5,pool:[0,19],scale:"dor",
  bass:[[0,0,2],[3,0,1],[6,7,2],[8,0,2],[11,0,1],[13,10,1],[14,7,2]],stab:[[2,1],[3,1],[6,1],[10,1],[11,1],[14,1]],
  rhy:[[[0,2],[3,1],[4,2],[6,1],[8,2],[11,1],[12,2],[14,1]],[[0,1],[2,1],[3,2],[6,2],[8,1],[10,2],[12,3]],[[0,2],[2,1],[4,2],[7,1],[8,2],[10,1],[11,1],[12,2]]],
  rhyH:[[[0,1],[2,1],[3,1],[4,1],[6,1],[7,1],[8,1],[10,1],[11,1],[12,1],[14,1],[15,1]],[[0,2],[2,1],[3,1],[5,1],[6,1],[8,2],[10,1],[11,1],[13,1],[14,2]],[[0,1],[1,1],[3,1],[4,2],[7,1],[8,1],[9,1],[11,1],[12,2],[15,1]]]}
};
function lvOf(S){return S.lv}
function build(S,T0,spb){
 var sp=STY[S.sty],bars=S.bars||16,total=bars*16,P=prog(S.prog),P2=S.prog2?prog(S.prog2):P,tonic=S.root,sc=SC[S.scale||sp.scale];
 var swing=S.swing!=null?S.swing:(sp.swing||0),sh16=S.sh16!=null?S.sh16:(sp.sh16||0),art=S.art||sp.art;
 function chordAt(bar){if(P.length===bars)return P[bar];var sec=Math.floor(bar/4),p=(sec%4===2)?P2:P;return p[bar%p.length]}
 function tm(step){var s=step;if(step%4===2)s+=swing;else if(step%2===1)s+=sh16;return T0+s*spb}
 function pcs(ch){return CQ[ch.q].map(function(t){return((tonic+ch.o+t)%12+12)%12})}
 var lead=[],bass=[],stab=[],drum=[];
 /* pitch pool for the lead */
 var pool=[],lo=tonic+(sp.pool?sp.pool[0]:0),hi=tonic+(sp.pool?sp.pool[1]:19);
 for(var m=lo-12;m<=hi;m++){var pc=((m-tonic)%12+12)%12;if(m>=lo&&sc.indexOf(pc)>=0)pool.push(m)}
 var tpls=(S.lv===2&&sp.rhyH)?sp.rhyH:sp.rhy;
 function nextIdx(prev,ch,strong,r){var cp=pcs(ch),best=[],w=0,i,d,b,tot=0,wt=[];
  for(i=Math.max(0,prev-3);i<=Math.min(pool.length-1,prev+3);i++){d=Math.abs(i-prev);b=[1,3,2,0.8][d];if(strong&&cp.indexOf(((pool[i]%12)+12)%12)>=0)b*=3;wt.push([i,b]);tot+=b}
  var x=r()*tot;for(i=0;i<wt.length;i++){x-=wt[i][1];if(x<=0)return wt[i][0]}return wt[wt.length-1][0]}
 /* melody: 4-bar sections. Section A repeats (with a changed last bar), section B is a new idea, and the song ends on the tonic. */
 var prev=Math.floor(pool.length*0.35),nsec=Math.ceil(bars/4);
 for(var bar=0;bar<bars;bar++){
  var sec=Math.floor(bar/4),b4=bar%4,type=(bars===12)?(sec===2?1:0):((sec%4===2)?1:0),variant=(sec%4===1&&b4===3)?1:0,ch=chordAt(bar);
  var tpl=tpls[[0,1,0,2][b4]%tpls.length],rr=rng((S.seed*977+type*131+b4*17+variant*503+7)>>>0);
  tpl.forEach(function(ev,k){var st=ev[0],ln=ev[1],strong=st%4===0;prev=nextIdx(prev,ch,strong,rr);var idx=prev;
   if(bar===bars-1&&k===tpl.length-1){var tn=-1,bd=99;pool.forEach(function(p,j){if(((p-tonic)%12+12)%12===0&&Math.abs(j-Math.floor(pool.length*0.4))<bd){bd=Math.abs(j-Math.floor(pool.length*0.4));tn=j}});if(tn>=0){idx=tn;prev=tn}ln=Math.max(ln,8-st%4)}
   var step=bar*16+st,mm=pool[idx];lead.push({t:tm(step),f:hz(mm),d:ln*spb*art,m:mm,q:step})});
  /* bass */
  var base=tonic+ch.o;while(base>47)base-=12;while(base<36)base+=12;
  if(sp.bass==="walk"){var nx=chordAt((bar+1)%bars),nb=tonic+nx.o;while(nb>47)nb-=12;while(nb<36)nb+=12;var cts=CQ[ch.q],wr=rng((S.seed*31+bar*7+3)>>>0);
   var wn=[base,base+cts[1]%12,base+cts[2]%12,nb+(wr()<0.5?-1:1)];if(wn[3]<34)wn[3]+=2;
   wn.forEach(function(p,j){bass.push({t:tm(bar*16+j*4),f:hz(p),d:4*spb*0.92})})}
  else sp.bass.forEach(function(e){bass.push({t:tm(bar*16+e[0]),f:hz(base+e[1]),d:e[2]*spb*0.92})});
  /* chord stabs */
  if(sp.stab){var vs=CQ[ch.q].map(function(t){var p=tonic+ch.o+t;while(p>70)p-=12;while(p<55)p+=12;return p});
   sp.stab.forEach(function(e){stab.push({t:tm(bar*16+e[0]),fs:vs.map(hz),d:e[1]*spb*0.85})})}
  /* drums */
  var dk=sp.d;["k","s","h","c"].forEach(function(inst){var pat=dk[inst];if(!pat)return;
   for(var i=0;i<16;i++){var chx=pat.charAt(i);if(chx==="."||(inst==="c"&&bar%8!==0))continue;
    if(bar===0&&i<0)continue;drum.push({t:tm(bar*16+i),k:inst});if(chx==="r")drum.push({t:tm(bar*16+i)+0.5*spb,k:inst})}});
  if(sp.fill&&b4===3&&bar<bars-1)for(var f=12;f<16;f++)drum.push({t:tm(bar*16+f),k:"s"});
  if(bar>0&&bar%8===0&&!dk.c)drum.push({t:tm(bar*16),k:"c"});
 }
 drum.sort(function(a,b){return a.t-b.t});
 return{lead:lead,bass:bass,stab:stab,drum:drum,total:total,endT:T0+total*spb,bl:16,bu:4,pick:0}}
L.styleBuild=build;
/* ---------- tracks ---------- */
var CNAME=["Hip-Hop/Rap","Pop","Country","Rock","R&B","EDM/Dance","Latin","Jazz and Funk"];
var T=[
 ["Hip-Hop/Rap","boombap","bboom","Boom Bap Breakroom",0,90,57,"0m7 0m7 5m7 7d7",null,101,"pmin"],
 ["Hip-Hop/Rap","boombap","chalk","Chalkboard Flow",0,86,55,"0m 8 3 10",null,102,"pmin"],
 ["Hip-Hop/Rap","trap","trapdoor","Trap Door Study Hall",1,140,52,"0m 0m 8 10",null,103,"pmin",20],
 ["Hip-Hop/Rap","boombap","hallcy","Hallway Cipher Rush",2,98,59,"0m 5m 0m 7d7",null,104,"blues"],
 ["Pop","pop","sticker","Neon Sticker Parade",0,112,60,"0 7 9m 5",null,111,"maj"],
 ["Pop","pop","glitter","Glitter Pen Parade Float",0,104,62,"0 5 9m 7",null,112,"maj"],
 ["Pop","pop","busstop","Bus Stop Daydream Express",1,118,57,"0m 8 3 10","0m 5m 8 10",113,"min"],
 ["Pop","pop","sparkle","Group Project Sparkle",2,126,64,"0 9m 5 7","5 7 0 9m",114,"maj"],
 ["Country","country","barn","Dusty Barn Shuffle",0,104,55,"0 0 5 7",null,121,"pmaj"],
 ["Country","country","fence","Fencepost Two-Step",0,120,52,"0 5 0 7",null,122,"pmaj"],
 ["Country","country","truck","Pickup Truck Parade",1,132,62,"0 9m 5 7","5 5 0 7",123,"pmaj"],
 ["Country","country","hayloft","Hayloft Barn Dance Sprint",2,144,55,"0 5 0 7","5 7 0 0",124,"pmaj"],
 ["Rock","rock","garage","Garage Amp Warmup",0,112,52,"0p 0p 5p 7p",null,131,"pmin"],
 ["Rock","rock","lunchroom","Lunchroom Riff Rally",0,124,57,"0p 10p 5p 0p",null,132,"pmin"],
 ["Rock","rock","detention","Detention Slip Overdrive",1,138,59,"0p 8p 10p 7p","8p 10p 0p 0p",133,"pmin"],
 ["Rock","rock","avalanche","Amplifier Avalanche",2,152,52,"0p 3p 5p 7p","5p 5p 7p 7p",134,"pmin"],
 ["R&B","rnb","velvet","Velvet Locker Slow Roll",0,72,58,"0M7 9m7 2m7 7d7",null,141,"pmaj"],
 ["R&B","rnb","lounge","Midnight Study Lounge",0,78,53,"0M7 2m7 4m7 5M7",null,142,"pmaj"],
 ["R&B","rnb","candle","Candlelit Cafeteria",1,84,60,"0m7 8M7 3M7 10d7",null,143,"pmin"],
 ["R&B","rnb","smooth","Smooth Hallway Groove",2,92,55,"0M7 5M7 4m7 9m7","2m7 7d7 0M7 0M7",144,"pmaj"],
 ["EDM/Dance","edm","glowstick","Glow Stick Gymnasium",0,124,57,"0m 8 3 10",null,151,"min"],
 ["EDM/Dance","edm","lasertag","Laser Tag Lunch Break",0,128,60,"0m 5 8 7",null,152,"min"],
 ["EDM/Dance","edm","pixel","Pixel Pulse Parade",1,132,55,"0m 0m 8 10","8 10 0m 0m",153,"min"],
 ["EDM/Dance","edm","beacon","Bassline Beacon",2,140,52,"0m 3 8 10","8 10 0m 0m",154,"min"],
 ["Latin","latin","maraca","Maraca Morning Mixer",0,100,57,"0m 5m 7d7 0m",null,161,"min"],
 ["Latin","latin","sidewalk","Sidewalk Salsa Sketch",0,96,55,"0 5 7 0",null,162,"pmaj"],
 ["Latin","bossa","breeze","Bossa Breeze Block",1,120,60,"0M7 2m7 7d7 0M7",null,163,"maj"],
 ["Latin","latin","carousel","Carousel of Congas",2,108,59,"0m 8 10 7d7",null,164,"min"],
 ["Jazz and Funk","swing","walkthru","Walking Bass Walkthrough",0,112,53,"0d7 5d7 0d7 0d7 5d7 5d7 0d7 0d7 7d7 5d7 0d7 7d7",null,171,"blues",12],
 ["Jazz and Funk","swing","brushes","Brushes and Blue Notes",0,100,55,"2m7 7d7 0M7 0M7",null,172,"blues"],
 ["Jazz and Funk","funk","scratch","Chicken Scratch Alley",1,104,52,"0m7 0m7 0m7 5d7",null,173,"dor"],
 ["Jazz and Funk","funk","pantry","Pantry Pocket Groove",2,112,57,"0m7 5d7 0m7 7d7",null,174,"dor"]
];
T.forEach(function(r){L.songs.push({id:r[2],cat:r[0],t:r[3],c:"Forensic Science Games (original tune)",y:"2026",pd:"Original tune composed in code in the style of "+r[0]+". Not based on any existing song.",sty:r[1],lv:r[4],bpm:r[5],root:r[6],prog:r[7],prog2:r[8],seed:r[9],scale:r[10],bars:r[11]||16,ts:[4,4],src:""})});
/* genre tabs first, then the existing categories */
var old=L.cats.slice();L.cats.length=0;CNAME.concat(old).forEach(function(c){L.cats.push(c)});
if(typeof module!=="undefined")module.exports=L;
})(typeof window!=="undefined"?window:(typeof global!=="undefined"?global:this));
