(function () {
'use strict';
function initPages() {
var doc = document;
var reduce = (window.NS && window.NS.reduce) ||
(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
function norm(str) {
return String(str || '').toLowerCase().replace(/\s+/g, ' ').trim();
}
function ensureRevealed(el) {
if (!el) return;
if (el.hasAttribute('data-reveal')) el.classList.add('is-in');
var kids = el.querySelectorAll('[data-reveal]:not(.is-in)');
for (var i = 0; i < kids.length; i++) kids[i].classList.add('is-in');
}
var ojHero = doc.querySelector('[data-oj-hero]');
if (ojHero && !reduce) {
var ojArt = ojHero.querySelector('[data-oj-art]');
var ojBurst = ojHero.querySelector('[data-oj-burst]');
var ojReplay = ojHero.querySelector('[data-oj-replay]');
var ojSettleTimer = 0;
function playOjSeq() {
clearTimeout(ojSettleTimer);
ojHero.classList.remove('is-settled');
ojHero.classList.remove('is-play');
void ojHero.offsetWidth;
ojHero.classList.add('is-play');
ojSettleTimer = setTimeout(function () {
ojHero.classList.add('is-settled');
}, 4900);
}
playOjSeq();
if (ojReplay) {
ojReplay.addEventListener('click', function (ev) {
ev.stopPropagation();
playOjSeq();
});
}
var isDesktopOj = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
if (isDesktopOj && ojArt) {
ojHero.addEventListener('pointermove', function (ev) {
var rc = ojHero.getBoundingClientRect();
if (rc.width <= 0 || rc.height <= 0) return;
var px = (ev.clientX - rc.left) / rc.width - 0.5;
var py = (ev.clientY - rc.top) / rc.height - 0.5;
ojArt.style.transform = 'translate3d(' + (px * -10).toFixed(1) + 'px,' + (py * -6).toFixed(1) + 'px,0)';
}, { passive: true });
ojHero.addEventListener('pointerleave', function () {
ojArt.style.transform = 'translate3d(0,0,0)';
}, { passive: true });
}
if (ojBurst) {
ojHero.addEventListener('pointerdown', function (ev) {
if (ev.target && ev.target.closest && ev.target.closest('a, button')) return;
var rc = ojHero.getBoundingClientRect();
var cx = ev.clientX - rc.left;
var cy = ev.clientY - rc.top;
for (var sp = 0; sp < 10; sp++) {
var dot = doc.createElement('span');
dot.className = 'oj-spark-dot';
var ang = (Math.PI * 2 * sp) / 10 + (Math.random() - 0.5) * 0.35;
var dist = 28 + Math.random() * 54;
dot.style.left = cx + 'px';
dot.style.top = cy + 'px';
dot.style.setProperty('--dx', (Math.cos(ang) * dist).toFixed(1) + 'px');
dot.style.setProperty('--dy', (Math.sin(ang) * dist - 18).toFixed(1) + 'px');
ojBurst.appendChild(dot);
(function (el) {
setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 1000);
})(dot);
}
}, { passive: true });
}
}
var ojRoad = doc.querySelector('[data-oj-road]');
if (ojRoad) {
var ojSvg = ojRoad.querySelector('.oj-road__svg');
var ojTrack = ojRoad.querySelector('[data-oj-track]');
var ojTrail = ojRoad.querySelector('[data-oj-trail]');
var ojOrb = ojRoad.querySelector('[data-oj-orb]');
var ojOrbHalo = ojRoad.querySelector('[data-oj-orb-halo]');
var ojSteps = [].slice.call(ojRoad.querySelectorAll('[data-oj-step]'));
var ojBadges = ojSteps.map(function (st) { return st.querySelector('[data-oj-badge]') || st; });
var ojTotalLen = 0;
var ojBadgeAtLen = [];
var ojFirstMidY = 0;
var ojLastMidY = 1;
var ojRaf = 0;
var buildRoadGeometry = function () {
if (!ojSvg || !ojTrack || !ojTrail || ojSteps.length < 2) return;
var W = ojRoad.clientWidth;
var H = ojRoad.clientHeight;
if (W <= 0 || H <= 0) return;
ojSvg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
var roadRect = ojRoad.getBoundingClientRect();
var isMob = W < 680;
var b0Rect = ojBadges[0].getBoundingClientRect();
var b1Rect = ojBadges[1].getBoundingClientRect();
var xL = b0Rect.width > 0 ? (b0Rect.left - roadRect.left + b0Rect.width * 0.5) : (isMob ? 22 : 28);
var xR = b1Rect.width > 0 ? (b1Rect.left - roadRect.left + b1Rect.width * 0.5) : (W - (isMob ? 22 : 28));
if (xR <= xL + 40) {
xL = isMob ? 22 : 28;
xR = Math.max(xL + 60, W - xL);
}
var maxR = isMob
? Math.min(68, (xR - xL - 36) * 0.5)
: Math.min(145, (xR - xL - 80) * 0.5);
maxR = Math.max(22, maxR);
var rows = ojSteps.map(function (st, idx) {
var yTop = st.offsetTop;
var h = st.offsetHeight;
var yBot = yTop + h;
var yMid = yTop + h * 0.5;
var R = Math.max(20, Math.min(h * 0.5, maxR));
var isLeft = (idx % 2 === 0);
return {
yTop: yTop,
yBot: yBot,
yMid: yMid,
R: R,
isLeft: isLeft,
xEdge: isLeft ? xL : xR,
xTurn: isLeft ? (xL + R) : (xR - R),
sweep: isLeft ? 0 : 1
};
});
ojFirstMidY = rows[0].yMid;
ojLastMidY = rows[rows.length - 1].yMid;
var d = [];
var cum = 0;
ojBadgeAtLen = new Array(rows.length);
var r0 = rows[0];
ojBadgeAtLen[0] = 0;
d.push('M ' + r0.xEdge.toFixed(2) + ' ' + r0.yMid.toFixed(2));
var seg0 = (r0.yBot - r0.R) - r0.yMid;
if (seg0 > 0.5) {
d.push('L ' + r0.xEdge.toFixed(2) + ' ' + (r0.yBot - r0.R).toFixed(2));
cum += seg0;
}
d.push('A ' + r0.R.toFixed(2) + ' ' + r0.R.toFixed(2) + ' 0 0 0 ' + r0.xTurn.toFixed(2) + ' ' + r0.yBot.toFixed(2));
cum += 0.5 * Math.PI * r0.R;
for (var i = 1; i < rows.length; i++) {
var prev = rows[i - 1];
var cur = rows[i];
d.push('L ' + cur.xTurn.toFixed(2) + ' ' + cur.yTop.toFixed(2));
cum += Math.abs(cur.xTurn - prev.xTurn);
d.push('A ' + cur.R.toFixed(2) + ' ' + cur.R.toFixed(2) + ' 0 0 ' + cur.sweep + ' ' + cur.xEdge.toFixed(2) + ' ' + (cur.yTop + cur.R).toFixed(2));
cum += 0.5 * Math.PI * cur.R;
var toMid = cur.yMid - (cur.yTop + cur.R);
if (toMid > 0.5) {
d.push('L ' + cur.xEdge.toFixed(2) + ' ' + cur.yMid.toFixed(2));
cum += toMid;
}
ojBadgeAtLen[i] = cum;
if (i < rows.length - 1) {
var fromMid = (cur.yBot - cur.R) - cur.yMid;
if (fromMid > 0.5) {
d.push('L ' + cur.xEdge.toFixed(2) + ' ' + (cur.yBot - cur.R).toFixed(2));
cum += fromMid;
}
d.push('A ' + cur.R.toFixed(2) + ' ' + cur.R.toFixed(2) + ' 0 0 ' + cur.sweep + ' ' + cur.xTurn.toFixed(2) + ' ' + cur.yBot.toFixed(2));
cum += 0.5 * Math.PI * cur.R;
}
}
var pathStr = d.join(' ');
ojTrack.setAttribute('d', pathStr);
ojTrail.setAttribute('d', pathStr);
try {
ojTotalLen = ojTrail.getTotalLength();
} catch (err) {
ojTotalLen = cum;
}
if (ojTotalLen > 0 && cum > 0) {
var scale = ojTotalLen / cum;
for (var k = 0; k < ojBadgeAtLen.length; k++) {
ojBadgeAtLen[k] *= scale;
}
}
ojTrail.style.strokeDasharray = ojTotalLen.toFixed(2);
};
var updateRoadScroll = function () {
ojRaf = 0;
if (!ojTrail || ojTotalLen <= 0) return;
if (reduce) {
ojTrail.style.strokeDashoffset = '0';
if (ojOrb) ojOrb.setAttribute('opacity', '0');
if (ojOrbHalo) ojOrbHalo.setAttribute('opacity', '0');
ojSteps.forEach(function (st) { st.classList.add('is-lit'); });
return;
}
var vh = window.innerHeight || doc.documentElement.clientHeight || 800;
var roadRect = ojRoad.getBoundingClientRect();
var triggerY = vh * 0.68;
var firstScreenY = roadRect.top + ojFirstMidY;
var lastScreenY = roadRect.top + ojLastMidY;
var span = Math.max(1, lastScreenY - firstScreenY);
var rawProg = (triggerY - firstScreenY) / span;
if (lastScreenY <= vh * 0.72 && (vh + (window.pageYOffset || doc.documentElement.scrollTop || 0)) >= (doc.documentElement.scrollHeight - 48)) {
rawProg = 1;
}
var prog = Math.max(0, Math.min(1, rawProg));
var drawnLen = prog * ojTotalLen;
ojTrail.style.strokeDashoffset = (ojTotalLen - drawnLen).toFixed(2);
if (ojOrb && ojOrbHalo) {
if (prog > 0.004) {
try {
var pt = ojTrail.getPointAtLength(drawnLen);
var px = pt.x.toFixed(1);
var py = pt.y.toFixed(1);
ojOrb.setAttribute('cx', px);
ojOrb.setAttribute('cy', py);
ojOrbHalo.setAttribute('cx', px);
ojOrbHalo.setAttribute('cy', py);
ojOrb.setAttribute('opacity', '1');
ojOrbHalo.setAttribute('opacity', '1');
} catch (e) {}
} else {
ojOrb.setAttribute('opacity', '0');
ojOrbHalo.setAttribute('opacity', '0');
}
}
for (var i = 0; i < ojSteps.length; i++) {
var lit = (i === 0 && roadRect.top < vh * 0.86) || (drawnLen >= (ojBadgeAtLen[i] || 0) - 16) || prog >= 0.992;
ojSteps[i].classList.toggle('is-lit', lit);
}
};
var queueRoadScroll = function () {
if (!ojRaf) ojRaf = requestAnimationFrame(updateRoadScroll);
};
var rebuildAndSync = function () {
buildRoadGeometry();
updateRoadScroll();
};
rebuildAndSync();
window.addEventListener('scroll', queueRoadScroll, { passive: true });
window.addEventListener('load', rebuildAndSync);
if (typeof ResizeObserver !== 'undefined') {
var ro = new ResizeObserver(function () { rebuildAndSync(); });
ro.observe(ojRoad);
} else {
window.addEventListener('resize', rebuildAndSync, { passive: true });
}
if (doc.fonts && doc.fonts.ready) {
doc.fonts.ready.then(rebuildAndSync);
}
}
var ojRings = doc.querySelector('[data-oj-rings]');
if (ojRings) {
if (reduce || typeof IntersectionObserver === 'undefined') {
ojRings.classList.add('is-drawn');
} else {
var ringIo = new IntersectionObserver(function (entries) {
entries.forEach(function (entry) {
if (entry.isIntersecting) {
ojRings.classList.add('is-drawn');
ringIo.disconnect();
}
});
}, { threshold: 0.18 });
ringIo.observe(ojRings);
}
}
var flowRoot = doc.querySelector('[data-flow-root]');
if (flowRoot) {
var flowBtns = [].slice.call(flowRoot.querySelectorAll('[data-flow-filter]'));
var flowCards = [].slice.call(flowRoot.querySelectorAll('[data-flow-step]'));
flowBtns.forEach(function (btn) {
btn.addEventListener('click', function () {
var phase = btn.getAttribute('data-flow-filter') || 'all';
flowBtns.forEach(function (b) {
var active = b === btn;
b.classList.toggle('is-active', active);
b.setAttribute('aria-pressed', active ? 'true' : 'false');
});
flowCards.forEach(function (card) {
var cardPhase = card.getAttribute('data-phase') || '';
var show = (phase === 'all') || (cardPhase === phase);
card.hidden = !show;
if (show) ensureRevealed(card);
});
});
});
}
var insHub = doc.querySelector('[data-insights-hub]');
if (insHub) {
var insSearch = insHub.querySelector('[data-ins-search]');
var insClear = insHub.querySelector('[data-ins-clear]');
var insCatBtns = [].slice.call(insHub.querySelectorAll('[data-ins-cat]'));
var insCards = [].slice.call(insHub.querySelectorAll('[data-insight-card]'));
var insCount = insHub.querySelector('[data-ins-count]');
var insEmpty = insHub.querySelector('[data-ins-empty]');
var insReset = insHub.querySelector('[data-ins-reset]');
var activeInsCat = 'all';
var applyInsFilter = function () {
var q = insSearch ? norm(insSearch.value) : '';
var tokens = q ? q.split(' ') : [];
if (insClear) insClear.hidden = !q;
var shown = 0;
insCards.forEach(function (card) {
var cat = card.getAttribute('data-category') || '';
var hay = norm(card.getAttribute('data-search-text') || card.textContent);
var catOk = (activeInsCat === 'all') || (cat === activeInsCat);
var qOk = true;
for (var i = 0; i < tokens.length; i++) {
if (hay.indexOf(tokens[i]) === -1) {
qOk = false;
break;
}
}
var vis = catOk && qOk;
card.hidden = !vis;
if (vis) {
shown++;
ensureRevealed(card);
}
});
if (insCount) {
insCount.textContent = 'Showing ' + shown + ' of ' + insCards.length + ' insights';
}
if (insEmpty) {
insEmpty.hidden = shown > 0;
}
};
if (insSearch) {
insSearch.addEventListener('input', applyInsFilter);
}
if (insClear && insSearch) {
insClear.addEventListener('click', function () {
insSearch.value = '';
applyInsFilter();
insSearch.focus();
});
}
insCatBtns.forEach(function (btn) {
btn.addEventListener('click', function () {
activeInsCat = btn.getAttribute('data-ins-cat') || 'all';
insCatBtns.forEach(function (b) {
var act = b === btn;
b.classList.toggle('is-active', act);
b.setAttribute('aria-pressed', act ? 'true' : 'false');
});
applyInsFilter();
});
});
if (insReset) {
insReset.addEventListener('click', function () {
activeInsCat = 'all';
if (insSearch) insSearch.value = '';
insCatBtns.forEach(function (b) {
var act = (b.getAttribute('data-ins-cat') === 'all');
b.classList.toggle('is-active', act);
b.setAttribute('aria-pressed', act ? 'true' : 'false');
});
applyInsFilter();
if (insSearch) insSearch.focus();
});
}
}
var faqRoot = doc.querySelector('[data-support-faqs]');
if (faqRoot) {
var faqSearch = faqRoot.querySelector('[data-faq-search]');
var faqClear = faqRoot.querySelector('[data-faq-clear]');
var faqTabs = [].slice.call(faqRoot.querySelectorAll('[data-faq-tab]'));
var faqItems = [].slice.call(faqRoot.querySelectorAll('[data-faq-item]'));
var faqExpandBtn = faqRoot.querySelector('[data-faq-expand-all]');
var faqCount = faqRoot.querySelector('[data-faq-count]');
var faqEmpty = faqRoot.querySelector('[data-faq-empty]');
var faqReset = faqRoot.querySelector('[data-faq-reset]');
var activeFaqCat = 'all';
var cancelSupEnd = function (panel) {
if (panel && panel._faqOnEnd) {
panel.removeEventListener('transitionend', panel._faqOnEnd);
panel._faqOnEnd = null;
}
};
var setFaqOpen = function (item, open, animate) {
if (!item) return;
if (window.NS && window.NS.toggleFaqItem) {
window.NS.toggleFaqItem(item, open, Boolean(animate));
return;
}
var btn = item.querySelector('.faq-trigger');
var panel = item.querySelector('.faq-panel');
var inner = panel ? panel.querySelector('.faq-panel__inner') : null;
cancelSupEnd(panel);
var shouldAnim = Boolean(animate) && !reduce && Boolean(panel && inner) && !item.hidden;
if (!shouldAnim) {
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
cancelSupEnd(panel);
if (item.classList.contains('is-open')) panel.style.height = 'auto';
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
cancelSupEnd(panel);
if (!item.classList.contains('is-open')) panel.setAttribute('inert', '');
};
panel.addEventListener('transitionend', panel._faqOnEnd);
}
}
};
var syncExpandBtnLabel = function () {
if (!faqExpandBtn) return;
var visItems = faqItems.filter(function (it) { return !it.hidden; });
var allOpen = visItems.length > 0 && visItems.every(function (it) { return it.classList.contains('is-open'); });
faqExpandBtn.setAttribute('data-all-open', allOpen ? '1' : '0');
faqExpandBtn.setAttribute('aria-pressed', allOpen ? 'true' : 'false');
var lbl = faqExpandBtn.querySelector('[data-expand-label]');
if (lbl) lbl.textContent = allOpen ? 'Collapse All' : 'Expand All';
else faqExpandBtn.textContent = allOpen ? 'Collapse All' : 'Expand All';
};
faqItems.forEach(function (item) {
setFaqOpen(item, item.classList.contains('is-open'), false);
});
faqItems.forEach(function (item) {
var btn = item.querySelector('.faq-trigger');
if (!btn) return;
btn.addEventListener('click', function () {
setFaqOpen(item, !item.classList.contains('is-open'), true);
if (window.NS && window.NS.spawnFaqBubbles) window.NS.spawnFaqBubbles(btn);
syncExpandBtnLabel();
});
btn.addEventListener('keydown', function (e) {
if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' && e.key !== 'Home' && e.key !== 'End') return;
var visBtns = faqItems
.filter(function (it) { return !it.hidden; })
.map(function (it) { return it.querySelector('.faq-trigger'); })
.filter(Boolean);
if (!visBtns.length) return;
var curIdx = visBtns.indexOf(btn);
var nextIdx = 0;
if (e.key === 'ArrowDown') nextIdx = (curIdx + 1) % visBtns.length;
else if (e.key === 'ArrowUp') nextIdx = (curIdx - 1 + visBtns.length) % visBtns.length;
else if (e.key === 'Home') nextIdx = 0;
else if (e.key === 'End') nextIdx = visBtns.length - 1;
e.preventDefault();
visBtns[nextIdx].focus();
});
});
var applyFaqFilter = function () {
var q = faqSearch ? norm(faqSearch.value) : '';
var tokens = q ? q.split(' ') : [];
if (faqClear) faqClear.hidden = !q;
var shown = 0;
var visList = [];
faqItems.forEach(function (item) {
var cat = item.getAttribute('data-faq-cat') || '';
var hay = norm(item.getAttribute('data-search-text') || item.textContent);
var catOk = (activeFaqCat === 'all') || (cat === activeFaqCat);
var qOk = true;
for (var i = 0; i < tokens.length; i++) {
if (hay.indexOf(tokens[i]) === -1) {
qOk = false;
break;
}
}
var vis = catOk && qOk;
item.hidden = !vis;
if (vis) {
shown++;
visList.push(item);
}
});
if (q && visList.length > 0 && visList.length <= 5) {
visList.forEach(function (it) { setFaqOpen(it, true, false); });
} else if (!q && visList.length > 0 && !visList.some(function (it) { return it.classList.contains('is-open'); })) {
setFaqOpen(visList[0], true, false);
}
if (faqCount) {
faqCount.textContent = 'Showing ' + shown + ' of ' + faqItems.length + ' FAQs';
}
if (faqEmpty) {
faqEmpty.hidden = shown > 0;
}
syncExpandBtnLabel();
};
if (faqSearch) {
faqSearch.addEventListener('input', applyFaqFilter);
}
if (faqClear && faqSearch) {
faqClear.addEventListener('click', function () {
faqSearch.value = '';
applyFaqFilter();
faqSearch.focus();
});
}
faqTabs.forEach(function (tab) {
tab.addEventListener('click', function () {
activeFaqCat = tab.getAttribute('data-faq-tab') || 'all';
faqTabs.forEach(function (t) {
var act = t === tab;
t.classList.toggle('is-active', act);
t.setAttribute('aria-pressed', act ? 'true' : 'false');
});
applyFaqFilter();
});
});
if (faqExpandBtn) {
faqExpandBtn.addEventListener('click', function () {
var willOpen = faqExpandBtn.getAttribute('data-all-open') !== '1';
faqItems.forEach(function (it) {
if (!it.hidden) setFaqOpen(it, willOpen, true);
});
syncExpandBtnLabel();
});
}
if (faqReset) {
faqReset.addEventListener('click', function () {
activeFaqCat = 'all';
if (faqSearch) faqSearch.value = '';
faqTabs.forEach(function (t) {
var act = (t.getAttribute('data-faq-tab') === 'all');
t.classList.toggle('is-active', act);
t.setAttribute('aria-pressed', act ? 'true' : 'false');
});
faqItems.forEach(function (it, idx) { setFaqOpen(it, idx === 0, false); });
applyFaqFilter();
if (faqSearch) faqSearch.focus();
});
}
syncExpandBtnLabel();
}
var testiHub = doc.querySelector('[data-testi-hub]');
if (testiHub) {
var testiSearch = testiHub.querySelector('[data-testi-search]');
var testiClear = testiHub.querySelector('[data-testi-clear]');
var testiTags = [].slice.call(testiHub.querySelectorAll('[data-testi-tag]'));
var testiCards = [].slice.call(testiHub.querySelectorAll('[data-testi-card]'));
var testiCount = testiHub.querySelector('[data-testi-count]');
var testiEmpty = testiHub.querySelector('[data-testi-empty]');
var testiReset = testiHub.querySelector('[data-testi-reset]');
var activeTag = 'all';
testiHub.querySelectorAll('[data-story-toggle]').forEach(function (btn) {
btn.addEventListener('click', function () {
var card = btn.closest('[data-testi-card]');
if (!card) return;
var clamped = card.classList.toggle('is-clamped');
var expanded = !clamped;
btn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
btn.textContent = expanded ? 'Show less' : 'Read full story';
});
});
var applyTestiFilter = function () {
var q = testiSearch ? norm(testiSearch.value) : '';
var tokens = q ? q.split(' ') : [];
if (testiClear) testiClear.hidden = !q;
var shown = 0;
testiCards.forEach(function (card) {
var tags = ' ' + (card.getAttribute('data-tags') || '') + ' ';
var hay = norm(card.getAttribute('data-search-text') || card.textContent);
var tagOk = (activeTag === 'all') || (tags.indexOf(' ' + activeTag + ' ') !== -1);
var qOk = true;
for (var i = 0; i < tokens.length; i++) {
if (hay.indexOf(tokens[i]) === -1) {
qOk = false;
break;
}
}
var vis = tagOk && qOk;
card.hidden = !vis;
if (vis) {
shown++;
ensureRevealed(card);
}
});
if (testiCount) {
testiCount.textContent = 'Showing ' + shown + ' of ' + testiCards.length + ' investor stories';
}
if (testiEmpty) {
testiEmpty.hidden = shown > 0;
}
};
if (testiSearch) testiSearch.addEventListener('input', applyTestiFilter);
if (testiClear && testiSearch) {
testiClear.addEventListener('click', function () {
testiSearch.value = '';
applyTestiFilter();
testiSearch.focus();
});
}
testiTags.forEach(function (btn) {
btn.addEventListener('click', function () {
activeTag = btn.getAttribute('data-testi-tag') || 'all';
testiTags.forEach(function (b) {
var act = b === btn;
b.classList.toggle('is-active', act);
b.setAttribute('aria-pressed', act ? 'true' : 'false');
});
applyTestiFilter();
});
});
if (testiReset) {
testiReset.addEventListener('click', function () {
activeTag = 'all';
if (testiSearch) testiSearch.value = '';
testiTags.forEach(function (b) {
var act = (b.getAttribute('data-testi-tag') === 'all');
b.classList.toggle('is-active', act);
b.setAttribute('aria-pressed', act ? 'true' : 'false');
});
applyTestiFilter();
if (testiSearch) testiSearch.focus();
});
}
}
var tocNav = doc.querySelector('[data-toc-nav]');
if (tocNav) {
var tocLinks = [].slice.call(tocNav.querySelectorAll('a[href^="#"]'));
var tocTargets = [];
tocLinks.forEach(function (link) {
var id = (link.getAttribute('href') || '').slice(1);
var el = id ? doc.getElementById(id) : null;
if (el) tocTargets.push({ link: link, el: el });
});
if (tocTargets.length) {
var tocRaf = 0;
var updateToc = function () {
tocRaf = 0;
var threshold = 136;
var activeIdx = 0;
for (var i = 0; i < tocTargets.length; i++) {
var top = tocTargets[i].el.getBoundingClientRect().top;
if (top <= threshold) activeIdx = i;
}
for (var j = 0; j < tocTargets.length; j++) {
var isAct = j === activeIdx;
tocTargets[j].link.classList.toggle('is-active', isAct);
if (isAct) tocTargets[j].link.setAttribute('aria-current', 'location');
else tocTargets[j].link.removeAttribute('aria-current');
}
};
var queueToc = function () {
if (!tocRaf) tocRaf = requestAnimationFrame(updateToc);
};
window.addEventListener('scroll', queueToc, { passive: true });
window.addEventListener('resize', queueToc, { passive: true });
queueToc();
}
}
var copyBtns = [].slice.call(doc.querySelectorAll('[data-copy-link]'));
copyBtns.forEach(function (btn) {
var toast = btn.parentNode ? btn.parentNode.querySelector('[data-copy-toast]') : null;
var labelEl = btn.querySelector('[data-copy-label]');
var origLabel = labelEl ? labelEl.textContent : 'Copy Link';
var copyTimer = 0;
var showCopied = function () {
btn.classList.add('is-copied');
if (labelEl) labelEl.textContent = 'Link copied!';
if (toast) toast.textContent = 'Link copied to clipboard!';
clearTimeout(copyTimer);
copyTimer = setTimeout(function () {
btn.classList.remove('is-copied');
if (labelEl) labelEl.textContent = origLabel;
if (toast) toast.textContent = '';
}, 2800);
};
btn.addEventListener('click', function () {
var url = window.location ? window.location.href : '';
if (navigator.clipboard && navigator.clipboard.writeText) {
navigator.clipboard.writeText(url).then(showCopied).catch(function () {
fallbackCopy(url, showCopied);
});
} else {
fallbackCopy(url, showCopied);
}
});
});
function fallbackCopy(text, cb) {
try {
var ta = doc.createElement('textarea');
ta.value = text;
ta.setAttribute('readonly', '');
ta.style.position = 'fixed';
ta.style.opacity = '0';
doc.body.appendChild(ta);
ta.select();
doc.execCommand('copy');
doc.body.removeChild(ta);
if (cb) cb();
} catch (err) {
if (cb) cb();
}
}
}
if (document.readyState === 'loading') {
document.addEventListener('DOMContentLoaded', initPages);
} else {
initPages();
}
})();