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
/* CRIME SCENE SWEEP: find and bag the evidence before time runs out, then pick the right collection method.
   Methods follow standard crime scene guides (NIJ Crime Scene Investigation guide; NIST/OSAC biological evidence handling). */
var EV=[
 {n:'BLOODY SHIRT',m:'AIR DRY, PAPER BAG',w:['SEAL WET IN PLASTIC','WASH, THEN BAG','FOLD INTO A JAR'],c:'#B0303A',k:'shirt'},
 {n:'DRIED BLOOD DROP',m:'DAMP SWAB, AIR DRY',w:['SCRAPE INTO PLASTIC','WIPE WITH BLEACH','PHOTO ONLY, LEAVE'],c:'#7A1020',k:'drop'},
 {n:'SHELL CASING',m:'GLOVES, SMALL BOX',w:['PEN IN THE BARREL END','BARE HANDS, POCKET','DROP IN A WET BAG'],c:'#C98A2B',k:'casing'},
 {n:'PRINT ON GLASS',m:'POWDER, LIFT TAPE',w:['WIPE IT DRY FIRST','WRAP IN A WET TOWEL','HOLD IT BY THE RIM'],c:'#9FD8F0',k:'glass'},
 {n:'SHOE PRINT IN MUD',m:'PHOTO, THEN CAST',w:['SCOOP INTO A BAG','SWEEP IT FLAT','TRACE IT BY HAND'],c:'#6B4A2B',k:'shoe'},
 {n:'LOOSE HAIR',m:'FORCEPS, PAPER FOLD',w:['BLOW IT INTO A JAR','TAPE TO THE FLOOR','BARE FINGERS, POCKET'],c:'#3A2A1A',k:'hair'},
 {n:'CIGARETTE BUTT',m:'FORCEPS, PAPER ENVELOPE',w:['AIRTIGHT PLASTIC BAG','BARE HANDS, ASHTRAY','SOAK IN WATER'],c:'#E8E0D0',k:'butt'},
 {n:'ARSON DEBRIS',m:'SEALED METAL CAN',w:['PAPER BAG, OPEN TOP','PLASTIC BAG, NO SEAL','LEAVE TO AIR OUT'],c:'#40302A',k:'debris'},
 {n:'FIBERS ON COUCH',m:'TAPE LIFT OR FORCEPS',w:['VACUUM THE ROOM','SHAKE THE COUCH','BRUSH TO THE FLOOR'],c:'#3A6BD8',k:'fiber'}];
