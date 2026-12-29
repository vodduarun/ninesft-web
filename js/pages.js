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
var journeyTl = doc.querySelector('[data-journey-tl]');
if (journeyTl) {
var tlItems = [].slice.call(journeyTl.querySelectorAll('[data-tl-item]'));
var tlNodes = tlItems.map(function (it) { return it.querySelector('.pg-tl__node') || it; });
if (reduce) {
journeyTl.style.setProperty('--tl-progress', '1');
tlItems.forEach(function (it) { it.classList.add('is-lit'); });
} else if (tlItems.length) {
var tlRaf = 0;
var updateTimeline = function () {
tlRaf = 0;
var vh = window.innerHeight || doc.documentElement.clientHeight || 800;
var triggerY = vh * 0.65;
var tlRect = journeyTl.getBoundingClientRect();
var nodeCenters = tlNodes.map(function (n) {
var r = n.getBoundingClientRect();
return r.top + r.height * 0.5;
});
var firstY = nodeCenters[0];
var lastY = nodeCenters[nodeCenters.length - 1];
var span = Math.max(1, lastY - firstY);
var rawProg = (triggerY - firstY) / span;
if (tlRect.bottom <= vh * 0.88 && (window.innerHeight + window.pageYOffset) >= (doc.documentElement.scrollHeight - 40)) {
rawProg = 1;
}
var prog = Math.max(0, Math.min(1, rawProg));
journeyTl.style.setProperty('--tl-progress', prog.toFixed(4));
for (var i = 0; i < tlItems.length; i++) {
var lit = (i === 0 && tlRect.top < vh * 0.82) || (nodeCenters[i] <= triggerY + 14) || prog >= 0.99;
tlItems[i].classList.toggle('is-lit', lit);
}
};
var queueTl = function () {
if (!tlRaf) tlRaf = requestAnimationFrame(updateTimeline);
};
window.addEventListener('scroll', queueTl, { passive: true });
window.addEventListener('resize', queueTl, { passive: true });
queueTl();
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
var setFaqOpen = function (item, open) {
var btn = item.querySelector('.faq-trigger');
var panel = item.querySelector('.faq-panel');
item.classList.toggle('is-open', open);
if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
if (panel) {
if (open) panel.removeAttribute('inert');
else panel.setAttribute('inert', '');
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
setFaqOpen(item, item.classList.contains('is-open'));
});
faqItems.forEach(function (item) {
var btn = item.querySelector('.faq-trigger');
if (!btn) return;
btn.addEventListener('click', function () {
setFaqOpen(item, !item.classList.contains('is-open'));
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
visList.forEach(function (it) { setFaqOpen(it, true); });
} else if (!q && visList.length > 0 && !visList.some(function (it) { return it.classList.contains('is-open'); })) {
setFaqOpen(visList[0], true);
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
if (!it.hidden) setFaqOpen(it, willOpen);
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
faqItems.forEach(function (it, idx) { setFaqOpen(it, idx === 0); });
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