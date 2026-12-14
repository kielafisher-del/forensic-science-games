/* PRINT MATCH: classify loops, whorls and arches, then match a partial latent to one of four exemplars.
   Prints are computer-generated ridge fields (no real fingerprints). */
(function(){var PW=56,PH=70,S,TYPES=['LOOP','WHORL','ARCH'];
function rng(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function params(type,seed,base){var r=rng(seed),b=base||{};var p={type:type,cx:b.cx!=null?b.cx+(r()-.5)*3:PW/2+(r()-.5)*10,cy:b.cy!=null?b.cy+(r()-.5)*3:PH*.45+(r()-.5)*10,lam:b.lam||4.3+r()*.9,tilt:b.tilt!=null?b.tilt:(r()-.5)*.6,dir:b.dir||(r()<.5?-1:1),spiral:b.spiral!=null?b.spiral:(r()<.5?0:1),H:b.H||8+r()*8,bumps:[]};
 var keep=(b.bumps||[]).slice(0,b.share||0);p.bumps=keep.slice();var n=7+Math.floor(r()*4);for(var i=p.bumps.length;i<n;i++)p.bumps.push({x:6+r()*(PW-12),y:8+r()*(PH-16),a:(r()<.5?-1:1)*(1.6+r()*1.6),s:2.4+r()*2.6});return p}
function phi(p,x,y){var u0=x-p.cx,v0=y-p.cy,c=Math.cos(p.tilt),s=Math.sin(p.tilt),u=u0*c-v0*s,v=u0*s+v0*c,r=Math.sqrt(u*u+v*v);
 if(p.type==='WHORL')return Math.sqrt(u*u+v*v*1.35)+(p.spiral?Math.atan2(v,u)/(2*Math.PI)*p.lam*p.dir:0);
 if(p.type==='ARCH')return -v+p.H*Math.exp(-u*u/(2*90));
 /* LOOP: nested hairpins opening toward one side, blended into arch-like ridges further out */
 var uu=u*p.dir-v*.55,vv=v;var d=vv>0?Math.abs(uu):Math.sqrt(uu*uu+vv*vv);var arch=-v+10*Math.exp(-u*u/300)+4;var w=Math.min(1,Math.max(0,(r-14)/10));return d*(1-w)+arch*w}
function render(p,o){o=o||{};var cv=document.createElement('canvas');cv.width=PW;cv.height=PH;var c=cv.getContext('2d'),im=c.createImageData(PW,PH),D=im.data,rr=rng(o.seed||7);
 for(var y=0;y<PH;y++)for(var x=0;x<PW;x++){var ph=phi(p,x,y)*2*Math.PI/p.lam;for(var i=0;i<p.bumps.length;i++){var b=p.bumps[i],dx=x-b.x,dy=y-b.y;ph+=b.a*Math.exp(-(dx*dx+dy*dy)/(b.s*b.s))}
  var ex=(x-PW/2)/(PW*.47),ey=(y-PH*.52)/(PH*.5),m=ex*ex+ey*ey,k=(y*PW+x)*4,ink=Math.sin(ph)>.05;
  var inside=m<1;if(o.crop){var cx=(x-o.crop.x)/o.crop.r,cy=(y-o.crop.y)/o.crop.r;inside=inside&&cx*cx+cy*cy<1;if(rr()<o.drop)ink=false}
  if(inside&&ink){D[k]=o.latent?40:22;D[k+1]=o.latent?26:20;D[k+2]=o.latent?12:34;D[k+3]=255}else{D[k]=o.latent?214:236;D[k+1]=o.latent?196:232;D[k+2]=o.latent?150:222;D[k+3]=255}}
 c.putImageData(im,0,0);return cv}
function reset(g){S={round:0,ph:'ask',t:0,res:'',ok:0,streak:0,rev:0,sel:0};g.S=S;next(g)}
function next(g){S.round++;S.t=0;S.ph='ask';S.sel=0;var lv=Math.min(5,1+Math.floor(S.round/6));var seed=(Math.random()*1e9)|0;
 if(S.round%3!==0){var ty=TYPES[Math.floor(Math.random()*3)];S.mode='class';S.ans=ty;S.img=render(params(ty,seed));S.lim=Math.max(3,6-lv*.5)}
 else{var ty2=TYPES[Math.floor(Math.random()*3)],base=params(ty2,seed);S.mode='match';S.lim=Math.max(6,14-lv*1.5);S.ex=[];var k=Math.floor(Math.random()*4);S.ans=k;
  for(var i=0;i<4;i++){var p=i===k?base:params(ty2,seed+97*(i+1),{cx:base.cx,cy:base.cy,lam:base.lam,tilt:base.tilt,dir:base.dir,spiral:base.spiral,H:base.H,bumps:base.bumps,share:Math.min(5,lv)});S.ex.push(render(p))}
  var cr={x:base.cx+(Math.random()-.5)*10,y:base.cy+(Math.random()-.5)*10,r:13+Math.random()*3};S.lat=render(base,{latent:1,crop:cr,drop:.12+lv*.03,seed:seed});S.crop=cr}}
function answer(g,i){if(S.ph!=='ask')return;var ok=S.mode==='class'?TYPES[i]===S.ans:i===S.ans;S.pick=i;S.ph='rev';S.rev=0;
 if(ok){S.streak++;var pts=Math.round(((S.mode==='class'?100:300)+Math.max(0,S.lim-S.t)*(S.mode==='class'?30:25))*(1+Math.min(2,Math.floor(S.streak/5))*.5));g.add(pts);S.res='MATCH +'+pts;if(S.mode==='class')S.res=S.ans+' +'+pts;S.ok=1;g.sfx('score')}else{S.streak=0;g.lives--;S.ok=0;S.res=S.mode==='class'?'IT WAS A '+S.ans:'NOT A MATCH';g.sfx('bad')}}
function cells(){return[[18,116],[126,116],[18,218],[126,218]]}
var game={id:'print-match',title:'PRINT\nMATCH',sub:'CLASSIFY. COMPARE. IDENTIFY.',start:function(g){reset(g)},
 update:function(g,dt){if(S.ph==='ask'){S.t+=dt;var n=S.mode==='class'?3:4;
   if(g.press('left'))S.sel=(S.sel+n-1)%n;if(g.press('right'))S.sel=(S.sel+1)%n;if(S.mode==='match'){if(g.press('up')||g.press('down'))S.sel=(S.sel+2)%4}if(g.press('a'))answer(g,S.sel);for(var q=1;q<=n;q++)if(g.press('d'+q))answer(g,q-1);
   for(var i=0;i<g.taps.length;i++){var t=g.taps[i];if(S.mode==='class'){if(t.y>262)answer(g,Math.max(0,Math.min(2,Math.floor(t.x/80))))}else{var cs=cells();for(var j=0;j<4;j++)if(t.x>=cs[j][0]-4&&t.x<cs[j][0]+100&&t.y>=cs[j][1]-4&&t.y<cs[j][1]+100)answer(g,j)}}
   if(S.t>=S.lim){S.streak=0;g.lives--;S.ok=0;S.res='TIME';S.ph='rev';S.rev=0;S.pick=-1;g.sfx('bad')}}
  else{S.rev+=dt;if(S.rev>1.4||(S.rev>.7&&(g.press('a')||g.taps.length))){if(g.lives<=0){g.over();return}next(g)}}},
 draw:function(g,ctx){var W=g.W,i,G3=g.gl;if(!G3){g.rect(0,0,W,g.H,'#0A1220');ctx.imageSmoothingEnabled=false;for(i=0;i<W;i+=12)g.rect(i,14,1,g.H,'rgba(46,230,255,.05)')}
  if(S.mode==='class'){g.text('CLASSIFY THE PATTERN',W/2,22,{align:'center',color:'#2EE6FF'});if(!G3){g.rect(W/2-58,36,116,144,'#ECE8DE');ctx.drawImage(S.img,W/2-56,38,112,140)}
   for(i=0;i<3;i++){var on=S.sel===i,rv=S.ph==='rev',good=rv&&TYPES[i]===S.ans,bad=rv&&S.pick===i&&!S.ok;if(!G3)g.rect(i*80+4,264,72,40,good?'#1E7A2A':bad?'#7A1E2B':on?'#22305A':'#141B33');g.text(TYPES[i],i*80+40,280,{align:'center',color:'#fff'})}
   g.text('LOOP: IN AND OUT ONE SIDE',W/2,192,{align:'center',color:'#8F89B8'});g.text('WHORL: CIRCLES A CORE',W/2,206,{align:'center',color:'#8F89B8'});g.text('ARCH: FLOWS STRAIGHT ACROSS',W/2,220,{align:'center',color:'#8F89B8'})}
  else{g.text('LATENT',8,22,{color:'#FFD23F'});var c=S.crop;if(!G3){g.rect(8,32,76,76,'#D6C496');ctx.drawImage(S.lat,Math.max(0,c.x-c.r),Math.max(0,c.y-c.r),c.r*2,c.r*2,10,34,72,72)}
   g.wrap('FIND THE EXEMPLAR THAT MATCHES THE LATENT. CHECK RIDGE ENDINGS AND SPLITS.',92,30,140,{color:'#CFCBEA'},12);
   var cs=cells();for(i=0;i<4;i++){var x=cs[i][0],y=cs[i][1],on2=S.sel===i,rv2=S.ph==='rev',gd=rv2&&i===S.ans,bd=rv2&&S.pick===i&&!S.ok;if(!G3){g.rect(x-3,y-3,102,100,gd?'#5BFF6A':bd?'#FF3B3B':on2?'#2EE6FF':'#26304F');g.rect(x-1,y-1,98,96,'#ECE8DE');ctx.drawImage(S.ex[i],x+11,y-1,76,95)}g.text(String(i+1),x+2,y+2,{color:'#0A1220',shadow:false})}}
  var f=S.ph==='ask'?1-S.t/S.lim:0;if(!G3)g.rect(0,g.H-4,W*f,4,f<.3?'#FF3B3B':'#2EE6FF');
  if(S.ph==='rev')g.text(S.res,W/2,S.mode==='class'?238:104+0,{align:'center',size:10,color:S.ok?'#5BFF6A':'#FF3B3B'});
  g.text('\u2665'.repeat(Math.max(0,g.lives)),4,g.H-16,{color:'#FF3EA5'});g.text('STREAK '+S.streak,W-4,g.H-16,{align:'right',color:'#FFD23F'})},
 attract:function(g,ctx,t){if(!S||!S.demo){S=S||{};S.demo=[render(params('LOOP',11)),render(params('WHORL',12)),render(params('ARCH',13))]}var k=Math.floor(t/1.6)%3;ctx.imageSmoothingEnabled=false;g.rect(78,104,84,104,'#ECE8DE');ctx.drawImage(S.demo[k],80,106,80,100);g.text(TYPES[k],120,218,{align:'center',size:10,color:'#2EE6FF'})}};
FSGArcade.run(game)})();
