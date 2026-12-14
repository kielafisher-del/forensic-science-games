/* 8-bit presentation layer for the canvas games.
   - fit(): crisp canvas. The backing store is rendered at a whole-number multiple of the logical size, scaled to the device pixel ratio.
   - pixel font: canvas text that asks for Courier New is drawn in Press Start 2P (SIL OFL, self-hosted) on canvases that were fit().
   - screens kit: HUD, pixel hearts, panels, title, pause and game-over screens in one consistent style.
   - pause: P key, Escape, tap the Pause button, and automatic pause when the tab or window loses focus.
   Original code. No audio is added here. */
(function(){
"use strict";
var P=window.FSGPolish={paused:false,v:1};
P.PAL={sky:"#7EC8E3",skyD:"#3A93C4",skyL:"#CFEAF6",brown:"#6B4226",brownD:"#2E1B0F",brownL:"#A0693F",red:"#BB0000",redL:"#E23B3B",white:"#FFFFFF",ink:"#10131A",inkL:"#1D2430",orange:"#F27A1A",grey:"#A7A9AC",good:"#35B26B"};
P.FONT='"Press Start 2P","Courier New",monospace';
/* ---- font hook ---- */
try{var d=Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype,"font");
 Object.defineProperty(CanvasRenderingContext2D.prototype,"font",{configurable:true,enumerable:true,get:d.get,set:function(v){
  if(typeof v==="string"&&v.indexOf("Courier New")>-1&&this.canvas&&this.canvas.getAttribute&&this.canvas.getAttribute("data-pxfont")){
   var m=/(\d+(?:\.\d+)?)px/.exec(v);if(m){v=(Math.max(5,Math.round(parseFloat(m[1])*0.7*2)/2))+"px "+P.FONT;}}
  d.set.call(this,v);}});}catch(e){}
try{if(document.fonts&&document.fonts.load){document.fonts.load('8px "Press Start 2P"');}}catch(e){}
/* ---- crisp canvas ---- */
var fits=[];
function dprNow(){return Math.min(3,Math.max(1,window.devicePixelRatio||1));}
function layout(f){var cv=f.cv,W=f.W,H=f.H,par=cv.parentElement,pw=(par&&par.clientWidth)||cv.clientWidth||W;
 pw=Math.max(160,pw-(par&&par.classList&&par.classList.contains("ar-stage")?0:0));
 var vh=window.innerHeight||800,fine=window.matchMedia&&window.matchMedia("(pointer:fine)").matches,cssW=pw;
 if(f.o.maxW)cssW=Math.min(cssW,f.o.maxW);
 if(fine&&vh>600&&!f.o.noHeightCap){cssW=Math.min(cssW,Math.max(300,(vh-150)*W/H));}
 if(f.o.maxH){var mh=typeof f.o.maxH==="function"?f.o.maxH():+f.o.maxH;if(mh>140)cssW=Math.min(cssW,mh*W/H);}
 cssW=Math.floor(cssW);var cssH=Math.round(cssW*H/W),dpr=dprNow(),r=cssW*dpr/W,S=r-Math.floor(r)<0.08?Math.floor(r):Math.ceil(r);S=Math.max(1,Math.min(8,S));
 if(f.S!==S||cv.width!==W*S||cv.height!==H*S){cv.width=W*S;cv.height=H*S;f.S=S;}
 cv.style.width=cssW+"px";cv.style.height=cssH+"px";cv.style.maxHeight="none";cv.style.margin="0 auto";cv.style.display="block";
 var c=f.c;c.setTransform(S,0,0,S,0,0);c.imageSmoothingEnabled=false;c.textBaseline="alphabetic";}
P.fit=function(cv,W,H,o){var f=null;for(var i=0;i<fits.length;i++)if(fits[i].cv===cv)f=fits[i];
 if(!f){f={cv:cv,c:cv.getContext("2d"),o:o||{}};fits.push(f);cv.setAttribute("data-pxfont","1");cv.setAttribute("data-polish","1");}
 f.W=W;f.H=H;if(o)f.o=o;layout(f);return f.c;};
var rt=0;function relayout(){clearTimeout(rt);rt=setTimeout(function(){fits.forEach(layout);},60);}
window.addEventListener("resize",relayout);window.addEventListener("orientationchange",relayout);
if(window.ResizeObserver){try{new ResizeObserver(function(){relayout();}).observe(document.documentElement);}catch(e){}}
/* ---- text and shapes ---- */
P.t=function(c,s,x,y,col,px,al,shadow){c.font=px+"px "+P.FONT;c.textAlign=al||"left";c.textBaseline="alphabetic";
 if(shadow!==false){c.fillStyle=shadow||P.PAL.ink;c.fillText(s,x+Math.max(1,Math.round(px/8)),y+Math.max(1,Math.round(px/8)));}
 c.fillStyle=col||"#fff";c.fillText(s,x,y);};
P.tw=function(c,s,px){c.font=px+"px "+P.FONT;return c.measureText(s).width;};
/* wrap text into lines that fit maxW; returns lines */
P.lines=function(c,s,px,maxW){c.font=px+"px "+P.FONT;var w=String(s).split(" "),out=[],line="";
 for(var i=0;i<w.length;i++){var tt=line?line+" "+w[i]:w[i];if(c.measureText(tt).width>maxW&&line){out.push(line);line=w[i];}else line=tt;}
 if(line)out.push(line);return out;};
P.wrap=function(c,s,x,y,maxW,lh,col,px,al,maxLines){var L=P.lines(c,s,px,maxW);if(maxLines&&L.length>maxLines){L=L.slice(0,maxLines);L[maxLines-1]=L[maxLines-1].replace(/.{0,2}$/,"..");}
 L.forEach(function(l,i){P.t(c,l,x,y+i*lh,col,px,al);});return L.length;};
P.rect=function(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
/* bevel panel with notched corners */
P.panel=function(c,x,y,w,h,fill,edge,notch){x=Math.round(x);y=Math.round(y);w=Math.round(w);h=Math.round(h);var n=notch==null?2:notch;
 c.fillStyle=edge||P.PAL.white;c.fillRect(x+n,y,w-2*n,h);c.fillRect(x,y+n,w,h-2*n);
 c.fillStyle=fill||P.PAL.ink;c.fillRect(x+n+1,y+1,w-2*n-2,h-2);c.fillRect(x+1,y+n+1,w-2,h-2*n-2);};
var HEART=["0110110","1111111","1111111","0111110","0011100","0001000"];
P.heart=function(c,x,y,col,u){u=u||2;c.fillStyle=col||P.PAL.red;for(var r=0;r<6;r++)for(var q=0;q<7;q++)if(HEART[r][q]==="1")c.fillRect(x+q*u,y+r*u,u,u);};
P.hearts=function(c,n,max,x,y,u,col,dim){u=u||2;for(var i=0;i<max;i++)P.heart(c,x+i*(7*u+2),y,i<n?(col||P.PAL.red):(dim||"#4a3a3a"),u);};
/* HUD strip: score at left, lives centered, best at right */
P.hud=function(c,W,o){var h=o.h||22,pal=P.PAL;c.fillStyle=o.bg||pal.ink;c.fillRect(0,0,W,h);c.fillStyle=o.line||pal.orange;c.fillRect(0,h-2,W,2);
 P.t(c,"SCORE",6,9,o.lab||pal.skyL,6,"left",false);P.t(c,String(o.score),6,19,o.fg||"#fff",8,"left",false);
 if(o.lives!=null)P.hearts(c,o.lives,o.maxLives||o.lives,Math.round(W/2-((o.maxLives||o.lives)*16-2)/2),5,2,o.heart||pal.redL,o.heartDim);
 P.t(c,"BEST",W-6,9,o.lab||pal.skyL,6,"right",false);P.t(c,String(o.best),W-6,19,o.fg||"#fff",8,"right",false);};
/* screens */
function dim(c,W,H,a){c.fillStyle="rgba(10,14,22,"+(a==null?.74:a)+")";c.fillRect(0,0,W,H);}
P.title=function(c,W,H,t,o){var pal=P.PAL;if(o.dim!==false)dim(c,W,H,o.dim);var pw=W-40,lines=o.lines||[],ph=70+lines.length*12+(o.prompt?22:0),y=Math.round((H-ph)/2)+(o.dy||0);
 P.panel(c,20,y,pw,ph,o.fill||pal.ink,o.edge||pal.white);
 P.t(c,o.title,W/2,y+30,o.col||pal.skyL,o.size||14,"center",o.shadow||pal.red);
 c.fillStyle=o.accent||pal.orange;c.fillRect(W/2-40,y+38,80,2);
 lines.forEach(function(l,i){P.t(c,l,W/2,y+56+i*12,pal.white,6,"center",false);});
 if(o.prompt&&Math.floor(t*2.2)%2===0)P.t(c,o.prompt,W/2,y+ph-14,o.pcol||pal.orange,7,"center",false);};
P.over=function(c,W,H,t,o){var pal=P.PAL;dim(c,W,H,.72);var lines=o.lines||[],ph=62+lines.length*14+22,y=Math.round((H-ph)/2)+(o.dy||0);
 P.panel(c,16,y,W-32,ph,pal.ink,pal.white);P.t(c,o.title||"GAME OVER",W/2,y+26,o.col||pal.redL,14,"center",pal.brownD);
 c.fillStyle=o.accent||pal.orange;c.fillRect(W/2-40,y+34,80,2);
 var yy=y+54;lines.forEach(function(l){P.t(c,l.t,W/2,yy,l.col||pal.white,l.px||8,"center",false);yy+=l.dy||14;});
 if(o.nb)P.t(c,"NEW BEST!",W/2,yy,pal.orange,8,"center",false),yy+=14;
 if(Math.floor(t*2.2)%2===0)P.t(c,o.prompt||"TAP TO PLAY AGAIN",W/2,y+ph-12,pal.skyL,7,"center",false);};
P.pauseScreen=function(c,W,H,t){var pal=P.PAL;dim(c,W,H,.7);P.panel(c,Math.round(W/2-70),Math.round(H/2-34),140,68,pal.ink,pal.white);
 P.t(c,"PAUSED",W/2,H/2-6,pal.skyL,14,"center",pal.red);if(Math.floor(t*2.2)%2===0)P.t(c,"TAP OR PRESS P",W/2,H/2+18,pal.orange,7,"center",false);};
/* ---- pause control ---- */
var ctl=null,btn=null;
P.setPaused=function(v){if(!ctl)return;v=!!v;if(v&&!ctl.playing())return;if(P.paused===v)return;P.paused=v;if(v)try{window.RetroEngine&&RetroEngine.clearInput&&RetroEngine.clearInput();}catch(e){}
 if(btn){btn.textContent=v?"Resume":"Pause";btn.setAttribute("aria-pressed",v?"true":"false");}if(ctl.onChange)ctl.onChange(v);};
P.toggle=function(){P.setPaused(!P.paused);};
/* cfg: playing() -> bool; onChange(paused); host: element to hold the Pause button (appended before the Sound button) */
P.pauseCtl=function(cfg){ctl=cfg;var host=cfg.host||document.querySelector(".ar-top")||document.querySelector(".mz-top")||document.querySelector(".rb-bar");
 if(host&&!document.getElementById("fsg-pause")){btn=document.createElement("button");btn.type="button";btn.id="fsg-pause";btn.className="rb-btn fsg-pausebtn";btn.textContent="Pause";btn.setAttribute("aria-pressed","false");
  btn.addEventListener("click",function(){btn.blur();if(window.RetroEngine)RetroEngine.gesture=true;if(ctl.playing()||P.paused)P.toggle();});
  var mute=host.querySelector("#ar-mute,#rb-mute,#rr-mute,#mz-mute");if(mute)host.insertBefore(btn,mute);else host.appendChild(btn);}
 document.addEventListener("keydown",function(e){var t=e.target&&e.target.tagName;if(t==="INPUT"||t==="SELECT"||t==="TEXTAREA")return;
  if(e.key==="p"||e.key==="P"||e.key==="Escape"){if(ctl.playing()||P.paused){e.preventDefault();P.toggle();}}
  else if(P.paused&&(e.key===" "||e.key==="Enter")){e.preventDefault();P.setPaused(false);}},true);
 var cvs=ctl.canvas;if(cvs)cvs.addEventListener("pointerdown",function(e){if(P.paused){e.stopImmediatePropagation();e.preventDefault();P.setPaused(false);}},true);
 document.addEventListener("visibilitychange",function(){if(document.hidden)P.setPaused(true);});window.addEventListener("blur",function(){setTimeout(function(){if(!document.hasFocus||!document.hasFocus())P.setPaused(true);},0);});
 return P;};
P.dt=function(dt){return P.paused?0:dt;};
})();
