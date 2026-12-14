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
/* SPATTER ANGLE: impact angle = arcsin(width / length) of an elliptical bloodstain; height of the area of origin = distance to the
   area of convergence x tan(impact angle). Standard bloodstain pattern analysis (SWGSTAIN/OSAC terms; Bevel and Gardner). */
function dg(r){return r*180/Math.PI}function rd(d){return d*Math.PI/180}
function opts(v,step,unit){var s=[v];while(s.length<4){var c=v+(Math.floor(Math.random()*7)-3)*step;if(c>0&&(unit!=='\u00B0'||c<=90)&&s.indexOf(c)<0)s.push(c)}s.sort(function(a,b){return a-b});return{o:s.map(function(x){return x+unit}),a:s.indexOf(v)}}
var game=FSGQuiz({id:'spatter-angle',title:'SPATTER\nANGLE',sub:'WIDTH. LENGTH. ANGLE.',bg:'#120A10',bg2:'#2A1020',
 next:function(S,g){if(S.n%3===0){var ang=[15,20,25,30,35,40,45,50,55,60][Math.floor(Math.random()*10)],d=[40,50,60,80,100,120][Math.floor(Math.random()*6)],h=Math.round(d*Math.tan(rd(ang))/5)*5;var O=opts(h,10,' CM');
   return{prompt:'AREA OF ORIGIN: HOW HIGH WAS THE SOURCE?',opts:O.o,ans:O.a,lim:g.hard?10:16,base:250,drawQ:function(g,ctx){var x0=24,y0=172,px=150/d*d,top=Math.min(110,px*Math.tan(rd(ang)));g.rect(x0,y0,180,2,'#8F89B8');
    ctx.strokeStyle='#FF3B3B';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x0+150,y0-top);ctx.stroke();ctx.setLineDash([3,3]);ctx.strokeStyle='#7CF2FF';ctx.beginPath();ctx.moveTo(x0+150,y0);ctx.lineTo(x0+150,y0-top);ctx.stroke();ctx.setLineDash([]);
    g.text('ANGLE '+ang+'\u00B0',x0+30,y0-14,{color:'#FF8A8A'});g.text('DIST '+d+' CM',x0+40,y0+6,{color:'#CFCBEA'});g.text('H = ?',x0+156,y0-top/2,{color:'#7CF2FF'});g.text('H = DIST x TAN(ANGLE)',W0/2,62,{align:'center',color:'#8F89B8'})}}}
  var a=[10,15,20,25,30,35,40,45,50,55,60,65,70,75,80,90][Math.floor(Math.random()*16)],L=[8,10,12,15,20][Math.floor(Math.random()*5)],Wd=Math.round(L*Math.sin(rd(a))*10)/10,ang2=Math.round(dg(Math.asin(Math.min(1,Wd/L))));ang2=Math.round(ang2/5)*5;
  var O2=opts(ang2,g.hard?5:10,'\u00B0');return{prompt:'IMPACT ANGLE OF THIS DROP?',opts:O2.o,ans:O2.a,lim:g.hard?8:14,drawQ:function(g,ctx){var sc=5,cx=120,cy=122;
   ctx.fillStyle='#8A0F1E';ctx.beginPath();ctx.ellipse(cx,cy,Wd*sc/2,L*sc/2,0,0,7);ctx.fill();if(a<80){ctx.beginPath();ctx.ellipse(cx,cy-L*sc/2-3,1.6,4,0,0,7);ctx.fill()}
   if(g.enh){ctx.fillStyle='rgba(255,255,255,.25)';ctx.beginPath();ctx.ellipse(cx-Wd*sc/6,cy-L*sc/6,Wd*sc/8,L*sc/8,0,0,7);ctx.fill()}
   g.text('W '+Wd.toFixed(1)+' MM',20,96,{color:'#7CF2FF'});g.text('L '+L+' MM',20,112,{color:'#7CF2FF'});g.text('ANGLE = ARCSIN(W/L)',20,150,{color:'#8F89B8'});g.text('NEAREST 5\u00B0',20,164,{color:'#8F89B8'})}}},
 attract:function(g,ctx,t){var a=20+40*(.5+.5*Math.sin(t));ctx.fillStyle='#8A0F1E';ctx.beginPath();ctx.ellipse(120,150,30*Math.sin(rd(a))/2*2,30,0,0,7);ctx.fill();g.text(Math.round(a)+'\u00B0',120,196,{align:'center',color:'#2EE6FF'})}});
var W0=240;
FSGArcade.run(game)})();
