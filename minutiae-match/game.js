(function(){'use strict';
/* Shared quiz core for the learning games (drawn in code, no images). */
function FSGQuiz(spec){var S;
 var BX=[[6,208],[122,208],[6,256],[122,256]];
 function newQ(g){S.n++;g.level=1+Math.floor(S.n/6);S.q=spec.next(S,g);S.t=0;S.ph=S.q.ph||'ask';S.sel=0;S.pick=-1}
 function answer(g,i){if(S.ph!=='ask'||i>=S.q.opts.length)return;S.pick=i;S.ph='rev';S.rev=0;S.ok=i===S.q.ans;
  if(S.ok){S.streak++;S.best=Math.max(S.best,S.streak);var pts=Math.round(((S.q.base||100)+Math.max(0,S.q.lim-S.t)*20)*(1+Math.min(4,Math.floor(S.streak/5))*.25));g.fxAt=[120,150];g.add(pts);S.res='CORRECT +'+pts;g.sfx('score')}
  else{S.streak=0;g.lives--;S.res='ANSWER: '+S.q.opts[S.q.ans];g.sfx('bad')}}
 function btn(g,ctx,x,y,w,h,label,state){var c=state==='good'?'#1E7A2A':state==='bad'?'#7A1E2B':state==='on'?'#22305A':'#141B33';
  if(g.gl){}else if(g.enh){var gr=ctx.createLinearGradient(0,y,0,y+h);gr.addColorStop(0,state==='on'?'#33478A':c);gr.addColorStop(1,'#0B1022');ctx.fillStyle=gr;ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,w,h,6);else ctx.rect(x,y,w,h);ctx.fill();ctx.strokeStyle=state==='on'?'#2EE6FF':'rgba(255,255,255,.18)';ctx.lineWidth=1;ctx.stroke()}
  else{g.rect(x,y,w,h,state==='on'?'#2EE6FF':'#26304F');g.rect(x+2,y+2,w-4,h-4,c)}
  var ln=String(label).length>13?2:1;g.wrap(label,x+w/2,y+h/2-(ln===2?9:4),w-8,{align:'center',color:'#fff'},10)}
 var game={id:spec.id,title:spec.title,sub:spec.sub,
  start:function(g){S={n:0,streak:0,best:0,ph:'ask'};g.S=S;S.newQ=function(){newQ(g)};if(spec.init)spec.init(S,g);newQ(g)},
  update:function(g,dt){if(spec.update&&spec.update(S,g,dt))return;
   if(S.ph==='ask'){S.t+=dt;var n=S.q.opts.length;
    if(g.press('left'))S.sel=(S.sel+n-1)%n;if(g.press('right'))S.sel=(S.sel+1)%n;if(g.press('up')||g.press('down'))S.sel=(S.sel+2)%n;if(g.press('a'))answer(g,S.sel);
    for(var q=1;q<=n;q++)if(g.press('d'+q))answer(g,q-1);
    for(var i=0;i<g.taps.length;i++){var t=g.taps[i];for(var j=0;j<n;j++){var b=BX[j];if(t.x>=b[0]&&t.x<b[0]+112&&t.y>=b[1]&&t.y<b[1]+44)answer(g,j)}}
    if(S.ph==='ask'&&S.t>=S.q.lim){S.streak=0;g.lives--;S.ok=false;S.pick=-1;S.res='TIME. ANSWER: '+S.q.opts[S.q.ans];S.ph='rev';S.rev=0;g.sfx('bad')}}
   else if(S.ph==='rev'){S.rev+=dt;if(S.rev>2.2||(S.rev>.6&&(g.press('a')||g.taps.length))){if(g.lives<=0){g.over();return}if(spec.after&&spec.after(S,g))return;newQ(g)}}},
  draw:function(g,ctx){var W=g.W,H=g.H;if(g.gl){}else if(g.enh){var bg=ctx.createLinearGradient(0,0,0,H);bg.addColorStop(0,spec.bg2||'#14203F');bg.addColorStop(1,'#05070F');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H)}else{g.rect(0,0,W,H,spec.bg||'#0A1220');for(var i=0;i<W;i+=12)g.rect(i,14,1,H,'rgba(46,230,255,.05)')}
   g.text('\u2665'.repeat(Math.max(0,g.lives)),4,17,{color:'#FF3EA5'});g.text('STREAK '+S.streak,W-4,17,{align:'right',color:'#7CF2FF'});
   if(spec.draw)spec.draw(S,g,ctx);
   if(S.ph==='ask'||S.ph==='rev'){var q=S.q;if(q.prompt)g.wrap(q.prompt,W/2,30,W-12,{align:'center',color:'#2EE6FF'},11);
    if(q.drawQ)q.drawQ(g,ctx,S);
    for(var j=0;j<q.opts.length;j++){var st=S.ph==='rev'?(j===q.ans?'good':(j===S.pick?'bad':'')):(j===S.sel?'on':'');btn(g,ctx,BX[j][0],BX[j][1],112,44,q.opts[j],st)}
    var f=S.ph==='ask'?Math.max(0,1-S.t/q.lim):0;if(!g.gl)g.rect(0,H-6,W*f,4,f<.3?'#FF3B3B':'#2EE6FF');
    if(S.ph==='rev'){g.rect(0,186,W,20,'rgba(0,0,0,.8)');g.wrap(S.res,W/2,188,W-8,{align:'center',color:S.ok?'#5BFF6A':'#FF8A8A'},9)}}},
  attract:function(g,ctx,t){if(spec.attract)spec.attract(g,ctx,t)}};
 return game}
