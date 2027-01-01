(function(){
'use strict';
var doc=document, rootEl=doc.documentElement, reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
if(rootEl.classList.contains('no-js')) rootEl.classList.remove('no-js');
var NS=window.NS={reduce:reduce};
function whenIdle(fn){
if('requestIdleCallback' in window){requestIdleCallback(fn,{timeout:350});}
else{requestAnimationFrame(function(){setTimeout(fn,0);});}
}
NS.whenIdle=whenIdle;
var scrollLocks={}, savedBodyPad='';
NS.lockScroll=function(key){
var wasEmpty=!Object.keys(scrollLocks).length;
scrollLocks[key||'default']=1;
if(wasEmpty && doc.body){
var sbw=Math.max(0, (window.innerWidth||0) - (rootEl.clientWidth||0));
savedBodyPad=doc.body.style.paddingRight||'';
doc.body.style.overflow='hidden';
if(sbw>0) doc.body.style.paddingRight=sbw+'px';
}
};
NS.unlockScroll=function(key){
delete scrollLocks[key||'default'];
if(!Object.keys(scrollLocks).length && doc.body){
doc.body.style.overflow='';
doc.body.style.paddingRight=savedBodyPad;
}
};
function normPath(p){
return (p||'/').replace(/\/index\.html$/i,'/').replace(/\/+$/,'') || '/';
}
function scrollToHash(hash, smooth, updateHistory){
if(!hash || hash==='#') return false;
var rawId=hash.charAt(0)==='#' ? hash.slice(1) : hash;
var id='';
try{id=decodeURIComponent(rawId);}catch(err){id=rawId;}
if(!id) return false;
var target=id==='top' ? doc.body : doc.getElementById(id);
if(!target) return false;
rootEl.classList.add('no-cv');
void rootEl.offsetHeight;
function computeY(){
if(id==='top') return 0;
var hdr=doc.querySelector('[data-hdr]');
var hdrH=hdr ? hdr.offsetHeight : 68;
var rawY=(window.pageYOffset||rootEl.scrollTop||0) + target.getBoundingClientRect().top - hdrH - 12;
var maxY=Math.max(0, (rootEl.scrollHeight||doc.body.scrollHeight||0) - (window.innerHeight||rootEl.clientHeight||0));
return Math.max(0, Math.min(maxY, Math.round(rawY)));
}
var useSmooth=!!(smooth && !reduce);
var initialDesired=computeY();
if(useSmooth){
window.scrollTo({top:initialDesired, behavior:'smooth'});
}else{
window.scrollTo(0, initialDesired);
}
if(updateHistory && window.history && history.pushState){
try{history.pushState(null,'','#'+rawId);}catch(err){}
}
function verifyOnce(){
var desired=computeY();
var curY=window.pageYOffset||rootEl.scrollTop||0;
if(Math.abs(curY - desired) > 4){
window.scrollTo(0, desired);
}
if(NS.updateSpy) NS.updateSpy();
}
if(useSmooth){
var done=false;
var finish=function(){if(done) return; done=true; verifyOnce(); setTimeout(verifyOnce, 220);};
if('onscrollend' in window){
window.addEventListener('scrollend', finish, {once:true});
}
setTimeout(finish, 850);
}else{
if(NS.updateSpy) NS.updateSpy();
setTimeout(verifyOnce, 60);
setTimeout(verifyOnce, 260);
}
if(id==='main'){
if(!target.hasAttribute('tabindex')) target.setAttribute('tabindex','-1');
try{target.focus({preventScroll:true});}catch(err){}
}
return true;
}
NS.scrollToHash=scrollToHash;
doc.addEventListener('click',function(e){
if(e.defaultPrevented || e.button!==0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
var a=e.target && e.target.closest ? e.target.closest('a[href*="#"]') : null;
if(!a || a.hasAttribute('data-open-modal')) return;
var href=a.getAttribute('href')||'';
if(!href || href==='#') return;
var samePage=false;
if(href.charAt(0)==='#'){
samePage=true;
}else if(a.hash && a.origin===location.origin && normPath(a.pathname)===normPath(location.pathname) && (a.search||'')===(location.search||'')){
samePage=true;
}
if(!samePage) return;
if(scrollToHash(a.hash || href, true, true)){
e.preventDefault();
}
});
if(location.hash && location.hash.length>1){
requestAnimationFrame(function(){scrollToHash(location.hash, false, false);});
window.addEventListener('load',function(){scrollToHash(location.hash, false, false);},{once:true});
}
NS.observe=function(sel,cb,opts){
var els=[].slice.call(doc.querySelectorAll(sel)); if(!els.length) return;
if(!('IntersectionObserver' in window)){els.forEach(cb);return;}
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){cb(e.target);io.unobserve(e.target);}});},opts||{rootMargin:'0px 0px -2% 0px',threshold:0});
els.forEach(function(el){io.observe(el);});
};
(function(){
var pending=[].slice.call(doc.querySelectorAll('[data-reveal]'));
if(!pending.length) return;
function reveal(el){if(!el.classList.contains('is-in')) el.classList.add('is-in');}
NS.observe('[data-reveal]',reveal,{rootMargin:'0px 0px -2% 0px',threshold:0});
var raf=0,idleTimer=0,scrolled=false;
function sweep(all){
var h=window.innerHeight||rootEl.clientHeight||800;
var toShow=[],next=[];
if(all){
toShow=pending;
}else{
for(var i=0;i<pending.length;i++){
var el=pending[i];
if(el.classList.contains('is-in')) continue;
if(el.getBoundingClientRect().top<=h*1.08){toShow.push(el);}
else{next.push(el);}
}
}
for(var j=0;j<toShow.length;j++){reveal(toShow[j]);}
pending=next;
if(!pending.length){
window.removeEventListener('scroll',onScroll);
window.removeEventListener('resize',onScroll);
clearTimeout(idleTimer);
}
}
function onScroll(){
scrolled=true;
if(!raf){raf=requestAnimationFrame(function(){raf=0;sweep(false);});}
clearTimeout(idleTimer);
idleTimer=setTimeout(function(){if(scrolled) sweep(true);},2200);
}
window.addEventListener('scroll',onScroll,{passive:true});
window.addEventListener('resize',onScroll,{passive:true});
})();
whenIdle(function(){
var animEls=[].slice.call(doc.querySelectorAll('[data-anim]'));
if(animEls.length && 'IntersectionObserver' in window){
var animIO=new IntersectionObserver(function(es){
es.forEach(function(e){e.target.classList.toggle('is-offscreen', !e.isIntersecting);});
},{rootMargin:'80px 0px 80px 0px',threshold:0});
animEls.forEach(function(el){animIO.observe(el);});
}
});
NS.observe('[data-count-to]',function(el){
var to=parseFloat(el.dataset.countTo),dec=+el.dataset.decimals||0,pad=+el.dataset.pad||0,suf=el.dataset.suffix||'',pre=el.dataset.prefix||'';
function fmt(v){var s=v.toFixed(dec);if(pad)s=s.padStart(pad,'0');return pre+s+suf;}
if(reduce){el.textContent=fmt(to);return;}
var t0=null,dur=800;
function step(t){if(!t0)t0=t;var p=Math.min((t-t0)/dur,1),e=1-Math.pow(1-p,3);el.textContent=fmt(to*e);if(p<1)requestAnimationFrame(step);}
requestAnimationFrame(step);
},{threshold:.15});
NS.carousel=function(root){
var track=root.querySelector('[data-track]'),slides=track?[].slice.call(track.children):[];
if(!track || !slides.length) return {go:function(){}};
var prev=root.querySelector('[data-prev]'),next=root.querySelector('[data-next]');
var cur=root.querySelector('[data-cur]'),tot=root.querySelector('[data-total]'),dotsBox=root.querySelector('[data-dots]');
var auto=+root.dataset.autoplay||0,idx=0,timer=null,paused=false,visible=false,dots=[];
var pv=1,pageCount=Math.max(1,slides.length),offsets=[],trackLeft=0;
function measure(){
if(!slides.length) return;
var tRect=track.getBoundingClientRect();
var s0Rect=slides[0].getBoundingClientRect();
var s1Rect=slides.length>1?slides[1].getBoundingClientRect():null;
var gap=s1Rect?Math.max(0,s1Rect.left-s0Rect.right):0;
var stepW=s0Rect.width+gap;
pv=stepW>0?Math.max(1,Math.round((tRect.width+gap)/stepW)):1;
pageCount=Math.max(1,slides.length-pv+1);
trackLeft=track.offsetLeft;
offsets=slides.map(function(s){return s.offsetLeft-trackLeft;});
if(idx>=pageCount) idx=pageCount-1;
}
function pad(n){return String(n).padStart(2,'0');}
function update(){
if(tot)tot.textContent=pad(pageCount);
if(cur)cur.textContent=pad(idx+1);
dots.forEach(function(d,i){d.setAttribute('aria-current',i===idx?'true':'false');});
}
function buildDots(){
if(!dotsBox) return;
if(dots.length===pageCount) return;
var frag=doc.createDocumentFragment();
dots=[];
for(var i=0;i<pageCount;i++){
(function(i){
var b=doc.createElement('button');
b.type='button';b.className='carousel__dot';
b.setAttribute('aria-label','Go to slide '+(i+1));
b.addEventListener('click',function(){go(i);restart();});
frag.appendChild(b);dots.push(b);
})(i);
}
dotsBox.innerHTML='';
dotsBox.appendChild(frag);
}
function go(i){
if(!measured) ensureMeasured();
idx=(i+pageCount)%pageCount;
var left=offsets[idx]!=null?offsets[idx]:0;
track.scrollTo({left:left,behavior:reduce?'auto':'smooth'});
update();
}
var st;
track.addEventListener('scroll',function(){
clearTimeout(st);
st=setTimeout(function(){
if(!offsets.length) return;
var best=0,bd=1e9,l=track.scrollLeft;
for(var i=0;i<offsets.length;i++){var d=Math.abs(offsets[i]-l);if(d<bd){bd=d;best=i;}}
idx=Math.min(best,pageCount-1);update();
},80);
},{passive:true});
function restart(){stop();if(auto&&!reduce&&!paused&&visible)timer=setInterval(function(){go(idx+1);},auto);}
function stop(){clearInterval(timer);timer=null;}
if(prev)prev.addEventListener('click',function(){go(idx-1);restart();});
if(next)next.addEventListener('click',function(){go(idx+1);restart();});
root.addEventListener('mouseenter',function(){paused=true;stop();});
root.addEventListener('mouseleave',function(){paused=false;restart();});
root.addEventListener('touchstart',function(){paused=true;stop();},{passive:true});
root.addEventListener('touchend',function(){setTimeout(function(){paused=false;restart();},4000);},{passive:true});
root.addEventListener('keydown',function(e){if(e.key==='ArrowRight'){go(idx+1);restart();}if(e.key==='ArrowLeft'){go(idx-1);restart();}});
var measured=false;
function ensureMeasured(){
if(measured) return;
measured=true;
measure();buildDots();update();
}
if('IntersectionObserver' in window){
new IntersectionObserver(function(es){
visible=es[0].isIntersecting;
if(visible && !measured){requestAnimationFrame(ensureMeasured);}
restart();
},{rootMargin:'360px 0px 360px 0px',threshold:.01}).observe(root);
}else{visible=true;ensureMeasured();}
doc.addEventListener('visibilitychange',function(){if(doc.hidden)stop();else restart();});
var rt;
addEventListener('resize',function(){
if(!measured) return;
clearTimeout(rt);
rt=setTimeout(function(){
requestAnimationFrame(function(){
measure();buildDots();go(Math.min(idx,pageCount-1));
});
},150);
},{passive:true});
var api={go:go,next:function(){go(idx+1);},prev:function(){go(idx-1);},getIndex:function(){return idx;}};
root._nsCarousel=api;
return api;
};
doc.querySelectorAll('[data-carousel]').forEach(function(r){NS.carousel(r);});
})();
(function(){
'use strict';
var doc=document, hdr=doc.querySelector('[data-hdr]'), sentinel=doc.querySelector('[data-hdr-sentinel]');
if(hdr && sentinel && 'IntersectionObserver' in window){
new IntersectionObserver(function(es){
hdr.classList.toggle('is-scrolled', !es[0].isIntersecting);
},{threshold:0}).observe(sentinel);
}
var logos3d=[].slice.call(doc.querySelectorAll('[data-logo-3d]'));
var mqReduce=window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
function isReducedMotion(){
return (mqReduce && mqReduce.matches) || !!(window.NS && window.NS.reduce);
}
logos3d.forEach(function(logo){
var clip=logo.querySelector('.hdr__logo-ripple-clip');
if(!clip) return;
var lastSpawn=0, pressTimer=0, flashTimer=0;
function triggerRipple(clientX, clientY, centered){
var now=window.performance && performance.now ? performance.now() : Date.now();
lastSpawn=now;
if(isReducedMotion()){
clearTimeout(flashTimer);
logo.classList.add('is-flash');
flashTimer=setTimeout(function(){logo.classList.remove('is-flash');},220);
return;
}
var rect=clip.getBoundingClientRect();
if(!rect.width || !rect.height) return;
var x=centered ? rect.width*0.5 : Math.max(0, Math.min(rect.width, clientX - rect.left));
var y=centered ? rect.height*0.5 : Math.max(0, Math.min(rect.height, clientY - rect.top));
var maxX=Math.max(x, rect.width - x);
var maxY=Math.max(y, rect.height - y);
var size=Math.ceil(Math.sqrt(maxX*maxX + maxY*maxY) * 2.08);
var normX=(x / rect.width) - 0.5;
var tiltY=(normX * 11).toFixed(2) + 'deg';
logo.style.setProperty('--rx', Math.round((x / rect.width)*100) + '%');
logo.style.setProperty('--ry', Math.round((y / rect.height)*100) + '%');
logo.style.setProperty('--tilt-y', tiltY);
var wave=doc.createElement('span');
wave.className='hdr__ripple';
wave.style.left=x.toFixed(1)+'px';
wave.style.top=y.toFixed(1)+'px';
wave.style.width=size+'px';
wave.style.height=size+'px';
clip.appendChild(wave);
var cleaned=false;
function cleanup(){
if(cleaned) return;
cleaned=true;
if(wave.parentNode) wave.parentNode.removeChild(wave);
}
wave.addEventListener('animationend', cleanup);
setTimeout(cleanup, 740);
clearTimeout(pressTimer);
if(logo.classList.contains('is-pressed')){
logo.classList.remove('is-pressed');
void logo.offsetWidth;
}
logo.classList.add('is-pressed');
pressTimer=setTimeout(function(){logo.classList.remove('is-pressed');}, 620);
}
if('PointerEvent' in window){
logo.addEventListener('pointerdown', function(e){
if(e.pointerType==='mouse' && e.button!==0) return;
triggerRipple(e.clientX, e.clientY, false);
});
}else{
logo.addEventListener('touchstart', function(e){
var t=e.changedTouches && e.changedTouches[0];
if(t) triggerRipple(t.clientX, t.clientY, false);
}, {passive:true});
logo.addEventListener('mousedown', function(e){
if(e.button!==0) return;
var now=window.performance && performance.now ? performance.now() : Date.now();
if(now - lastSpawn < 400) return;
triggerRipple(e.clientX, e.clientY, false);
});
}
logo.addEventListener('keydown', function(e){
if(e.repeat) return;
if(e.key==='Enter' || e.key===' ' || e.key==='Spacebar'){
triggerRipple(0, 0, true);
if(e.key===' ' || e.key==='Spacebar'){
e.preventDefault();
logo.click();
}
}
});
logo.addEventListener('click', function(e){
var now=window.performance && performance.now ? performance.now() : Date.now();
if(now - lastSpawn > 380){
var centered=!(e.clientX || e.clientY);
triggerRipple(e.clientX, e.clientY, centered);
}
});
});
(function(){
var openBtn=doc.querySelector('[data-hdr-open]');
var drawer=doc.querySelector('[data-hdr-drawer]');
var panel=doc.querySelector('[data-hdr-panel]');
if(!openBtn || !drawer || !panel) return;
var closeEls=[].slice.call(drawer.querySelectorAll('[data-hdr-close]'));
var links=[].slice.call(drawer.querySelectorAll('[data-hdr-link]'));
var lastFocus=null, hideTimer=null, isOpen=false;
function focusables(){
return [].slice.call(panel.querySelectorAll('a[href],button:not([disabled]),[tabindex]:not([tabindex="-1"])'))
.filter(function(el){return el.offsetParent!==null;});
}
function openDrawer(){
if(isOpen) return;
isOpen=true; lastFocus=doc.activeElement;
clearTimeout(hideTimer);
drawer.hidden=false;
openBtn.setAttribute('aria-expanded','true');
if(window.NS && NS.lockScroll) NS.lockScroll('drawer');
else doc.body.style.overflow='hidden';
requestAnimationFrame(function(){
requestAnimationFrame(function(){
drawer.classList.add('is-open');
var cb=panel.querySelector('.hdr-drawer__close');
if(cb) cb.focus({preventScroll:true});
});
});
}
function closeDrawer(restoreFocus){
if(!isOpen) return;
isOpen=false;
drawer.classList.remove('is-open');
openBtn.setAttribute('aria-expanded','false');
if(window.NS && NS.unlockScroll) NS.unlockScroll('drawer');
else doc.body.style.overflow='';
var delay=(window.NS && window.NS.reduce) ? 0 : 340;
clearTimeout(hideTimer);
hideTimer=setTimeout(function(){
if(!isOpen) drawer.hidden=true;
},delay);
if(restoreFocus && lastFocus && typeof lastFocus.focus==='function'){
try{lastFocus.focus({preventScroll:true});}catch(err){lastFocus.focus();}
}
}
openBtn.addEventListener('click',openDrawer);
closeEls.forEach(function(el){el.addEventListener('click',function(){closeDrawer(true);});});
links.forEach(function(el){el.addEventListener('click',function(){closeDrawer(false);});});
doc.addEventListener('keydown',function(e){
if(!isOpen) return;
var modalOpen=doc.querySelector('.ns-modal.is-open');
if(modalOpen) return;
if(e.key==='Escape'){e.preventDefault();closeDrawer(true);return;}
if(e.key==='Tab'){
var items=focusables(); if(!items.length) return;
var first=items[0], last=items[items.length-1];
if(e.shiftKey && doc.activeElement===first){e.preventDefault();last.focus();}
else if(!e.shiftKey && doc.activeElement===last){e.preventDefault();first.focus();}
}
});
var mq=matchMedia('(min-width: 1024px)');
if(mq.addEventListener){mq.addEventListener('change',function(e){if(e.matches) closeDrawer(false);});}
})();
(function(){
if(!doc.body || doc.body.dataset.page!=='home') return;
var sections=[].slice.call(doc.querySelectorAll('[data-nav-spy]'));
if(!sections.length) return;
var navLinks=[].slice.call(doc.querySelectorAll('.hdr__link[data-nav-key], .hdr-drawer__link[data-nav-key]'));
var navMap={};
navLinks.forEach(function(a){
var k=a.getAttribute('data-nav-key');
if(!k) return;
(navMap[k]=navMap[k]||[]).push(a);
});
var hdrCta=doc.querySelector('.hdr__cta');
var contactSec=doc.getElementById('contact');
var lastKey='__init__', lastCta=false, spyRaf=0;
function evaluateSpy(){
spyRaf=0;
var sy=window.pageYOffset || doc.documentElement.scrollTop || 0;
var nextKey='', inContact=false;
if(sy >= 16){
var hdrH=hdr ? hdr.offsetHeight : 68;
var vh=window.innerHeight || doc.documentElement.clientHeight || 800;
var focalY=hdrH + Math.min(180, vh * 0.24);
var activeSec=sections[0];
for(var i=0;i<sections.length;i++){
var r=sections[i].getBoundingClientRect();
if(r.top <= focalY){
activeSec=sections[i];
}
}
nextKey=activeSec ? (activeSec.getAttribute('data-nav-spy')||'') : '';
if(contactSec){
var cr=contactSec.getBoundingClientRect();
inContact=(cr.top <= focalY && cr.bottom > hdrH + 36);
}
}
if(nextKey !== lastKey){
if(lastKey && navMap[lastKey]){
navMap[lastKey].forEach(function(a){a.removeAttribute('data-spy-active');});
}else if(lastKey==='__init__'){
navLinks.forEach(function(a){a.removeAttribute('data-spy-active');});
}
if(nextKey && navMap[nextKey]){
navMap[nextKey].forEach(function(a){a.setAttribute('data-spy-active','true');});
}
lastKey=nextKey;
}
if(hdrCta && inContact !== lastCta){
hdrCta.classList.toggle('is-active', inContact);
lastCta=inContact;
}
}
function scheduleSpy(){
if(!spyRaf) spyRaf=window.requestAnimationFrame(evaluateSpy);
}
window.addEventListener('scroll', scheduleSpy, {passive:true});
window.addEventListener('resize', scheduleSpy, {passive:true});
window.addEventListener('load', evaluateSpy, {once:true});
if(window.NS) window.NS.updateSpy=evaluateSpy;
evaluateSpy();
})();
})();
(function(){
'use strict';
var rot=document.querySelector('[data-hero-rotator]');
if(!rot || (window.NS && window.NS.reduce)) return;
var words=[].slice.call(rot.querySelectorAll('.hero__word:not(.hero__word--sizer)'));
if(words.length<2) return;
var idx=0, timer=null, visible=true;
function advance(){
var prev=words[idx];
idx=(idx+1)%words.length;
var next=words[idx];
prev.classList.remove('is-active');
prev.classList.add('is-exit');
next.classList.remove('is-exit');
next.classList.add('is-active');
setTimeout(function(){prev.classList.remove('is-exit');},560);
}
function start(){
stop();
if(!visible || document.hidden) return;
timer=setInterval(advance,2800);
}
function stop(){
if(timer){clearInterval(timer);timer=null;}
}
if('IntersectionObserver' in window){
var hero=rot.closest('.hero')||rot;
new IntersectionObserver(function(es){
visible=es[0].isIntersecting;
start();
},{threshold:.15}).observe(hero);
}
document.addEventListener('visibilitychange',start);
start();
})();
(function(){
'use strict';
var hero = document.querySelector('.hero');
var canvas = document.querySelector('[data-hero-fx]');
var imgEl = hero ? hero.querySelector('.hero__img') : null;
var soundBtn = hero ? hero.querySelector('[data-hero-sound]') : null;
var soundLbl = hero ? hero.querySelector('[data-hero-sound-lbl]') : null;
var hintEl = hero ? hero.querySelector('[data-hero-hint]') : null;
if (!hero || !canvas || !imgEl) return;
var reduceMotion = !!(window.NS && window.NS.reduce) ||
(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
var isPhone = !!(window.matchMedia && window.matchMedia('(max-width: 767px), (pointer: coarse)').matches);
var muted = isPhone;
try {
var savedMute = sessionStorage.getItem('ninesft_hero_muted');
if (savedMute === '1') muted = true;
else if (savedMute === '0') muted = false;
} catch (e) {}
function syncSoundUI() {
if (!soundBtn) return;
soundBtn.setAttribute('aria-pressed', muted ? 'false' : 'true');
soundBtn.setAttribute('aria-label', muted ? 'Unmute hero sound effects' : 'Mute hero sound effects');
if (soundLbl) soundLbl.textContent = muted ? 'Muted' : 'Sound On';
}
syncSoundUI();
var audioCtx = null;
var chimeCount = 0;
function getAudioCtx(forceCreate) {
if (muted && !forceCreate) return null;
var AC = window.AudioContext || window.webkitAudioContext;
if (!AC) return null;
if (!audioCtx) {
try { audioCtx = new AC(); } catch (e) { return null; }
}
if (audioCtx.state === 'suspended') {
try { audioCtx.resume(); } catch (e) {}
}
return audioCtx;
}
function playDoorbell() {
if (muted) return;
var ac = getAudioCtx(false);
if (!ac) return;
var t = ac.currentTime;
var motifs = [[659.25, 523.25], [783.99, 659.25], [698.46, 523.25]];
var notes = motifs[chimeCount % motifs.length];
chimeCount++;
for (var i = 0; i < 2; i++) {
var start = t + i * 0.24;
var f = notes[i];
var osc = ac.createOscillator();
var over = ac.createOscillator();
var g = ac.createGain();
var gOver = ac.createGain();
osc.type = 'sine';
osc.frequency.setValueAtTime(f, start);
over.type = 'triangle';
over.frequency.setValueAtTime(f * 2.0, start);
g.gain.setValueAtTime(0.0001, start);
g.gain.exponentialRampToValueAtTime(0.16, start + 0.015);
g.gain.exponentialRampToValueAtTime(0.0001, start + 1.05);
gOver.gain.setValueAtTime(0.0001, start);
gOver.gain.exponentialRampToValueAtTime(0.032, start + 0.01);
gOver.gain.exponentialRampToValueAtTime(0.0001, start + 0.42);
osc.connect(g);
over.connect(gOver);
gOver.connect(g);
g.connect(ac.destination);
osc.start(start);
over.start(start);
osc.stop(start + 1.1);
over.stop(start + 0.46);
}
}
function playWaterPlop(soft) {
if (muted) return;
var ac = getAudioCtx(false);
if (!ac) return;
var t = ac.currentTime;
var vol = soft ? 0.045 : 0.14;
var osc = ac.createOscillator();
var g = ac.createGain();
var baseF = (soft ? 320 : 250) + Math.random() * 140;
osc.type = 'sine';
osc.frequency.setValueAtTime(baseF, t);
osc.frequency.exponentialRampToValueAtTime(baseF * 2.55, t + 0.085);
g.gain.setValueAtTime(0.0001, t);
g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
g.gain.exponentialRampToValueAtTime(0.0001, t + (soft ? 0.11 : 0.19));
osc.connect(g);
g.connect(ac.destination);
osc.start(t);
osc.stop(t + 0.22);
if (!soft) {
var len = Math.floor(ac.sampleRate * 0.09);
var buf = ac.createBuffer(1, len, ac.sampleRate);
var data = buf.getChannelData(0);
for (var i = 0; i < len; i++) {
data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2);
}
var src = ac.createBufferSource();
src.buffer = buf;
var bp = ac.createBiquadFilter();
bp.type = 'bandpass';
bp.frequency.setValueAtTime(1450, t);
bp.Q.setValueAtTime(1.4, t);
var ng = ac.createGain();
ng.gain.setValueAtTime(0.055, t);
ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
src.connect(bp);
bp.connect(ng);
ng.connect(ac.destination);
src.start(t);
}
}
function playBirdChirp() {
if (muted) return;
var ac = getAudioCtx(false);
if (!ac) return;
var t = ac.currentTime;
var bLen = Math.floor(ac.sampleRate * 0.36);
var bBuf = ac.createBuffer(1, bLen, ac.sampleRate);
var bData = bBuf.getChannelData(0);
for (var j = 0; j < bLen; j++) {
var env = Math.sin(Math.PI * (j / bLen));
bData[j] = (Math.random() * 2 - 1) * env * 0.45;
}
var bSrc = ac.createBufferSource();
bSrc.buffer = bBuf;
var lp = ac.createBiquadFilter();
lp.type = 'bandpass';
lp.frequency.setValueAtTime(920, t);
lp.Q.setValueAtTime(0.9, t);
var bg = ac.createGain();
bg.gain.setValueAtTime(0.04, t);
bSrc.connect(lp);
lp.connect(bg);
bg.connect(ac.destination);
bSrc.start(t);
var chirps = [
{ d: 0.04, f0: 2700, f1: 3850, f2: 3100, dur: 0.11 },
{ d: 0.21, f0: 2950, f1: 4200, f2: 3450, dur: 0.10 }
];
for (var i = 0; i < chirps.length; i++) {
var c = chirps[i];
var s = t + c.d;
var o = ac.createOscillator();
var g = ac.createGain();
o.type = 'sine';
o.frequency.setValueAtTime(c.f0, s);
o.frequency.exponentialRampToValueAtTime(c.f1, s + c.dur * 0.45);
o.frequency.exponentialRampToValueAtTime(c.f2, s + c.dur);
g.gain.setValueAtTime(0.0001, s);
g.gain.exponentialRampToValueAtTime(0.055, s + 0.015);
g.gain.exponentialRampToValueAtTime(0.0001, s + c.dur);
o.connect(g);
g.connect(ac.destination);
o.start(s);
o.stop(s + c.dur + 0.02);
}
}
if (soundBtn) {
soundBtn.addEventListener('click', function (ev) {
ev.stopPropagation();
muted = !muted;
try { sessionStorage.setItem('ninesft_hero_muted', muted ? '1' : '0'); } catch (e) {}
syncSoundUI();
if (!muted) {
getAudioCtx(true);
playDoorbell();
}
});
}
var started = false;
function mountFX() {
if (started) return;
started = true;
var ctx = canvas.getContext('2d');
if (!ctx) return;
var W = 0, H = 0, dpr = 1;
var visible = true;
var rafId = null;
var lastTime = 0;
var tSec = 0;
var lastDragDrop = 0;
var interacted = false;
var waterRipples = [];
var glowRooms = [];
var goldRings = [];
var sparkles = [];
var birds = [];
var clouds = [
{ x: 0.14, y: 0.16, w: 0.22, h: 0.06, speed: 0.0042, alpha: 0.16 },
{ x: 0.56, y: 0.11, w: 0.26, h: 0.055, speed: 0.0031, alpha: 0.13 },
{ x: 0.84, y: 0.24, w: 0.18, h: 0.045, speed: 0.0038, alpha: 0.12 }
];
function resize() {
var rect = hero.getBoundingClientRect();
W = Math.max(1, Math.round(rect.width));
H = Math.max(1, Math.round(rect.height));
dpr = Math.min(window.devicePixelRatio || 1, isPhone ? 1.5 : 2);
canvas.width = Math.round(W * dpr);
canvas.height = Math.round(H * dpr);
canvas.style.width = W + 'px';
canvas.style.height = H + 'px';
ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
function getImgRect() {
var natW = imgEl.naturalWidth || 1280;
var natH = imgEl.naturalHeight || 588;
var mobile = window.innerWidth <= 767;
var tablet = window.innerWidth >= 768 && window.innerWidth <= 1023;
var posX = mobile ? 0.47 : (tablet ? 0.84 : 0.86);
var posY = 1.0;
var scale = Math.max(W / natW, H / natH);
var drawW = natW * scale;
var drawH = natH * scale;
var offX = (W - drawW) * posX;
var offY = (H - drawH) * posY;
return { x: offX, y: offY, w: drawW, h: drawH, natW: natW, natH: natH, scale: scale, mobile: mobile };
}
function toNorm(cx, cy, r) {
return { nx: (cx - r.x) / r.w, ny: (cy - r.y) / r.h };
}
function fromNorm(nx, ny, r) {
return { x: r.x + nx * r.w, y: r.y + ny * r.h };
}
function waterTopNorm(nx, mobile) {
if (mobile) return 0.924 + 0.068 * Math.max(0, Math.min(1, nx));
if (nx < 0.45) return 0.900;
if (nx < 0.68) return 0.900 + (nx - 0.45) * 0.12;
if (nx < 0.85) return 0.928 + (nx - 0.68) * 0.25;
return 0.970 + (nx - 0.85) * 0.20;
}
function classifyZone(cx, cy) {
var r = getImgRect();
var p = toNorm(cx, cy, r);
var nx = p.nx, ny = p.ny;
if (ny >= waterTopNorm(nx, r.mobile) - 0.006 && ny <= 1.02) {
return { zone: 'water', nx: nx, ny: ny, r: r };
}
if (r.mobile) {
if ((nx >= 0.44 && nx <= 0.72 && ny >= 0.34 && ny <= 0.415) ||
(nx >= 0.18 && nx <= 0.40 && ny >= 0.47 && ny <= 0.525) ||
(ny >= 0.79 && ny <= 0.922)) {
return { zone: 'tree', nx: nx, ny: ny, r: r };
}
if ((nx >= 0.42 && nx <= 0.755 && ny >= 0.33 && ny <= 0.82) ||
(nx >= 0.16 && nx <= 0.415 && ny >= 0.46 && ny <= 0.825) ||
(nx >= 0.82 && nx <= 0.945 && ny >= 0.61 && ny <= 0.79)) {
return { zone: 'tower', nx: nx, ny: ny, r: r };
}
} else {
if ((nx >= 0.71 && nx <= 0.85 && ny >= 0.20 && ny <= 0.285) ||
(nx >= 0.58 && nx <= 0.69 && ny >= 0.35 && ny <= 0.415) ||
(nx >= 0.38 && ny >= 0.755 && ny <= waterTopNorm(nx, false))) {
return { zone: 'tree', nx: nx, ny: ny, r: r };
}
if ((nx >= 0.703 && nx <= 0.870 && ny >= 0.188 && ny <= 0.795) ||
(nx >= 0.573 && nx <= 0.702 && ny >= 0.350 && ny <= 0.795) ||
(nx >= 0.428 && nx <= 0.562 && ny >= 0.510 && ny <= 0.815) ||
(nx >= 0.908 && nx <= 0.968 && ny >= 0.528 && ny <= 0.78)) {
return { zone: 'tower', nx: nx, ny: ny, r: r };
}
}
return { zone: 'sky', nx: nx, ny: ny, r: r };
}
function hideHint() {
if (interacted) return;
interacted = true;
if (hintEl) hintEl.classList.add('is-hidden');
}
function spawnWaterRipple(x, y, soft) {
if (waterRipples.length > 14) waterRipples.shift();
waterRipples.push({
x: x,
y: y,
age: 0,
maxAge: soft ? 1.45 : 2.35,
maxRx: soft ? 56 : (isPhone ? 96 : 148),
maxRy: soft ? 12 : (isPhone ? 19 : 26),
amp: soft ? 2.6 : 6.2
});
if (!soft) {
for (var i = 0; i < 6; i++) {
var ang = -Math.PI * (0.15 + Math.random() * 0.7);
var spd = 28 + Math.random() * 42;
sparkles.push({
x: x, y: y,
vx: Math.cos(ang) * spd * 0.65,
vy: Math.sin(ang) * spd * 0.75,
age: 0, maxAge: 0.45 + Math.random() * 0.25,
r: 1.5 + Math.random() * 1.4,
col: 'rgba(235, 249, 255, '
});
}
}
playWaterPlop(soft);
}
function spawnTowerRing(x, y, nx, ny) {
if (glowRooms.length >= 14) glowRooms.shift();
glowRooms.push({
nx: nx,
ny: ny,
age: 0,
phase: Math.random() * Math.PI * 2
});
goldRings.push({
x: x, y: y, age: 0, maxAge: 1.25,
label: chimeCount % 3 === 1 ? 'Welcome Home' : 'Ding-Dong!'
});
for (var i = 0; i < 8; i++) {
var a = (Math.PI * 2 * i) / 8 + Math.random() * 0.3;
var sp = 22 + Math.random() * 34;
sparkles.push({
x: x, y: y,
vx: Math.cos(a) * sp,
vy: Math.sin(a) * sp - 14,
age: 0, maxAge: 0.75 + Math.random() * 0.35,
r: 1.8 + Math.random() * 1.6,
col: i % 2 === 0 ? 'rgba(255, 224, 128, ' : 'rgba(255, 250, 224, '
});
}
playDoorbell();
}
function spawnBirdsAndLeaves(x, y) {
var count = 2 + Math.floor(Math.random() * 2);
for (var i = 0; i < count; i++) {
var dir = Math.random() > 0.35 ? -1 : 1;
birds.push({
x: x + (Math.random() - 0.5) * 18,
y: y + (Math.random() - 0.5) * 8,
vx: dir * (44 + Math.random() * 38),
vy: -(46 + Math.random() * 26),
phase: Math.random() * Math.PI * 2,
scale: 0.72 + Math.random() * 0.5,
age: 0,
maxAge: 3.8 + Math.random() * 1.5
});
}
for (var j = 0; j < 7; j++) {
sparkles.push({
x: x + (Math.random() - 0.5) * 20,
y: y + (Math.random() - 0.5) * 10,
vx: (Math.random() - 0.5) * 44,
vy: -14 - Math.random() * 28,
age: 0, maxAge: 0.85 + Math.random() * 0.4,
r: 2.0 + Math.random() * 1.3,
col: j % 2 === 0 ? 'rgba(186, 232, 120, ' : 'rgba(255, 235, 165, '
});
}
playBirdChirp();
}
function isInteractiveTarget(el) {
if (!el || !el.closest) return false;
return !!el.closest('a, button, .hero__pillar, .hero__sound-btn, input, select, textarea');
}
hero.addEventListener('pointerdown', function (ev) {
if (isInteractiveTarget(ev.target)) return;
var rect = hero.getBoundingClientRect();
var cx = ev.clientX - rect.left;
var cy = ev.clientY - rect.top;
var hit = classifyZone(cx, cy);
hideHint();
if (hit.zone === 'water') {
spawnWaterRipple(cx, cy, false);
} else if (hit.zone === 'tower') {
spawnTowerRing(cx, cy, hit.nx, hit.ny);
} else if (hit.zone === 'tree') {
spawnBirdsAndLeaves(cx, cy);
} else if (hit.zone === 'sky') {
goldRings.push({ x: cx, y: cy, age: 0, maxAge: 0.9, label: '' });
spawnBirdsAndLeaves(cx, Math.max(cy, H * 0.35));
}
}, { passive: true });
hero.addEventListener('pointermove', function (ev) {
var rect = hero.getBoundingClientRect();
var cx = ev.clientX - rect.left;
var cy = ev.clientY - rect.top;
if (ev.pointerType === 'mouse' && !isInteractiveTarget(ev.target)) {
var h = classifyZone(cx, cy);
if (hero.getAttribute('data-fx-zone') !== h.zone) {
hero.setAttribute('data-fx-zone', h.zone);
}
}
if (ev.buttons > 0 || ev.pointerType === 'touch') {
var now = performance.now();
if (now - lastDragDrop > 130 && !isInteractiveTarget(ev.target)) {
var hit = classifyZone(cx, cy);
if (hit.zone === 'water') {
lastDragDrop = now;
hideHint();
spawnWaterRipple(cx, cy, true);
}
}
}
}, { passive: true });
hero.addEventListener('pointerleave', function () {
hero.removeAttribute('data-fx-zone');
}, { passive: true });
function draw(now) {
rafId = null;
if (!visible || document.hidden) return;
if (!lastTime) lastTime = now;
var dt = Math.min((now - lastTime) / 1000, 0.05);
lastTime = now;
tSec += dt;
ctx.clearRect(0, 0, W, H);
var r = getImgRect();
if (!reduceMotion) {
for (var c = 0; c < clouds.length; c++) {
var cl = clouds[c];
cl.x += cl.speed * dt;
if (cl.x - cl.w > 1.1) cl.x = -cl.w;
var gx = cl.x * W;
var gy = cl.y * H;
var rx = cl.w * W * 0.5;
var ry = cl.h * H * 0.5;
ctx.save();
ctx.translate(gx, gy);
ctx.scale(1, ry / Math.max(1, rx));
var cg = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
cg.addColorStop(0, 'rgba(255,255,255,' + cl.alpha + ')');
cg.addColorStop(0.55, 'rgba(255,255,255,' + (cl.alpha * 0.45) + ')');
cg.addColorStop(1, 'rgba(255,255,255,0)');
ctx.fillStyle = cg;
ctx.beginPath();
ctx.arc(0, 0, rx, 0, Math.PI * 2);
ctx.fill();
ctx.restore();
}
}
if (!reduceMotion) {
var glintCycle = (tSec % 9.2) / 9.2;
if (glintCycle < 0.28) {
var gp = glintCycle / 0.28;
var twLeft = r.mobile ? 0.17 : 0.57;
var twRight = r.mobile ? 0.76 : 0.87;
var twTop = r.mobile ? 0.34 : 0.20;
var twBot = 0.80;
var p0 = fromNorm(twLeft, twTop, r);
var p1 = fromNorm(twRight, twBot, r);
ctx.save();
ctx.beginPath();
ctx.rect(p0.x, p0.y, p1.x - p0.x, p1.y - p0.y);
ctx.clip();
var sx = p0.x - 100 + gp * (p1.x - p0.x + 220);
var sg = ctx.createLinearGradient(sx - 55, p0.y, sx + 55, p1.y);
sg.addColorStop(0, 'rgba(255,248,210,0)');
sg.addColorStop(0.5, 'rgba(255,248,210,' + (0.19 * Math.sin(gp * Math.PI)) + ')');
sg.addColorStop(1, 'rgba(255,248,210,0)');
ctx.fillStyle = sg;
ctx.fillRect(p0.x, p0.y, p1.x - p0.x, p1.y - p0.y);
ctx.restore();
}
}
for (var g = 0; g < glowRooms.length; g++) {
var gr = glowRooms[g];
gr.age += dt;
var gp2 = fromNorm(gr.nx, gr.ny, r);
var fadeIn = Math.min(1, gr.age / 0.3);
var pulse = 0.85 + 0.15 * Math.sin(tSec * 2.1 + gr.phase);
var rad = r.mobile ? 24 : 34;
var gg = ctx.createRadialGradient(gp2.x, gp2.y, 0, gp2.x, gp2.y, rad);
gg.addColorStop(0, 'rgba(255, 224, 118, ' + (0.58 * fadeIn * pulse) + ')');
gg.addColorStop(0.45, 'rgba(255, 192, 74, ' + (0.28 * fadeIn * pulse) + ')');
gg.addColorStop(1, 'rgba(255, 180, 50, 0)');
ctx.save();
ctx.globalCompositeOperation = 'screen';
ctx.fillStyle = gg;
ctx.beginPath();
ctx.arc(gp2.x, gp2.y, rad, 0, Math.PI * 2);
ctx.fill();
ctx.restore();
}
if (!reduceMotion) {
var waterY0 = fromNorm(0.5, waterTopNorm(0.5, r.mobile), r).y;
var waterH = Math.max(24, H - waterY0);
ctx.save();
for (var w = 0; w < 9; w++) {
var wy = waterY0 + ((w + 0.6) / 9) * waterH;
var wx = ((Math.sin(tSec * 0.45 + w * 1.9) * 0.5 + 0.5) * 0.7 + 0.12) * W;
var ww = (44 + (w % 3) * 28) * (r.mobile ? 0.8 : 1.15);
var wa = 0.16 + 0.11 * Math.sin(tSec * 1.6 + w * 1.3);
ctx.strokeStyle = 'rgba(255, 250, 232, ' + wa.toFixed(3) + ')';
ctx.lineWidth = 1.4;
ctx.beginPath();
ctx.moveTo(wx - ww * 0.5, wy);
ctx.lineTo(wx + ww * 0.5, wy);
ctx.stroke();
}
ctx.restore();
}
var imgReady = imgEl.complete && imgEl.naturalWidth > 0;
for (var ri = waterRipples.length - 1; ri >= 0; ri--) {
var rp = waterRipples[ri];
rp.age += dt;
if (rp.age >= rp.maxAge) {
waterRipples.splice(ri, 1);
continue;
}
var prog = rp.age / rp.maxAge;
var ease = 1 - Math.pow(1 - prog, 2.1);
var fade = Math.pow(1 - prog, 1.35);
var rx2 = 8 + rp.maxRx * ease;
var ry2 = 2 + rp.maxRy * ease;
var waterTopY = fromNorm(0.5, waterTopNorm(toNorm(rp.x, rp.y, r).nx, r.mobile), r).y;
ctx.save();
ctx.beginPath();
ctx.rect(0, waterTopY, W, H - waterTopY);
ctx.clip();
if (imgReady) {
ctx.save();
ctx.beginPath();
ctx.ellipse(rp.x, rp.y, rx2, ry2, 0, 0, Math.PI * 2);
ctx.clip();
var stripCount = 14;
var yStart = Math.max(waterTopY, rp.y - ry2);
var yEnd = Math.min(H, rp.y + ry2);
var span = Math.max(1, yEnd - yStart);
var step = span / stripCount;
for (var s = 0; s < stripCount; s++) {
var dy = yStart + s * step;
var relY = (dy - rp.y) / Math.max(1, ry2);
var env = Math.max(0, 1 - relY * relY);
var waveDx = Math.sin(relY * 9.0 - rp.age * 11.5) * rp.amp * fade * env;
var sx0 = Math.max(0, (rp.x - rx2 - 14 - r.x) / r.scale);
var sw0 = Math.min(r.natW - sx0, ((rx2 * 2 + 28) / r.scale));
var sy0 = Math.max(0, (dy - r.y) / r.scale);
var sh0 = Math.max(1, Math.min(r.natH - sy0, (step + 1.0) / r.scale));
if (sw0 > 2 && sh0 > 0.5) {
ctx.globalAlpha = 0.92 * fade;
ctx.drawImage(
imgEl,
sx0, sy0, sw0, sh0,
r.x + sx0 * r.scale + waveDx,
dy,
sw0 * r.scale,
step + 1.0
);
}
}
ctx.restore();
}
ctx.globalAlpha = 1;
for (var k = 0; k < 3; k++) {
var kp = prog - k * 0.16;
if (kp <= 0 || kp >= 1) continue;
var ke = 1 - Math.pow(1 - kp, 2);
var kf = Math.pow(1 - kp, 1.45);
ctx.strokeStyle = k === 0
? 'rgba(255, 255, 255, ' + (0.76 * kf).toFixed(3) + ')'
: 'rgba(255, 232, 165, ' + (0.48 * kf).toFixed(3) + ')';
ctx.lineWidth = k === 0 ? 2.2 : 1.3;
ctx.beginPath();
ctx.ellipse(rp.x, rp.y, 6 + rp.maxRx * ke, 1.8 + rp.maxRy * ke, 0, 0, Math.PI * 2);
ctx.stroke();
}
ctx.restore();
}
for (var gi = goldRings.length - 1; gi >= 0; gi--) {
var gr2 = goldRings[gi];
gr2.age += dt;
if (gr2.age >= gr2.maxAge) {
goldRings.splice(gi, 1);
continue;
}
var gp3 = gr2.age / gr2.maxAge;
var gf = Math.pow(1 - gp3, 1.35);
ctx.save();
ctx.strokeStyle = 'rgba(246, 215, 122, ' + (0.88 * gf).toFixed(3) + ')';
ctx.lineWidth = 2.4;
ctx.beginPath();
ctx.arc(gr2.x, gr2.y, 8 + 46 * (1 - Math.pow(1 - gp3, 2.2)), 0, Math.PI * 2);
ctx.stroke();
if (gp3 > 0.12) {
var gp3b = (gp3 - 0.12) / 0.88;
ctx.strokeStyle = 'rgba(255, 248, 214, ' + (0.58 * (1 - gp3b)).toFixed(3) + ')';
ctx.lineWidth = 1.4;
ctx.beginPath();
ctx.arc(gr2.x, gr2.y, 6 + 62 * (1 - Math.pow(1 - gp3b, 2)), 0, Math.PI * 2);
ctx.stroke();
}
if (gr2.label) {
var ly = gr2.y - 24 - gp3 * 28;
ctx.font = '700 12px Nunito, system-ui, sans-serif';
var tw = ctx.measureText(gr2.label).width;
var pw = tw + 18, ph = 23, px = gr2.x - pw * 0.5, py = ly - 15;
ctx.fillStyle = 'rgba(8, 20, 56, ' + (0.82 * gf).toFixed(3) + ')';
ctx.strokeStyle = 'rgba(246, 215, 122, ' + (0.78 * gf).toFixed(3) + ')';
ctx.lineWidth = 1.1;
ctx.beginPath();
if (ctx.roundRect) {
ctx.roundRect(px, py, pw, ph, 999);
} else {
ctx.rect(px, py, pw, ph);
}
ctx.fill();
ctx.stroke();
ctx.textAlign = 'center';
ctx.fillStyle = 'rgba(255, 246, 208, ' + (0.98 * gf).toFixed(3) + ')';
ctx.fillText(gr2.label, gr2.x, py + 15.5);
}
ctx.restore();
}
for (var si = sparkles.length - 1; si >= 0; si--) {
var sp = sparkles[si];
sp.age += dt;
if (sp.age >= sp.maxAge) {
sparkles.splice(si, 1);
continue;
}
sp.x += sp.vx * dt;
sp.y += sp.vy * dt;
sp.vy += 42 * dt;
var sf = 1 - sp.age / sp.maxAge;
ctx.fillStyle = sp.col + (0.9 * sf).toFixed(3) + ')';
ctx.beginPath();
ctx.arc(sp.x, sp.y, sp.r * (0.4 + 0.6 * sf), 0, Math.PI * 2);
ctx.fill();
}
for (var bi = birds.length - 1; bi >= 0; bi--) {
var b = birds[bi];
b.age += dt;
if (b.age >= b.maxAge || b.y < -20 || b.x < -30 || b.x > W + 30) {
birds.splice(bi, 1);
continue;
}
b.x += b.vx * dt;
b.y += b.vy * dt;
var bf = Math.min(1, b.age / 0.25) * Math.min(1, (b.maxAge - b.age) / 0.7);
var flap = Math.sin(tSec * 12.5 + b.phase) * 5.2 * b.scale;
var span2 = 9.5 * b.scale;
ctx.save();
ctx.translate(b.x, b.y);
ctx.strokeStyle = 'rgba(11, 28, 72, ' + (0.78 * bf).toFixed(3) + ')';
ctx.lineWidth = 1.9;
ctx.lineCap = 'round';
ctx.beginPath();
ctx.moveTo(-span2, -flap);
ctx.quadraticCurveTo(-span2 * 0.45, -3.5 * b.scale - flap * 0.35, 0, 0);
ctx.quadraticCurveTo(span2 * 0.45, -3.5 * b.scale - flap * 0.35, span2, -flap);
ctx.stroke();
ctx.restore();
}
rafId = window.requestAnimationFrame(draw);
}
function ensureLoop() {
if (visible && !document.hidden && !rafId) {
lastTime = 0;
rafId = window.requestAnimationFrame(draw);
}
}
resize();
window.addEventListener('resize', function () {
resize();
ensureLoop();
}, { passive: true });
if ('IntersectionObserver' in window) {
new IntersectionObserver(function (es) {
visible = es[0].isIntersecting;
if (visible) ensureLoop();
}, { threshold: 0.05 }).observe(hero);
}
document.addEventListener('visibilitychange', function () {
if (!document.hidden) ensureLoop();
});
ensureLoop();
}
function scheduleMount() {
if ('requestIdleCallback' in window) {
window.requestIdleCallback(mountFX, { timeout: 900 });
} else {
setTimeout(mountFX, 180);
}
}
if (document.readyState === 'complete') {
scheduleMount();
} else {
window.addEventListener('load', scheduleMount, { once: true });
}
})();
(function(){
'use strict';
var root=document.querySelector('[data-opp-carousel]');
var fill=root && root.querySelector('[data-opp-progress]');
if(!root || !fill || (window.NS && window.NS.reduce)) return;
var DURATION=+(root.getAttribute('data-opp-duration')) || 5500;
var track=root.querySelector('[data-track]');
var elapsed=0, lastTs=0, rafId=0;
var hovered=false, focused=false, touched=false, visible=false;
var touchTimer=0, advTimer=0, advancing=false;
function isPaused(){
return hovered || focused || touched || !visible || document.hidden;
}
function render(p){
fill.style.transform='scaleX('+Math.max(0,Math.min(1,p)).toFixed(4)+')';
}
function stopLoop(){
if(rafId){cancelAnimationFrame(rafId);rafId=0;}
lastTs=0;
}
function tick(now){
rafId=0;
if(isPaused()){lastTs=0;return;}
if(!lastTs){
lastTs=now;
rafId=requestAnimationFrame(tick);
return;
}
var dt=Math.min(64, Math.max(0, now - lastTs));
lastTs=now;
elapsed+=dt;
var p=Math.min(1, elapsed / DURATION);
render(p);
if(p >= 1){
elapsed=0;
lastTs=0;
rafId=requestAnimationFrame(function(){
rafId=0;
var api=root._nsCarousel;
if(api && api.next){
advancing=true;
clearTimeout(advTimer);
api.next();
advTimer=setTimeout(function(){advancing=false;},700);
}
render(0);
ensureLoop();
});
return;
}
rafId=requestAnimationFrame(tick);
}
function ensureLoop(){
if(!rafId && !isPaused()){
lastTs=0;
rafId=requestAnimationFrame(tick);
}
}
function resetClock(){
stopLoop();
elapsed=0;
render(0);
ensureLoop();
}
root.addEventListener('mouseenter',function(){hovered=true;stopLoop();});
root.addEventListener('mouseleave',function(){hovered=false;ensureLoop();});
root.addEventListener('focusin',function(){focused=true;stopLoop();});
root.addEventListener('focusout',function(e){
if(e.relatedTarget && root.contains(e.relatedTarget)) return;
focused=false;
ensureLoop();
});
root.addEventListener('touchstart',function(){
touched=true;
clearTimeout(touchTimer);
stopLoop();
},{passive:true});
root.addEventListener('touchend',function(){
clearTimeout(touchTimer);
touchTimer=setTimeout(function(){touched=false;ensureLoop();},4000);
},{passive:true});
root.querySelectorAll('[data-prev],[data-next]').forEach(function(btn){
btn.addEventListener('click',resetClock);
});
root.addEventListener('keydown',function(e){
if(e.key==='ArrowLeft' || e.key==='ArrowRight') resetClock();
});
if(track){
var dragX=null;
track.addEventListener('pointerdown',function(e){dragX=e.clientX;},{passive:true});
track.addEventListener('pointermove',function(e){
if(dragX!==null && Math.abs(e.clientX - dragX) > 12){
dragX=null;
resetClock();
}
},{passive:true});
track.addEventListener('pointerup',function(){dragX=null;},{passive:true});
track.addEventListener('pointercancel',function(){dragX=null;},{passive:true});
track.addEventListener('wheel',function(e){
if(!advancing && Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 6){
resetClock();
}
},{passive:true});
}
document.addEventListener('visibilitychange',function(){
if(document.hidden) stopLoop();
else ensureLoop();
});
if('IntersectionObserver' in window){
new IntersectionObserver(function(es){
visible=es[0].isIntersecting;
if(visible) ensureLoop();
else stopLoop();
},{threshold:.2}).observe(root);
}else{
visible=true;
ensureLoop();
}
})();
(function(){
'use strict';
var section = document.getElementById('benefits');
var timeline = document.querySelector('[data-ben-timeline]');
if (!timeline) return;
var line = timeline.querySelector('.ben-line');
var steps = [].slice.call(timeline.querySelectorAll('[data-ben-step]'));
var badges = steps.map(function(s){ return s.querySelector('.ben-step__badge'); });
if (!line || !steps.length) return;
var reduce = (window.NS && window.NS.reduce) ||
(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
var lineH = 1;
var lineTopInTl = 0;
var thresholds = steps.map(function(_, i){
return steps.length > 1 ? i / (steps.length - 1) : 1;
});
function fitLine() {
if (badges.length < 2 || !badges[0] || !badges[badges.length - 1]) return;
var tlRect = timeline.getBoundingClientRect();
var centers = badges.map(function(b){
var r = b.getBoundingClientRect();
return (r.top + r.height / 2) - tlRect.top;
});
var firstC = centers[0];
var lastC = centers[centers.length - 1];
var botPx = tlRect.height - lastC;
var span = lastC - firstC;
if (firstC >= 0 && botPx >= 0 && span > 10) {
lineTopInTl = firstC;
lineH = span;
thresholds = centers.map(function(c){
return Math.max(0, Math.min(1, (c - firstC) / span));
});
thresholds[0] = 0;
thresholds[thresholds.length - 1] = 1;
line.style.top = Math.round(firstC) + 'px';
line.style.bottom = Math.round(botPx) + 'px';
}
}
function revealSectionHeader() {
if (!section) return;
var els = section.querySelectorAll('[data-reveal]:not(.is-in)');
for (var i = 0; i < els.length; i++) els[i].classList.add('is-in');
}
if (reduce) {
steps.forEach(function(s){ s.classList.add('is-lit'); });
timeline.classList.add('is-complete');
timeline.style.setProperty('--ben-progress', '1');
revealSectionHeader();
return;
}
timeline.classList.add('is-enhanced');
var lit = steps.map(function(){ return false; });
var lastP = -1;
var lastHeadIdx = -1;
var hasProg = false;
var isComp = false;
var isNear = !('IntersectionObserver' in window);
var lineFitted = false;
var rafId = 0;
var animTimer = 0;
function applyProgress(p) {
if (Math.abs(p - lastP) > 0.0008) {
lastP = p;
timeline.style.setProperty('--ben-progress', p.toFixed(4));
timeline.style.setProperty('--ben-head-y', (p * lineH).toFixed(1) + 'px');
}
var nextHasProg = p > 0.004;
if (nextHasProg !== hasProg) {
hasProg = nextHasProg;
timeline.classList.toggle('has-progress', hasProg);
}
var nextComp = p >= 0.996;
if (nextComp !== isComp) {
isComp = nextComp;
timeline.classList.toggle('is-complete', isComp);
}
var headIdx = -1;
for (var i = 0; i < steps.length; i++) {
var reached = p >= thresholds[i] - 0.015;
if (i === 0 && p >= 0.001) reached = true;
if (reached && !lit[i]) {
lit[i] = true;
steps[i].classList.add('is-lit');
}
if (reached) headIdx = i;
}
if (headIdx < 0) {
for (var j = steps.length - 1; j >= 0; j--) {
if (lit[j]) { headIdx = j; break; }
}
}
if (headIdx !== lastHeadIdx) {
if (lastHeadIdx >= 0) steps[lastHeadIdx].classList.remove('is-head');
if (headIdx >= 0) steps[headIdx].classList.add('is-head');
lastHeadIdx = headIdx;
}
}
function update() {
rafId = 0;
var tlRect = timeline.getBoundingClientRect();
var vh = window.innerHeight || document.documentElement.clientHeight || 800;
var focalY = vh * 0.62;
var lineTopVp = tlRect.top + lineTopInTl;
var raw = (focalY - lineTopVp) / lineH;
var p = raw <= 0 ? 0 : (raw >= 1 ? 1 : raw);
if (tlRect.top < vh * 0.95 && tlRect.bottom > -vh * 0.5) {
revealSectionHeader();
}
if (tlRect.bottom < focalY) {
p = 1;
revealSectionHeader();
}
applyProgress(p);
}
function scheduleUpdate() {
if (!rafId) rafId = window.requestAnimationFrame(update);
}
function onScroll() {
if (!lineFitted) {
lineFitted = true;
fitLine();
}
if (isNear) {
timeline.classList.add('is-animating');
if (animTimer) clearTimeout(animTimer);
animTimer = setTimeout(function(){
timeline.classList.remove('is-animating');
}, 180);
}
scheduleUpdate();
}
window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', function(){
if (!isNear && !lineFitted) return;
window.requestAnimationFrame(function(){
fitLine();
lastP = -1;
update();
});
}, { passive: true });
if ('IntersectionObserver' in window) {
var io = new IntersectionObserver(function(entries){
isNear = entries[0].isIntersecting;
if (isNear) {
lineFitted = true;
fitLine();
revealSectionHeader();
lastP = -1;
scheduleUpdate();
} else {
if (entries[0].boundingClientRect.bottom < 0) {
applyProgress(1);
revealSectionHeader();
}
}
}, { rootMargin: '260px 0px 260px 0px', threshold: 0 });
io.observe(section || timeline);
}
if ('ResizeObserver' in window) {
var roRaf = 0;
new ResizeObserver(function(){
if (!isNear || roRaf) return;
roRaf = window.requestAnimationFrame(function(){
roRaf = 0;
fitLine();
lastP = -1;
update();
});
}).observe(timeline);
}
if (isNear || (window.pageYOffset || 0) > 120) {
lineFitted = true;
fitLine();
update();
}
})();
(function(){
'use strict';
var btns = [].slice.call(document.querySelectorAll('.suc-toggle'));
btns.forEach(function(btn){
var p = btn.previousElementSibling;
if (!p) return;
btn.addEventListener('click', function(){
var expanded = btn.getAttribute('aria-expanded') === 'true';
btn.setAttribute('aria-expanded', expanded ? 'false' : 'true');
p.classList.toggle('is-clamped', expanded);
btn.textContent = expanded ? 'Read more' : 'Show less';
});
});
})();
(function(){
'use strict';
var BUBBLE_SPECS = [
{ x: -24, y: -22, s: 9,   d: 0,  cls: 'faq-bubble--gold' },
{ x:  -5, y: -30, s: 7,   d: 20, cls: 'faq-bubble--blue' },
{ x:  18, y: -26, s: 10,  d: 10, cls: 'faq-bubble--gold' },
{ x:  29, y:  -7, s: 7.5, d: 30, cls: 'faq-bubble--blue' },
{ x:  23, y:  16, s: 8.5, d: 15, cls: 'faq-bubble--gold' },
{ x:   3, y:  25, s: 6.5, d: 40, cls: 'faq-bubble--blue' },
{ x: -19, y:  18, s: 8,   d: 25, cls: 'faq-bubble--gold' },
{ x: -28, y:  -3, s: 6.5, d: 12, cls: 'faq-bubble--blue' }
];
function spawnFaqBubbles(btn) {
if (!btn) return;
var reduce = (window.NS && window.NS.reduce) ||
(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
if (reduce) return;
var icon = btn.querySelector('.faq-icon');
if (!icon) return;
var prev = icon.querySelector('.faq-bubbles');
if (prev && prev.parentNode) prev.parentNode.removeChild(prev);
var wrap = document.createElement('span');
wrap.className = 'faq-bubbles';
wrap.setAttribute('aria-hidden', 'true');
var ring = document.createElement('span');
ring.className = 'faq-bubble-ring';
wrap.appendChild(ring);
for (var i = 0; i < BUBBLE_SPECS.length; i++) {
var sp = BUBBLE_SPECS[i];
var b = document.createElement('span');
b.className = 'faq-bubble ' + sp.cls;
b.style.setProperty('--bx', sp.x + 'px');
b.style.setProperty('--by', sp.y + 'px');
b.style.setProperty('--bs', sp.s + 'px');
b.style.setProperty('--bd', sp.d + 'ms');
wrap.appendChild(b);
}
icon.appendChild(wrap);
setTimeout(function(){
if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
}, 720);
}
function isReducedMotion() {
return Boolean((window.NS && window.NS.reduce) ||
(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches));
}
function cancelPanelEnd(panel) {
if (panel && panel._faqOnEnd) {
panel.removeEventListener('transitionend', panel._faqOnEnd);
panel._faqOnEnd = null;
}
}
function toggleFaqItem(item, open, animate) {
if (!item) return;
var btn = item.querySelector('.faq-trigger');
var panel = item.querySelector('.faq-panel');
var inner = panel ? panel.querySelector('.faq-panel__inner') : null;
cancelPanelEnd(panel);
var shouldAnimate = Boolean(animate) && !isReducedMotion() && Boolean(panel && inner) && !item.hidden;
if (!shouldAnimate) {
item.classList.toggle('is-open', open);
if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
if (panel) {
panel.style.height = open ? 'auto' : '0px';
if (open) panel.removeAttribute('inert');
else panel.setAttribute('inert', '');
}
return;
}
if (open) {
panel.removeAttribute('inert');
var curH = panel.offsetHeight;
var targetH = inner.offsetHeight;
panel.style.height = curH + 'px';
void panel.offsetHeight;
item.classList.add('is-open');
if (btn) btn.setAttribute('aria-expanded', 'true');
panel.style.height = targetH + 'px';
if (Math.abs(targetH - curH) < 1) {
panel.style.height = 'auto';
} else {
panel._faqOnEnd = function (e) {
if (e.target !== panel || e.propertyName !== 'height') return;
cancelPanelEnd(panel);
if (item.classList.contains('is-open')) {
panel.style.height = 'auto';
}
};
panel.addEventListener('transitionend', panel._faqOnEnd);
}
} else {
var startH = panel.offsetHeight;
panel.style.height = startH + 'px';
void panel.offsetHeight;
item.classList.remove('is-open');
if (btn) btn.setAttribute('aria-expanded', 'false');
panel.style.height = '0px';
if (startH < 1) {
panel.setAttribute('inert', '');
} else {
panel._faqOnEnd = function (e) {
if (e.target !== panel || e.propertyName !== 'height') return;
cancelPanelEnd(panel);
if (!item.classList.contains('is-open')) {
panel.setAttribute('inert', '');
}
};
panel.addEventListener('transitionend', panel._faqOnEnd);
}
}
}
if (window.NS) {
window.NS.spawnFaqBubbles = spawnFaqBubbles;
window.NS.toggleFaqItem = toggleFaqItem;
}
var group = document.querySelector('[data-faq-group]');
if (!group) return;
var items = [].slice.call(group.querySelectorAll('.faq-item'));
var triggers = items.map(function(item){ return item.querySelector('.faq-trigger'); });
items.forEach(function(item){
toggleFaqItem(item, item.classList.contains('is-open'), false);
});
triggers.forEach(function(btn, idx){
btn.addEventListener('click', function(){
var item = items[idx];
toggleFaqItem(item, !item.classList.contains('is-open'), true);
spawnFaqBubbles(btn);
});
btn.addEventListener('keydown', function(e){
var nextIdx = -1;
if (e.key === 'ArrowDown') nextIdx = (idx + 1) % triggers.length;
else if (e.key === 'ArrowUp') nextIdx = (idx - 1 + triggers.length) % triggers.length;
else if (e.key === 'Home') nextIdx = 0;
else if (e.key === 'End') nextIdx = triggers.length - 1;
if (nextIdx >= 0) {
e.preventDefault();
triggers[nextIdx].focus();
}
});
});
})();
(function(){
'use strict';
var diagram = document.querySelector('[data-ft-diagram]');
if (diagram && 'IntersectionObserver' in window) {
var skyIo = new IntersectionObserver(function(entries){
entries.forEach(function(entry){
diagram.classList.toggle('is-offscreen', !entry.isIntersecting);
});
}, { rootMargin: '120px 0px 120px 0px', threshold: 0 });
skyIo.observe(diagram);
}
var WA_NUMBER = '918095577997';
var ADVISORY_EMAIL = 'admin@ninesft.com';
var AJAX_ENDPOINT = 'https://formsubmit.co/ajax/' + ADVISORY_EMAIL;
function findErrEl(scope, el) {
if (!el) return null;
var desc = el.getAttribute('aria-describedby');
if (!desc) return null;
var id = desc.split(/\s+/)[0];
return id ? (scope.querySelector('#' + id) || document.getElementById(id)) : null;
}
function wireEnquiryForm(form) {
if (!form || form.dataset.wired === '1') return;
form.dataset.wired = '1';
var wrap = form.parentNode;
var liveId = form.getAttribute('aria-describedby');
var statusLive = liveId ? document.getElementById(liveId) : form.querySelector('.ft-form__live');
var banner = form.querySelector('[data-error-banner]');
var successPanel = wrap ? wrap.querySelector('[data-success-panel]') : null;
var successHeading = successPanel ? successPanel.querySelector('[data-success-heading]') : null;
var successSummary = successPanel ? successPanel.querySelector('[data-success-summary]') : null;
var detailContextRow = successPanel ? successPanel.querySelector('[data-detail-row="context"]') : null;
var detailContext = successPanel ? successPanel.querySelector('[data-detail="context"]') : null;
var detailTypes = successPanel ? successPanel.querySelector('[data-detail="types"]') : null;
var detailSlot = successPanel ? successPanel.querySelector('[data-detail="slot"]') : null;
var detailContact = successPanel ? successPanel.querySelector('[data-detail="contact"]') : null;
var waLink = successPanel ? successPanel.querySelector('[data-wa-link]') : null;
var mailLink = successPanel ? successPanel.querySelector('[data-mail-link]') : null;
var resetBtn = successPanel ? successPanel.querySelector('[data-form-reset]') : null;
var nameInput = form.querySelector('input[name="name"]');
var emailInput = form.querySelector('input[name="email"]');
var waInput = form.querySelector('input[name="whatsapp"]');
var cityInput = form.querySelector('input[name="city"]');
var msgInput = form.querySelector('textarea[name="message"]');
var contextInput = form.querySelector('input[name="context"]');
var honeyInput = form.querySelector('input[name="_honey"]');
var slotInput = form.querySelector('select[name="timeSlot"]');
var typeFieldset = form.querySelector('.ft-fieldset');
var typeInputs = [].slice.call(form.querySelectorAll('input[name="investmentType"]'));
var fields = {
name: { input: nameInput, err: findErrEl(form, nameInput) },
email: { input: emailInput, err: findErrEl(form, emailInput) },
whatsapp: { input: waInput, err: findErrEl(form, waInput) },
slot: { input: slotInput, err: findErrEl(form, slotInput) }
};
var typeErr = findErrEl(form, typeFieldset) || form.querySelector('#err-type, #md-err-type');
function setErr(el, errEl, msg) {
if (el) el.setAttribute('aria-invalid', msg ? 'true' : 'false');
if (errEl) {
errEl.textContent = msg || '';
errEl.hidden = !msg;
}
}
function validate() {
var errors = [];
var nameVal = fields.name.input ? fields.name.input.value.trim() : '';
if (!nameVal) {
setErr(fields.name.input, fields.name.err, 'Please enter your name.');
if (fields.name.input) errors.push(fields.name.input);
} else {
setErr(fields.name.input, fields.name.err, '');
}
var emailVal = fields.email.input ? fields.email.input.value.trim() : '';
var emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailVal);
if (!emailVal || !emailOk) {
setErr(fields.email.input, fields.email.err, 'Please enter a valid email address.');
if (fields.email.input) errors.push(fields.email.input);
} else {
setErr(fields.email.input, fields.email.err, '');
}
var waVal = fields.whatsapp.input ? fields.whatsapp.input.value.trim() : '';
var waDigits = waVal.replace(/\D/g, '');
var waOk = /^[+]?[0-9\s\-]{10,15}$/.test(waVal) && waDigits.length >= 10 && waDigits.length <= 13;
if (!waVal || !waOk) {
setErr(fields.whatsapp.input, fields.whatsapp.err, 'Please enter a valid 10–13 digit WhatsApp number.');
if (fields.whatsapp.input) errors.push(fields.whatsapp.input);
} else {
setErr(fields.whatsapp.input, fields.whatsapp.err, '');
}
var chosenTypes = typeInputs.filter(function(cb){ return cb.checked; }).map(function(cb){ return cb.value; });
if (!chosenTypes.length) {
setErr(null, typeErr, 'Please select at least one investment type.');
if (typeInputs[0]) errors.push(typeInputs[0]);
} else {
setErr(null, typeErr, '');
}
var slotVal = fields.slot.input ? fields.slot.input.value : '';
if (!slotVal) {
setErr(fields.slot.input, fields.slot.err, 'Please choose a preferred time slot (IST).');
if (fields.slot.input) errors.push(fields.slot.input);
} else {
setErr(fields.slot.input, fields.slot.err, '');
}
return {
ok: errors.length === 0,
first: errors[0],
name: nameVal,
email: emailVal,
whatsapp: waVal,
city: cityInput ? cityInput.value.trim() : '',
message: msgInput ? msgInput.value.trim() : '',
context: contextInput ? contextInput.value.trim() : '',
honey: honeyInput ? honeyInput.value.trim() : '',
types: chosenTypes,
slot: slotVal
};
}
Object.keys(fields).forEach(function(k){
var f = fields[k];
if (!f.input) return;
var evt = f.input.tagName === 'SELECT' ? 'change' : 'input';
f.input.addEventListener(evt, function(){
if (f.input.getAttribute('aria-invalid') === 'true') {
setErr(f.input, f.err, '');
if (banner) banner.hidden = true;
}
});
});
typeInputs.forEach(function(cb){
cb.addEventListener('change', function(){
if (typeInputs.some(function(x){ return x.checked; })) {
setErr(null, typeErr, '');
if (banner) banner.hidden = true;
}
});
});
function buildDirectLinks(res) {
var lines = [
'Hello NineSFT Advisory Team,',
'I would like to connect regarding verified real estate investment opportunities.',
'',
'Name: ' + res.name,
'WhatsApp: ' + res.whatsapp,
'Email: ' + res.email
];
if (res.city) lines.push('City: ' + res.city);
if (res.context) lines.push('Opportunity / Topic: ' + res.context);
lines.push('Investment Type: ' + res.types.join(', '));
lines.push('Preferred Time Slot (IST): ' + res.slot);
if (res.message) lines.push('Message: ' + res.message);
var textBody = lines.join('\n');
var subj = 'NineSFT Investment Enquiry — ' + res.name + (res.context ? ' (' + res.context + ')' : '');
return {
wa: 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(textBody),
mail: 'mailto:' + ADVISORY_EMAIL + '?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(textBody),
subject: subj
};
}
function sendAjaxNonBlocking(res, subject) {
if (res.honey) return;
if (!window.fetch) return;
try {
var payload = {
_subject: subject,
_template: 'table',
_captcha: 'false',
name: res.name,
email: res.email,
whatsapp: res.whatsapp,
city: res.city || 'Not specified',
investment_types: res.types.join(', '),
preferred_time_slot_ist: res.slot,
opportunity_context: res.context || 'General Enquiry',
message: res.message || '-',
source: form.getAttribute('data-form-source') || 'NineSFT Website',
page_url: window.location ? window.location.href : ''
};
window.fetch(AJAX_ENDPOINT, {
method: 'POST',
headers: {
'Content-Type': 'application/json',
'Accept': 'application/json'
},
body: JSON.stringify(payload)
}).catch(function(){  });
} catch (err) {
}
}
function resetFormView(focusFirst) {
var preservedContext = contextInput ? contextInput.value : '';
form.reset();
if (contextInput) contextInput.value = preservedContext;
Object.keys(fields).forEach(function(k){ setErr(fields[k].input, fields[k].err, ''); });
setErr(null, typeErr, '');
if (banner) banner.hidden = true;
if (successPanel) successPanel.hidden = true;
form.hidden = false;
if (statusLive) statusLive.textContent = '';
if (focusFirst && fields.name.input) {
try { fields.name.input.focus({ preventScroll: true }); } catch (err) { fields.name.input.focus(); }
}
}
form._nsReset = resetFormView;
form.addEventListener('submit', function(e){
e.preventDefault();
var res = validate();
if (!res.ok) {
if (banner) {
banner.textContent = 'Please review the highlighted required fields and try again.';
banner.hidden = false;
}
if (statusLive) statusLive.textContent = 'Form has errors. Please fill in all required fields.';
if (res.first) res.first.focus();
return;
}
if (banner) banner.hidden = true;
var links = buildDirectLinks(res);
sendAjaxNonBlocking(res, links.subject);
if (successPanel) {
if (successHeading) successHeading.textContent = 'Thank you, ' + res.name + '!';
if (successSummary) {
successSummary.textContent = 'Your enquiry has been submitted for our advisory desk (' + res.slot + ' IST). You can also send it directly via WhatsApp or Email below for instant confirmation:';
}
if (detailContextRow && detailContext) {
if (res.context) {
detailContext.textContent = res.context;
detailContextRow.hidden = false;
} else {
detailContext.textContent = '';
detailContextRow.hidden = true;
}
}
if (detailTypes) detailTypes.textContent = res.types.join(', ');
if (detailSlot) detailSlot.textContent = res.slot + ' (IST)';
if (detailContact) detailContact.textContent = res.whatsapp + (res.city ? ' · ' + res.city : '');
if (waLink) waLink.setAttribute('href', links.wa);
if (mailLink) mailLink.setAttribute('href', links.mail);
form.hidden = true;
successPanel.hidden = false;
try { successPanel.focus({ preventScroll: true }); } catch (err) { successPanel.focus(); }
}
if (statusLive) statusLive.textContent = 'Enquiry submitted. Direct WhatsApp and Email options are ready.';
});
if (resetBtn) {
resetBtn.addEventListener('click', function(){
resetFormView(true);
});
}
}
if (!window.NS) window.NS = {};
window.NS.wireEnquiryForm = wireEnquiryForm;
function wireAllForms() {
[].slice.call(document.querySelectorAll('[data-enquiry-form], #enquiry-form')).forEach(wireEnquiryForm);
}
if (window.NS.whenIdle) window.NS.whenIdle(wireAllForms);
else setTimeout(wireAllForms, 1);
document.addEventListener('focusin', function onFirstFocus(e){
var f = e.target && e.target.closest ? e.target.closest('[data-enquiry-form], #enquiry-form') : null;
if (f) wireEnquiryForm(f);
}, { passive: true });
})();
(function(){
'use strict';
var doc = document;
var modal = doc.querySelector('[data-modal="lets-talk"]');
if (!modal) return;
var dialog = modal.querySelector('[data-modal-dialog]');
var closeEls = [].slice.call(modal.querySelectorAll('[data-modal-close]'));
var form = modal.querySelector('[data-enquiry-form]');
var contextInput = modal.querySelector('[data-form-context]');
var contextPill = modal.querySelector('[data-modal-context-pill]');
var contextText = modal.querySelector('[data-modal-context-text]');
var msgInput = modal.querySelector('[data-modal-message]');
var autofocusEl = modal.querySelector('[data-modal-autofocus]');
var closeBtn = modal.querySelector('.ns-modal__close');
var isOpen = false;
var lastFocus = null;
var hideTimer = 0;
var lastContext = '';
var defaultPlaceholder = msgInput ? (msgInput.getAttribute('placeholder') || '') : '';
function focusables() {
if (!dialog) return [];
return [].slice.call(
dialog.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]):not([tabindex="-1"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')
).filter(function(el){
return !el.hidden && el.offsetParent !== null;
});
}
function applyContext(ctx) {
var clean = (ctx || '').trim();
if (contextInput) contextInput.value = clean;
if (contextPill && contextText) {
if (clean) {
contextText.textContent = clean;
contextPill.hidden = false;
} else {
contextText.textContent = '';
contextPill.hidden = true;
}
}
if (msgInput) {
msgInput.setAttribute(
'placeholder',
clean ? ('Questions about ' + clean + ' or your investment goals (optional)') : defaultPlaceholder
);
}
if (clean !== lastContext && form && form.hidden && typeof form._nsReset === 'function') {
form._nsReset(false);
if (contextInput) contextInput.value = clean;
}
lastContext = clean;
}
function openModal(contextStr, triggerEl) {
if (form && window.NS && typeof window.NS.wireEnquiryForm === 'function') {
window.NS.wireEnquiryForm(form);
}
clearTimeout(hideTimer);
applyContext(contextStr);
if (!isOpen) {
isOpen = true;
lastFocus = triggerEl || doc.activeElement;
modal.hidden = false;
if (window.NS && window.NS.lockScroll) window.NS.lockScroll('modal');
else doc.body.style.overflow = 'hidden';
void modal.offsetWidth;
modal.classList.add('is-open');
requestAnimationFrame(function(){
var target = (autofocusEl && !form.hidden) ? autofocusEl : closeBtn;
if (target) {
try { target.focus({ preventScroll: true }); } catch (err) { target.focus(); }
}
});
}
}
function closeModal(restoreFocus) {
if (!isOpen) return;
isOpen = false;
modal.classList.remove('is-open');
if (window.NS && window.NS.unlockScroll) window.NS.unlockScroll('modal');
else doc.body.style.overflow = '';
var delay = (window.NS && window.NS.reduce) ? 0 : 280;
clearTimeout(hideTimer);
hideTimer = setTimeout(function(){
if (!isOpen) modal.hidden = true;
}, delay);
if (restoreFocus && lastFocus && typeof lastFocus.focus === 'function') {
try { lastFocus.focus({ preventScroll: true }); } catch (err) { lastFocus.focus(); }
}
}
doc.addEventListener('click', function(e){
if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
var trigger = e.target && e.target.closest ? e.target.closest('[data-open-modal="lets-talk"]') : null;
if (!trigger) return;
e.preventDefault();
var ctx = trigger.getAttribute('data-modal-context') || '';
openModal(ctx, trigger);
});
closeEls.forEach(function(el){
el.addEventListener('click', function(){
closeModal(true);
});
});
doc.addEventListener('keydown', function(e){
if (!isOpen) return;
if (e.key === 'Escape') {
e.preventDefault();
e.stopPropagation();
closeModal(true);
return;
}
if (e.key === 'Tab') {
var items = focusables();
if (!items.length) return;
var first = items[0];
var last = items[items.length - 1];
if (e.shiftKey && doc.activeElement === first) {
e.preventDefault();
last.focus();
} else if (!e.shiftKey && doc.activeElement === last) {
e.preventDefault();
first.focus();
}
}
});
if (!window.NS) window.NS = {};
window.NS.openModal = openModal;
window.NS.closeModal = closeModal;
})();
(function(){
'use strict';
var stack = document.querySelector('.fab-stack');
var btn = document.querySelector('[data-fab-top]');
var prog = document.querySelector('[data-fab-prog]');
if (!stack || !btn || !prog) return;
var CIRC = 2 * Math.PI * 21;
var reduce = window.NS && window.NS.reduce;
btn.addEventListener('click', function(){
window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
});
var scrollRaf = 0;
var scrollTimer = 0;
function onScroll(){
if (scrollRaf) return;
scrollRaf = window.requestAnimationFrame(function(){
scrollRaf = 0;
stack.classList.add('is-scrolling');
if (scrollTimer) clearTimeout(scrollTimer);
scrollTimer = setTimeout(function(){
stack.classList.remove('is-scrolling');
}, 1200);
});
}
window.addEventListener('scroll', onScroll, { passive: true });
if (!('IntersectionObserver' in window)) {
btn.classList.add('is-visible');
return;
}
var footerEl = document.querySelector('[data-ft-diagram]') || document.querySelector('footer.ft .ft-body');
if (footerEl) {
var footerIo = new IntersectionObserver(function(entries){
entries.forEach(function(e){
stack.classList.toggle('is-in-footer', e.isIntersecting);
});
}, { rootMargin: '0px 0px -10% 0px', threshold: 0 });
footerIo.observe(footerEl);
}
var submitEl = document.querySelector('.ft-submit');
if (submitEl) {
var submitIo = new IntersectionObserver(function(entries){
entries.forEach(function(e){
stack.classList.toggle('is-near-submit', e.isIntersecting);
});
}, { rootMargin: '0px 0px 24px 0px', threshold: 0.1 });
submitIo.observe(submitEl);
}
var deferInit = (window.NS && window.NS.whenIdle) ? window.NS.whenIdle : function(fn){ setTimeout(fn, 120); };
deferInit(function(){
var wrap = document.createElement('div');
wrap.className = 'fab-sentinels';
wrap.setAttribute('aria-hidden', 'true');
var COUNT = 10;
var sentinels = [];
for (var i = 0; i <= COUNT; i++) {
var s = document.createElement('span');
s.className = 'fab-sentinel';
s.setAttribute('data-pct', String(i / COUNT));
wrap.appendChild(s);
sentinels.push(s);
}
document.body.appendChild(wrap);
var lastDocH = 0;
var lastWinH = 0;
function layoutSentinels(force) {
var docH = document.documentElement.scrollHeight;
var winH = window.innerHeight;
if (!force && docH === lastDocH && winH === lastWinH) return;
lastDocH = docH;
lastWinH = winH;
var maxScroll = Math.max(1, docH - winH);
var tops = sentinels.map(function(_, i){
if (i === 0) return Math.min(docH - 2, Math.round(winH * 0.96));
return Math.min(docH - 2, Math.round((i / COUNT) * maxScroll + winH * 0.85));
});
for (var j = 0; j < sentinels.length; j++) {
sentinels[j].style.top = tops[j] + 'px';
}
}
var passed = {};
function updateRing() {
var maxPct = 0;
for (var i = 1; i <= COUNT; i++) {
if (passed[i]) maxPct = i / COUNT;
}
var offset = CIRC * (1 - maxPct);
prog.style.strokeDashoffset = String(offset.toFixed(2));
btn.classList.toggle('is-visible', !!passed[0]);
}
var io = new IntersectionObserver(function(entries){
entries.forEach(function(e){
var idx = sentinels.indexOf(e.target);
if (idx < 0) return;
var isAboveOrIn = e.isIntersecting || e.boundingClientRect.top < 0;
if (idx === 0) {
passed[0] = !e.isIntersecting && e.boundingClientRect.top < 0;
} else {
passed[idx] = isAboveOrIn;
}
});
updateRing();
}, { threshold: 0 });
window.requestAnimationFrame(function(){
layoutSentinels(true);
sentinels.forEach(function(s){ io.observe(s); });
});
var resizeRaf = 0;
window.addEventListener('resize', function(){
if (resizeRaf) return;
resizeRaf = window.requestAnimationFrame(function(){
resizeRaf = 0;
layoutSentinels(false);
});
}, { passive: true });
});
})();