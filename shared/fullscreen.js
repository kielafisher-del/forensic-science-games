/* Full screen button for every student game (shared). Fullscreen API with webkit fallback; where the API is missing (iPhone Safari)
   the game fills the viewport with CSS instead. Esc or the button exits. Drawing and layout only: gameplay, scoring and timing are untouched. */
(function () {
  'use strict';
  var d = document, w = window;
  if (w.FSGFullscreen) return;
  var me = d.currentScript, cssHref = me && me.src ? me.src.replace(/fullscreen\.js(\?.*)?$/, 'fullscreen.css') : '../shared/fullscreen.css';
  if (!d.querySelector('link[href$="fullscreen.css"]')) { var l = d.createElement('link'); l.rel = 'stylesheet'; l.href = cssHref; d.head.appendChild(l); }
  var box = null, fallback = false, btns = [], exitBtn = null, saveScroll = 0;
  function apiOK(el) { return !!(el && (el.requestFullscreen || el.webkitRequestFullscreen) && (d.fullscreenEnabled || d.webkitFullscreenEnabled)); }
  function current() { return d.fullscreenElement || d.webkitFullscreenElement || null; }
  function isOn() { return !!(box && (current() === box || fallback)); }
  function refit() { try { w.dispatchEvent(new Event('resize')); } catch (e) {} setTimeout(function () { try { w.dispatchEvent(new Event('resize')); } catch (e) {} }, 120); }
  function ratio() { var c = box && box.querySelector('canvas:not(.arc-gl):not(.rr-gl):not(.fx3d-canvas)'); return c && c.width && c.height ? c.width / c.height : 0.75; }
  function sync() {
    var on = isOn();
    btns.forEach(function (b) { b.textContent = on ? 'Exit full screen' : 'Full screen'; b.setAttribute('aria-pressed', String(on)); });
    if (box) { box.classList.toggle('fsg-fs-on', on); box.classList.toggle('fsg-fs-fallback', on && fallback); if (on) box.style.setProperty('--fsg-ar', ratio()); else box.style.removeProperty('--fsg-ar'); }
    d.documentElement.classList.toggle('fsg-fs-lock', on && fallback);
    if (exitBtn) exitBtn.hidden = !on;
    refit();
  }
  function enter() {
    if (!box) return; saveScroll = w.pageYOffset;
    if (apiOK(box)) {
      try { var p = (box.requestFullscreen || box.webkitRequestFullscreen).call(box); fallback = false; if (p && p.catch) p.catch(function () { fallback = true; sync(); }); } catch (e) { fallback = true; }
    } else fallback = true;
    sync();
  }
  function leave() {
    if (current()) { try { (d.exitFullscreen || d.webkitExitFullscreen).call(d); } catch (e) {} }
    fallback = false; sync(); try { w.scrollTo(0, saveScroll); } catch (e) {}
  }
  function toggle() { if (isOn()) leave(); else enter(); }
  d.addEventListener('fullscreenchange', function () { if (!current()) fallback = false; sync(); });
  d.addEventListener('webkitfullscreenchange', function () { if (!current()) fallback = false; sync(); });
  d.addEventListener('keydown', function (e) { if (fallback && (e.key === 'Escape' || e.code === 'Escape')) leave(); }, true);
  function mkBtn(cls) { var b = d.createElement('button'); b.type = 'button'; b.className = 'fsg-fsbtn ' + (cls || ''); b.textContent = 'Full screen'; b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-label', 'Toggle full screen'); b.addEventListener('click', function (e) { e.preventDefault(); toggle(); }); btns.push(b); return b; }
  function init() {
    var b;
    if (d.querySelector('.arc-screen')) { box = d.querySelector('.arc-screen'); var bar = d.querySelector('.arc-bar'); b = mkBtn('arc-btn'); b.id = 'arc-fs'; if (bar) bar.insertBefore(b, bar.firstChild.nextSibling || null); else box.parentNode.appendChild(b); }
    else if (d.getElementById('rr-stage')) {
      var st = d.getElementById('rr-stage'), pad = d.getElementById('rr-pad'), spd = d.getElementById('rr-speed'); box = d.createElement('div'); box.className = 'fsg-fsbox fsg-fs-riff'; (spd || st).parentNode.insertBefore(box, spd || st); if (spd) box.appendChild(spd); box.appendChild(st); if (pad) box.appendChild(pad);
      var tools = d.querySelector('.rr-tools'); b = mkBtn(); if (tools) tools.insertBefore(b, tools.firstChild); else box.parentNode.appendChild(b);
    } else if (d.getElementById('stage') && d.querySelector('.stage#stage')) {
      box = d.getElementById('stage'); var tools = d.querySelector('.n64-tools'); b = mkBtn(); if (tools) tools.appendChild(b); else box.parentNode.insertBefore(b, box);
    } else if (d.getElementById('ga-root')) {
      box = d.getElementById('ga-root'); box.classList.add('fsg-fs-story'); var row = d.createElement('div'); row.className = 'fsg-fsrow'; b = mkBtn(); row.appendChild(b); box.parentNode.insertBefore(row, box);
    }
    if (!box) return;
    exitBtn = d.createElement('button'); exitBtn.type = 'button'; exitBtn.className = 'fsg-fsx'; exitBtn.textContent = 'Exit full screen'; exitBtn.hidden = true; exitBtn.setAttribute('aria-label', 'Exit full screen'); exitBtn.addEventListener('click', leave); box.appendChild(exitBtn);
    sync();
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init); else init();
  w.FSGFullscreen = { toggle: toggle, enter: enter, leave: leave, isOn: isOn, usesFallback: function () { return fallback; } };
})();