/* MINUTIAE MATCH: name the ridge detail, name the pattern, then compare a latent to suspect cards point by point.
   Ridge details and pattern types follow standard friction ridge references (FBI Science of Fingerprints; NIST/SWGFAST glossary). */
var MT=['RIDGE ENDING','BIFURCATION','DOT','ENCLOSURE','SHORT RIDGE'],PT=['LOOP','WHORL','ARCH'];
function ridgeBg(g,ctx,x,y,w,h,type){ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();g.rect(x,y,w,h,'#ECE8DE');ctx.strokeStyle='#2A2440';ctx.lineWidth=1.4;var cx=x+w/2,cy=y+h*.5;
 for(var k=1;k<9;k++){ctx.beginPath();if(type==='WHORL'){ctx.ellipse(cx,cy,k*4.2,k*5,0,0,Math.PI*2)}else if(type==='ARCH'){ctx.moveTo(x,cy+k*6-16);ctx.quadraticCurveTo(cx,cy+k*6-34,x+w,cy+k*6-16)}else{var r=k*4;ctx.moveTo(cx+r,y+h);ctx.lineTo(cx+r,cy);ctx.arc(cx,cy,r,0,Math.PI,true);ctx.lineTo(cx-r,y+h)}ctx.stroke()}ctx.restore()}
function minu(g,ctx,t,x,y,s,col){ctx.save();ctx.strokeStyle=col||'#2A2440';ctx.fillStyle=col||'#2A2440';ctx.lineWidth=2*s/3;ctx.beginPath();
 if(t==='RIDGE ENDING'){ctx.moveTo(x-12*s,y-5*s);ctx.lineTo(x+12*s,y-5*s);ctx.moveTo(x-12*s,y);ctx.lineTo(x+2*s,y);ctx.moveTo(x-12*s,y+5*s);ctx.lineTo(x+12*s,y+5*s)}
 else if(t==='BIFURCATION'){ctx.moveTo(x-12*s,y);ctx.lineTo(x,y);ctx.quadraticCurveTo(x+5*s,y,x+12*s,y-5*s);ctx.moveTo(x,y);ctx.quadraticCurveTo(x+5*s,y,x+12*s,y+5*s);ctx.moveTo(x-12*s,y-8*s);ctx.lineTo(x+12*s,y-10*s);ctx.moveTo(x-12*s,y+8*s);ctx.lineTo(x+12*s,y+10*s)}
 else if(t==='DOT'){ctx.moveTo(x-12*s,y-5*s);ctx.lineTo(x+12*s,y-5*s);ctx.moveTo(x-12*s,y+5*s);ctx.lineTo(x+12*s,y+5*s);ctx.stroke();ctx.beginPath();ctx.arc(x,y,1.6*s,0,7);ctx.fill();ctx.beginPath()}
 else if(t==='ENCLOSURE'){ctx.moveTo(x-12*s,y);ctx.lineTo(x-5*s,y);ctx.moveTo(x+5*s,y);ctx.lineTo(x+12*s,y);ctx.stroke();ctx.beginPath();ctx.ellipse(x,y,5*s,2.6*s,0,0,7)}
 else{ctx.moveTo(x-12*s,y-5*s);ctx.lineTo(x+12*s,y-5*s);ctx.moveTo(x-3*s,y);ctx.lineTo(x+3*s,y);ctx.moveTo(x-12*s,y+5*s);ctx.lineTo(x+12*s,y+5*s)}
 ctx.stroke();ctx.restore()}
