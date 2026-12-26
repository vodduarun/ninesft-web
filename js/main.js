(function(){
'use strict';
var doc=document, reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
if(doc.documentElement.classList.contains('no-js')) doc.documentElement.classList.remove('no-js');
var NS=window.NS={reduce:reduce};
function whenIdle(fn){
if('requestIdleCallback' in window){requestIdleCallback(fn,{timeout:350});}
else{requestAnimationFrame(function(){setTimeout(fn,0);});}
}
NS.whenIdle=whenIdle;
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
var h=window.innerHeight||doc.documentElement.clientHeight||800;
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
var track=root.querySelector('[data-track]'),slides=[].slice.call(track.children);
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
return {go:go};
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
doc.body.style.overflow='hidden';
requestAnimationFrame(function(){
requestAnimationFrame(function(){
drawer.classList.add('is-open');
var cb=panel.querySelector('.hdr-drawer__close');
if(cb) cb.focus();
});
});
}
function closeDrawer(restoreFocus){
if(!isOpen) return;
isOpen=false;
drawer.classList.remove('is-open');
openBtn.setAttribute('aria-expanded','false');
doc.body.style.overflow='';
var delay=(window.NS && window.NS.reduce) ? 0 : 340;
clearTimeout(hideTimer);
hideTimer=setTimeout(function(){
if(!isOpen) drawer.hidden=true;
},delay);
if(restoreFocus && lastFocus && typeof lastFocus.focus==='function'){
lastFocus.focus();
}
}
openBtn.addEventListener('click',openDrawer);
closeEls.forEach(function(el){el.addEventListener('click',function(){closeDrawer(true);});});
links.forEach(function(el){el.addEventListener('click',function(){closeDrawer(false);});});
doc.addEventListener('keydown',function(e){
if(!isOpen) return;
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
var deferFn=(window.NS && window.NS.whenIdle) ? window.NS.whenIdle : function(fn){setTimeout(fn,1);};
deferFn(function(){
var navLinks=[].slice.call(doc.querySelectorAll('.hdr__link[href^="#"], .hdr-drawer__link[href^="#"]'));
var map={};
navLinks.forEach(function(a){
var id=a.getAttribute('href').slice(1);
if(!id) return;
(map[id]=map[id]||[]).push(a);
});
if('IntersectionObserver' in window){
var secIds=['top'].concat(Object.keys(map)).filter(function(id,i,arr){return arr.indexOf(id)===i && !!doc.getElementById(id);});
if(secIds.length){
var activeIO=new IntersectionObserver(function(es){
es.forEach(function(e){
if(!e.isIntersecting) return;
navLinks.forEach(function(a){a.removeAttribute('aria-current');});
if(e.target.id!=='top'){
(map[e.target.id]||[]).forEach(function(a){a.setAttribute('aria-current','true');});
}
});
},{rootMargin:'-30% 0px -55% 0px',threshold:0});
secIds.forEach(function(id){activeIO.observe(doc.getElementById(id));});
}
}
});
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
var root=document.querySelector('[data-opp-carousel]');
var fill=root && root.querySelector('[data-opp-progress]');
if(!root || !fill || (window.NS && window.NS.reduce)) return;
var curEl=root.querySelector('[data-cur]');
var hovered=false, touched=false, visible=false, touchTimer=null;
function syncPause(){
var paused=hovered || touched || !visible || document.hidden;
fill.classList.toggle('is-paused', paused);
}
var restartRaf=0;
function restartBar(){
fill.classList.remove('is-running');
cancelAnimationFrame(restartRaf);
if(visible && !document.hidden){
restartRaf=requestAnimationFrame(function(){
restartRaf=requestAnimationFrame(function(){
fill.classList.add('is-running');
syncPause();
});
});
}else{
syncPause();
}
}
if(curEl && 'MutationObserver' in window){
new MutationObserver(restartBar).observe(curEl,{childList:true,characterData:true,subtree:true});
}
root.addEventListener('mouseenter',function(){hovered=true;syncPause();});
root.addEventListener('mouseleave',function(){hovered=false;syncPause();});
root.addEventListener('focusin',function(){hovered=true;syncPause();});
root.addEventListener('focusout',function(){hovered=false;syncPause();});
root.addEventListener('touchstart',function(){touched=true;clearTimeout(touchTimer);syncPause();},{passive:true});
root.addEventListener('touchend',function(){touchTimer=setTimeout(function(){touched=false;syncPause();},4000);},{passive:true});
root.querySelectorAll('[data-prev],[data-next]').forEach(function(btn){
btn.addEventListener('click',restartBar);
});
document.addEventListener('visibilitychange',syncPause);
if('IntersectionObserver' in window){
new IntersectionObserver(function(es){
visible=es[0].isIntersecting;
if(visible && !fill.classList.contains('is-running')) restartBar();
else syncPause();
},{threshold:.25}).observe(root);
}else{
visible=true;restartBar();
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
fitLine();
if (reduce) {
steps.forEach(function(s){ s.classList.add('is-lit'); });
timeline.classList.add('is-complete');
timeline.style.setProperty('--ben-progress', '1');
timeline.style.setProperty('--ben-head-y', Math.round(lineH) + 'px');
revealSectionHeader();
if ('ResizeObserver' in window) {
var rroRaf = 0;
new ResizeObserver(function(){
if (rroRaf) return;
rroRaf = window.requestAnimationFrame(function(){ rroRaf = 0; fitLine(); });
}).observe(timeline);
}
return;
}
timeline.classList.add('is-enhanced');
var lit = steps.map(function(){ return false; });
var lastP = -1;
var lastHeadIdx = -1;
var hasProg = false;
var isComp = false;
var isNear = true;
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
if (roRaf) return;
roRaf = window.requestAnimationFrame(function(){
roRaf = 0;
fitLine();
lastP = -1;
update();
});
}).observe(timeline);
}
window.addEventListener('load', function(){
fitLine();
lastP = -1;
update();
}, { once: true });
update();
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
var group = document.querySelector('[data-faq-group]');
if (!group) return;
var items = [].slice.call(group.querySelectorAll('.faq-item'));
var triggers = items.map(function(item){ return item.querySelector('.faq-trigger'); });
function setItem(item, open) {
var btn = item.querySelector('.faq-trigger');
var panel = item.querySelector('.faq-panel');
item.classList.toggle('is-open', open);
btn.setAttribute('aria-expanded', open ? 'true' : 'false');
if (panel) {
if (open) { panel.removeAttribute('inert'); }
else { panel.setAttribute('inert', ''); }
}
}
items.forEach(function(item){
setItem(item, item.classList.contains('is-open'));
});
triggers.forEach(function(btn, idx){
btn.addEventListener('click', function(){
var item = items[idx];
var willOpen = !item.classList.contains('is-open');
items.forEach(function(other){
setItem(other, other === item ? willOpen : false);
});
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
var form = document.getElementById('enquiry-form');
if (!form) return;
var statusLive = document.getElementById('ft-form-status');
var banner = form.querySelector('[data-error-banner]');
var successPanel = form.parentNode.querySelector('[data-success-panel]');
var successHeading = successPanel ? successPanel.querySelector('[data-success-heading]') : null;
var successSummary = successPanel ? successPanel.querySelector('[data-success-summary]') : null;
var resetBtn = successPanel ? successPanel.querySelector('[data-form-reset]') : null;
var fields = {
name: { input: form.querySelector('#ft-name'), err: form.querySelector('#err-name') },
email: { input: form.querySelector('#ft-email'), err: form.querySelector('#err-email') },
whatsapp: { input: form.querySelector('#ft-whatsapp'), err: form.querySelector('#err-whatsapp') },
slot: { input: form.querySelector('#ft-slot'), err: form.querySelector('#err-slot') }
};
var typeErr = form.querySelector('#err-type');
var typeInputs = [].slice.call(form.querySelectorAll('input[name="investmentType"]'));
function setErr(el, errEl, msg) {
if (el) el.setAttribute('aria-invalid', msg ? 'true' : 'false');
if (errEl) {
errEl.textContent = msg || '';
errEl.hidden = !msg;
}
}
function validate() {
var errors = [];
var nameVal = fields.name.input.value.trim();
if (!nameVal) {
setErr(fields.name.input, fields.name.err, 'Please enter your name.');
errors.push(fields.name.input);
} else {
setErr(fields.name.input, fields.name.err, '');
}
var emailVal = fields.email.input.value.trim();
var emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailVal);
if (!emailVal || !emailOk) {
setErr(fields.email.input, fields.email.err, 'Please enter a valid email address.');
errors.push(fields.email.input);
} else {
setErr(fields.email.input, fields.email.err, '');
}
var waVal = fields.whatsapp.input.value.trim();
var waDigits = waVal.replace(/\D/g, '');
var waOk = /^[+]?[0-9\s\-]{10,15}$/.test(waVal) && waDigits.length >= 10 && waDigits.length <= 13;
if (!waVal || !waOk) {
setErr(fields.whatsapp.input, fields.whatsapp.err, 'Please enter a valid 10–13 digit WhatsApp number.');
errors.push(fields.whatsapp.input);
} else {
setErr(fields.whatsapp.input, fields.whatsapp.err, '');
}
var chosenTypes = typeInputs.filter(function(cb){ return cb.checked; }).map(function(cb){ return cb.value; });
if (!chosenTypes.length) {
setErr(null, typeErr, 'Please select at least one investment type.');
errors.push(typeInputs[0]);
} else {
setErr(null, typeErr, '');
}
var slotVal = fields.slot.input.value;
if (!slotVal) {
setErr(fields.slot.input, fields.slot.err, 'Please choose a preferred time slot (IST).');
errors.push(fields.slot.input);
} else {
setErr(fields.slot.input, fields.slot.err, '');
}
return { ok: errors.length === 0, first: errors[0], name: nameVal, types: chosenTypes, slot: slotVal };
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
if (successPanel) {
if (successHeading) successHeading.textContent = 'Thank you, ' + res.name + '!';
if (successSummary) {
successSummary.textContent = 'We have noted your interest in ' + res.types.join(', ') + ' and will reach out on WhatsApp or email during your selected slot: ' + res.slot + ' (IST).';
}
form.hidden = true;
successPanel.hidden = false;
successPanel.focus();
}
if (statusLive) statusLive.textContent = 'Enquiry submitted in demo mode.';
});
if (resetBtn) {
resetBtn.addEventListener('click', function(){
form.reset();
Object.keys(fields).forEach(function(k){ setErr(fields[k].input, fields[k].err, ''); });
setErr(null, typeErr, '');
if (banner) banner.hidden = true;
successPanel.hidden = true;
form.hidden = false;
if (statusLive) statusLive.textContent = 'Form reset.';
fields.name.input.focus();
});
}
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
sentinels.forEach(function(s, i){
if (i === 0) {
s.style.top = Math.min(docH - 2, Math.round(winH * 0.96)) + 'px';
} else {
s.style.top = Math.min(docH - 2, Math.round((i / COUNT) * maxScroll + winH * 0.85)) + 'px';
}
});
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
layoutSentinels(true);
sentinels.forEach(function(s){ io.observe(s); });
if ('ResizeObserver' in window) {
var roRaf = 0;
var ro = new ResizeObserver(function(){
if (roRaf) return;
roRaf = window.requestAnimationFrame(function(){
roRaf = 0;
layoutSentinels(false);
});
});
ro.observe(document.documentElement);
}
var resizeRaf = 0;
window.addEventListener('resize', function(){
if (resizeRaf) return;
resizeRaf = window.requestAnimationFrame(function(){
resizeRaf = 0;
layoutSentinels(false);
});
}, { passive: true });
})();