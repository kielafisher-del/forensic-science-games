/* EVIDENCE LOCKER: route evidence to the lab unit that examines it (unit definitions: BJS, Publicly Funded Forensic Crime Laboratories, 2020). */
(function(){var U={FIREARMS:{c:'#FF8A1F',it:['SHELL CASING','FIRED BULLET','PRY BAR MARK']},TRACE:{c:'#5BFF6A',it:['HAIR','CARPET FIBERS','FIRE DEBRIS','GUNSHOT RESIDUE KIT']},DNA:{c:'#FF3EA5',it:['BLOOD SWAB','SALIVA SWAB','CHEWED GUM']},PRINTS:{c:'#2EE6FF',it:['FINGERPRINT LIFT','PALM PRINT CARD']},DOCUMENTS:{c:'#FFD23F',it:['RANSOM NOTE','ALTERED CHECK','TYPED LETTER']},IMPRESSIONS:{c:'#B07CC6',it:['SHOE PRINT CAST','TIRE TRACK PHOTO']},DIGITAL:{c:'#7EC8E3',it:['CELL PHONE','HARD DRIVE','SECURITY VIDEO']}};
var NAMES=Object.keys(U),LX=[40,120,200],S;
function shuffle(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
function mk(){var u=S.bins[Math.floor(Math.random()*3)];var it=U[u].it;return{u:u,n:it[Math.floor(Math.random()*it.length)],pri:S.wave>1&&Math.random()<.18}}
function wave(g){S.wave++;S.bins=shuffle(NAMES.slice()).slice(0,3);S.left=8;S.next=mk();S.msg='WAVE '+S.wave+': NEW UNITS';S.mt=1.6;S.cur=null;S.pause=1.2}
function spawn(g){S.cur=S.next;S.next=mk();S.cur.lane=1;S.cur.x=LX[1];S.cur.y=24;S.cur.fast=false;S.cur.t=0}
function reset(g){S={wave:0,streak:0,msg:'',mt:0,fx:[]};g.S=S;wave(g)}
function speed(g){return(26+S.wave*7)*(g.hard?1.35:1)*(S.cur&&S.cur.pri?1.35:1)}
function land(g){var c=S.cur,b=S.bins[c.lane],ok=b===c.u;S.cur=null;S.left--;
 if(ok){S.streak++;var pts=Math.round((100+(c.fast?Math.max(0,240-c.y0)*.6:0))*(c.pri?2:1)*(1+Math.min(4,Math.floor(S.streak/5))*.25));g.add(pts);S.fx.push({x:LX[c.lane],y:250,t:0,s:'+'+pts,c:'#5BFF6A'});g.sfx('score')}
 else{S.streak=0;g.lives--;S.fx.push({x:LX[c.lane],y:250,t:0,s:'GOES TO '+c.u,c:'#FF3B3B'});g.sfx('bad');S.pause=1.1;if(g.lives<=0){g.over();return}}
 if(S.left<=0)wave(g)}
function move(g,l){if(!S.cur)return;var n=Math.max(0,Math.min(2,l));if(n!==S.cur.lane){S.cur.lane=n;g.sfx('tick')}}
var game={id:'evidence-locker',title:'EVIDENCE\nLOCKER',sub:'ROUTE IT TO THE RIGHT LAB',start:function(g){reset(g)},
 release:function(g,p){if(S.cur&&g.ptr.sy!=null&&p.y-g.ptr.sy>30&&Math.abs(p.x-g.ptr.sx)<40){S.cur.fast=true;S.cur.y0=S.cur.y}},
 update:function(g,dt){if(S.mt>0)S.mt-=dt;S.fx.forEach(function(f){f.t+=dt});S.fx=S.fx.filter(function(f){return f.t<1.1});
  if(S.pause>0){S.pause-=dt;return}if(!S.cur)spawn(g);var c=S.cur;
  if(g.press('left'))move(g,c.lane-1);if(g.press('right'))move(g,c.lane+1);if(g.press('down')||g.press('a')){if(!c.fast){c.fast=true;c.y0=c.y}}
  for(var i=0;i<g.taps.length;i++){var t=g.taps[i];move(g,Math.floor(t.x/80))}
  c.x+=(LX[c.lane]-c.x)*Math.min(1,dt*18);c.y+=(c.fast?320:speed(g))*dt;if(c.y>=232)land(g)},
 draw:function(g,ctx){var W=g.W,l;if(!g.gl){g.rect(0,0,W,g.H,'#101014');for(l=0;l<3;l++){g.rect(l*80+4,14,72,232,'#17171E');for(var y=(g.t*40)%16;y<232;y+=16)g.rect(l*80+4,14+y,72,1,'#22222C')}}
  for(l=0;l<3;l++){var b=S.bins[l],u=U[b];if(!g.gl){g.rect(l*80+4,246,72,58,'#0B0B10');ctx.strokeStyle=u.c;ctx.lineWidth=2;ctx.strokeRect(l*80+5,247,70,56);g.rect(l*80+5,247,70,10,u.c)}g.text(b,l*80+40,268,{align:'center',size:b.length>9?6:b.length>8?7:8,color:'#fff'});g.text('LAB '+(l+1),l*80+40,286,{align:'center',color:'#8F89B8'})}
  var c=S.cur;if(c){var x=c.x,y=c.y;if(!g.gl){g.rect(x-32,y-6,64,40,'#E8E1CF');g.rect(x-32,y-6,64,6,c.pri?'#FF3B3B':'#9A927E')}if(c.pri)g.text('RUSH',x+30,y-5,{align:'right',size:7,color:'#fff',shadow:false});g.wrap(c.n,x-28,y+4,56,{size:7,color:'#20202A',shadow:false},10)}
  if(S.next){g.text('NEXT',W-6,18,{align:'right',size:7,color:'#8F89B8'})}
  S.fx.forEach(function(f){g.text(f.s,f.x,f.y-40-f.t*20,{align:'center',size:f.s.length>10?7:8,color:f.c})});
  if(S.mt>0)g.text(S.msg,W/2,120,{align:'center',size:10,color:'#FFD23F'});
  g.text('\u2665'.repeat(Math.max(0,g.lives)),4,g.H-12,{color:'#FF3EA5'});g.text('W'+S.wave+'  '+S.left+' LEFT  x'+(1+Math.min(4,Math.floor(S.streak/5))*.25),W-4,g.H-12,{align:'right',color:'#FFD23F'});
  if(S.next)g.text(S.next.n.length>12?S.next.n.slice(0,12):S.next.n,W-6,28,{align:'right',size:7,color:'#CFCBEA'})},
 attract:function(g,ctx,t){var y=100+((t*40)%90);g.rect(88,y,64,34,'#E8E1CF');g.rect(88,y,64,6,'#9A927E');g.text('HAIR',120,y+14,{align:'center',color:'#20202A',shadow:false});g.rect(40,196,72,30,'#0B0B10');g.rect(128,196,72,30,'#0B0B10');ctx.strokeStyle='#5BFF6A';ctx.strokeRect(40,196,72,30);ctx.strokeStyle='#FF3EA5';ctx.strokeRect(128,196,72,30);g.text('TRACE',76,207,{align:'center',color:'#5BFF6A'});g.text('DNA',164,207,{align:'center',color:'#FF3EA5'})}};
FSGArcade.run(game)})();