function sh(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
function card(type,pts){return{type:type,pts:pts}}
function drawCard(g,ctx,c,x,y,w,h,mark){ridgeBg(g,ctx,x,y,w,h,c.type);c.pts.forEach(function(p){ctx.strokeStyle='#E0303A';ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(x+p[0]*w,y+p[1]*h,3,0,7);ctx.stroke();if(p[2]){ctx.fillStyle='#E0303A';ctx.fillRect(x+p[0]*w-1,y+p[1]*h-1,2,2)}})}
var game=FSGQuiz({id:'minutiae-match',title:'MINUTIAE\nMATCH',sub:'PATTERN. POINTS. MATCH.',
 next:function(S,g){var k=S.n%3;
  if(k===1){var t=g.pick(MT),o=sh(MT.slice()).filter(function(x){return x!==t}).slice(0,3).concat([t]);sh(o);return{prompt:'NAME THE RIDGE DETAIL (MINUTIA)',opts:o,ans:o.indexOf(t),lim:g.hard?5:8,drawQ:function(g,ctx){g.rect(70,62,100,100,'#ECE8DE');minu(g,ctx,t,120,112,2.6)}}}
  if(k===2){var p=g.pick(PT),o2=PT.slice().concat(['TENTED']);var ans=o2.indexOf(p);return{prompt:'WHICH PATTERN TYPE IS THIS?',opts:o2,ans:ans,lim:g.hard?5:8,drawQ:function(g,ctx){ridgeBg(g,ctx,80,56,80,112,p)}}}
  var ty=g.pick(PT),base=[];for(var i=0;i<6;i++)base.push([.15+Math.random()*.7,.12+Math.random()*.76,Math.random()<.5]);
  var lv=Math.min(4,g.level),cards=[],ans2=Math.floor(Math.random()*4);
  for(var j=0;j<4;j++){if(j===ans2){cards.push(card(ty,base));continue}var c=base.map(function(q){return q.slice()}),ch=Math.max(1,4-lv);for(var m=0;m<ch;m++){var r=Math.floor(Math.random()*6);c[r]=[.15+Math.random()*.7,.12+Math.random()*.76,Math.random()<.5]}if(j===(ans2+2)%4&&lv<3)cards.push(card(g.pick(PT.filter(function(x){return x!==ty})),base));else cards.push(card(ty,c))}
  return{prompt:'',opts:['CARD 1','CARD 2','CARD 3','CARD 4'],ans:ans2,lim:g.hard?10:16,base:250,drawQ:function(g,ctx){g.text('LATENT',38,28,{align:'center',color:'#2EE6FF'});drawCard(g,ctx,card(ty,base),8,38,60,74);
   g.wrap('MATCH THE PATTERN AND EVERY CIRCLED POINT. DOT = RIDGE SPLIT.',150,30,166,{align:'center',color:'#CFCBEA'},10);
   for(var j=0;j<4;j++){var x=76+j*41;g.text(String(j+1),x+19,72,{align:'center',color:'#7CF2FF'});drawCard(g,ctx,cards[j],x,84,38,98)}}}},
 attract:function(g,ctx,t){var k=Math.floor(t/1.4)%MT.length;g.rect(70,100,100,90,'#ECE8DE');minu(g,ctx,MT[k],120,145,2.6);g.text(MT[k],120,200,{align:'center',color:'#2EE6FF'})}});
FSGArcade.run(game)})();