var game=FSGQuiz({id:'crime-scene-sweep',title:'CRIME SCENE\nSWEEP',sub:'FIND IT. BAG IT. LOG IT.',bg:'#0E0C16',bg2:'#1A1530',
 init:function(S,g){S.room=0},
 next:function(S,g){if(S.queue&&S.queue.length){var e=S.queue.shift(),o=[e.m].concat(e.w);for(var i=o.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=o[i];o[i]=o[j];o[j]=t}
   return{prompt:'BAG '+(S.qn-S.queue.length)+' OF '+S.qn+': '+e.n,opts:o,ans:o.indexOf(e.m),lim:g.hard?7:11,base:150,ev:e,drawQ:function(g,ctx,S){if(!g.gl)icon(g,ctx,e,W2/2,120,3)}}}
  /* search phase */
  S.room++;var n=Math.min(6,3+Math.floor(S.room/2)),pool=EV.slice().sort(function(){return Math.random()-.5}).slice(0,n);S.items=pool.map(function(e,i){return{e:e,x:20+Math.random()*200,y:44+Math.random()*150,got:0}});
  for(var a=0;a<S.items.length;a++)for(var b=0;b<a;b++){var A=S.items[a],B=S.items[b];if(Math.abs(A.x-B.x)<26&&Math.abs(A.y-B.y)<26){A.x=20+Math.random()*200;A.y=44+Math.random()*150;b=-1}}
  S.found=0;S.cur=0;return{ph:'search',opts:[],ans:0,lim:(g.hard?10:16)+n*2-Math.min(6,S.room)}},
 update:function(S,g,dt){if(S.ph!=='search')return false;S.t+=dt;var it=S.items;
  if(g.press('left'))S.cur=(S.cur+it.length-1)%it.length;if(g.press('right'))S.cur=(S.cur+1)%it.length;
  function bag(x){if(!x.got){x.got=1;S.found++;g.fxAt=[x.x,x.y];g.add(50);g.sfx('coin')}}
  if(g.press('a'))bag(it[S.cur]);
  for(var i=0;i<g.taps.length;i++){var t=g.taps[i];it.forEach(function(x){if(Math.abs(t.x-x.x)<16&&Math.abs(t.y-x.y)<16)bag(x)})}
  if(S.found===it.length||S.t>=S.q.lim){var got=it.filter(function(x){return x.got});if(S.found<it.length){g.lives--;g.sfx('bad');if(g.lives<=0){g.over();return true}}
   if(S.found===it.length)g.add(Math.round((S.q.lim-S.t)*30));S.queue=got.map(function(x){return x.e});S.qn=S.queue.length;if(!S.qn){S.queue=null}
   S.newQ()}return true},
 draw:function(S,g,ctx){if(S.ph!=='search')return;var W=g.W;
  /* room: floor, rug, couch, table */
  if(!g.gl){g.rect(8,40,W-16,164,g.enh?'#2B2433':'#2A2232');for(var y=40;y<204;y+=16)g.rect(8,y,W-16,1,'rgba(255,255,255,.05)');
  g.rect(30,140,90,50,'#3B2B4F');g.rect(150,56,70,30,'#4A3A2A');g.rect(156,86,6,16,'#4A3A2A');g.rect(208,86,6,16,'#4A3A2A');g.rect(20,52,60,24,'#3A4A6A');g.rect(20,48,60,6,'#2E3A55')}
  if(!g.gl)S.items.forEach(function(x,i){if(x.got){g.rect(x.x-6,x.y-12,12,10,'#F27A1A');g.text(String(i+1),x.x,x.y-11,{align:'center',color:'#120F24',shadow:false})}else icon(g,ctx,x.e,x.x,x.y,1);if(i===S.cur&&!x.got){ctx.strokeStyle='rgba(46,230,255,.5)';ctx.strokeRect(x.x-12,x.y-12,24,24)}});
  g.text('FIND '+S.items.length+' ITEMS. TAP TO BAG.',W/2,28,{align:'center',color:'#2EE6FF'});g.text('BAGGED '+S.found+'/'+S.items.length,W/2,212,{align:'center',color:'#5BFF6A'});
  g.wrap('SEARCH THE ROOM GRID BY GRID. EVERY ITEM GETS A NUMBERED MARKER.',W/2,236,W-20,{align:'center',color:'#8F89B8'},11);
  var f=Math.max(0,1-S.t/S.q.lim);if(!g.gl)g.rect(0,g.H-6,W*f,4,f<.3?'#FF3B3B':'#2EE6FF')},
 attract:function(g,ctx,t){var k=Math.floor(t/1.2)%EV.length;icon(g,ctx,EV[k],120,150,3);g.text(EV[k].n,120,190,{align:'center',color:'#2EE6FF'})}});
var W2=240;
function icon(g,ctx,e,x,y,s){var r=function(a,b,w,h,c){g.rect(x+a*s,y+b*s,w*s,h*s,c)};var c=e.c;
 switch(e.k){case'shirt':r(-6,-5,12,10,'#D8D0C8');r(-9,-5,3,4,'#D8D0C8');r(6,-5,3,4,'#D8D0C8');r(-3,-2,5,4,c);break;
 case'drop':r(-2,-3,4,6,c);r(-3,-1,6,3,c);break;case'casing':r(-1,-5,3,9,c);r(-1,-6,3,1,'#8A5A1A');break;
 case'glass':r(-3,-6,7,12,'rgba(159,216,240,.7)');r(-1,-2,3,3,'#E8F6FF');break;case'shoe':r(-3,-7,6,14,c);r(-2,-6,1,1,'#2A1A0A');r(0,-3,1,1,'#2A1A0A');r(-2,2,1,1,'#2A1A0A');break;
 case'hair':for(var i=-5;i<5;i++)r(i,Math.round(Math.sin(i*.9)*2),1,1,'#C8B090');break;case'butt':r(-5,-1,8,2,c);r(3,-1,3,2,'#D88A3A');break;
 case'debris':r(-5,-3,10,6,c);r(-3,-4,3,2,'#201410');r(1,1,3,2,'#6A4A3A');break;case'fiber':r(-5,0,4,1,c);r(-1,-1,4,1,c);r(2,1,4,1,'#E04040');break}}
FSGArcade.run(game)})();
