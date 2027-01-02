(function () {
'use strict';
function fmtLakhsNum(val) {
return Number.isInteger(val) ? String(val) : val.toFixed(1).replace(/\.0$/, '');
}
function initPropertiesHub() {
var phHero = document.querySelector('[data-oj-hero]');
var phReduce = (window.NS && window.NS.reduce) || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
if (phHero && !phReduce && window.matchMedia && window.matchMedia('(pointer: fine)').matches) {
var phArt = phHero.querySelector('[data-oj-art]');
if (phArt) {
phHero.addEventListener('pointermove', function (ev) {
var rc = phHero.getBoundingClientRect();
if (rc.width <= 0 || rc.height <= 0) return;
var px = (ev.clientX - rc.left) / rc.width - 0.5;
var py = (ev.clientY - rc.top) / rc.height - 0.5;
phArt.style.transform = 'translate3d(' + (px * -7).toFixed(1) + 'px,' + (py * -4).toFixed(1) + 'px,0)';
}, { passive: true });
phHero.addEventListener('pointerleave', function () {
phArt.style.transform = 'translate3d(0,0,0)';
}, { passive: true });
}
}
var dirSection = document.getElementById('home-property');
var cards = [].slice.call(document.querySelectorAll('[data-prop-card]'));
if (!dirSection || !cards.length) return;
var typeSelect = dirSection.querySelector('[data-filter-type]');
var locSelect = dirSection.querySelector('[data-filter-location]');
var statusSelect = dirSection.querySelector('[data-filter-status]');
var searchInput = dirSection.querySelector('[data-prop-search]');
var clearSearchBtn = dirSection.querySelector('[data-search-clear]');
var statusTabs = [].slice.call(dirSection.querySelectorAll('[data-status-tab]'));
var resetBtns = [].slice.call(document.querySelectorAll('[data-prop-reset]'));
var quickStatusLinks = [].slice.call(document.querySelectorAll('[data-quick-status]'));
var countEl = dirSection.querySelector('[data-prop-count]');
var emptyEl = dirSection.querySelector('[data-prop-empty]');
var totalCount = cards.length;
var VALID_STATUS = {
'investment-open': 1,
'funding-completed': 1,
'exited-with-profits': 1
};
var VALID_TYPES = {
'apartment': 1,
'commercial': 1,
'land': 1,
'plot': 1,
'villa': 1,
'villament': 1
};
function normLoc(v) {
var s = (v || '').trim().toLowerCase();
if (s === 'bengaluru' || s === 'bangalore' || s === 'blr') return 'bangalore';
if (s === 'hyderabad' || s === 'hyd') return 'hyderabad';
return '';
}
function normStatus(v) {
var s = (v || '').trim().toLowerCase();
return VALID_STATUS[s] ? s : '';
}
function normType(v) {
var s = (v || '').trim().toLowerCase();
return VALID_TYPES[s] ? s : '';
}
function parseUrlFilters() {
var state = { status: '', type: '', location: '', q: '' };
var sp;
try {
sp = new URLSearchParams(window.location.search || '');
} catch (err) {
return state;
}
var ucterms = sp.get('ucterms');
if (ucterms) {
var chunks = ucterms.split(/[~;|]+/);
chunks.forEach(function (chunk) {
var subparts = chunk.indexOf(':') !== -1 ? chunk.split(',') : [chunk];
subparts.forEach(function (part) {
var kv = part.split(':');
if (kv.length < 2) return;
var tax = kv[0].trim().toLowerCase();
var val = kv.slice(1).join(':').trim().toLowerCase();
if (tax === 'property_status' || tax === 'status') {
var ns = normStatus(val);
if (ns) state.status = ns;
} else if (tax === 'type_of_property' || tax === 'type') {
var nt = normType(val);
if (nt) state.type = nt;
} else if (tax === 'location' || tax === 'city') {
var nl = normLoc(val);
if (nl) state.location = nl;
}
});
});
}
var cleanStatus = normStatus(sp.get('status') || sp.get('property_status'));
if (cleanStatus) state.status = cleanStatus;
var cleanType = normType(sp.get('type') || sp.get('type_of_property'));
if (cleanType) state.type = cleanType;
var cleanLoc = normLoc(sp.get('location') || sp.get('city'));
if (cleanLoc) state.location = cleanLoc;
var cleanQ = (sp.get('q') || sp.get('search') || sp.get('s') || '').trim();
if (cleanQ) state.q = cleanQ;
return state;
}
function writeControls(state) {
if (statusSelect) statusSelect.value = state.status;
if (typeSelect) typeSelect.value = state.type;
if (locSelect) locSelect.value = state.location;
if (searchInput && searchInput.value !== state.q) searchInput.value = state.q;
statusTabs.forEach(function (tab) {
var tabVal = tab.getAttribute('data-status-tab') || '';
tab.setAttribute('aria-pressed', tabVal === state.status ? 'true' : 'false');
});
if (clearSearchBtn) clearSearchBtn.hidden = !state.q;
}
function readControls() {
return {
status: statusSelect ? normStatus(statusSelect.value) : '',
type: typeSelect ? normType(typeSelect.value) : '',
location: locSelect ? normLoc(locSelect.value) : '',
q: searchInput ? searchInput.value.trim() : ''
};
}
function updateBrowserUrl(state) {
if (!window.history || !history.replaceState) return;
var sp = new URLSearchParams();
if (state.status) sp.set('status', state.status);
if (state.type) sp.set('type', state.type);
if (state.location) sp.set('location', state.location);
if (state.q) sp.set('q', state.q);
var qs = sp.toString();
var next = window.location.pathname + (qs ? '?' + qs : '') + (window.location.hash || '');
try {
history.replaceState(null, '', next);
} catch (err) {}
}
function applyFilters(state, syncUrl) {
writeControls(state);
var qLower = state.q.toLowerCase();
var qTokens = qLower ? qLower.split(/\s+/).filter(Boolean) : [];
var visible = 0;
cards.forEach(function (card) {
var cStatus = card.getAttribute('data-status') || '';
var cTypes = (card.getAttribute('data-types') || '').split(',');
var cLoc = card.getAttribute('data-location') || '';
var cSearch = card.getAttribute('data-search') || '';
var match = true;
if (state.status && cStatus !== state.status) match = false;
if (match && state.type && cTypes.indexOf(state.type) === -1) match = false;
if (match && state.location && cLoc !== state.location) match = false;
if (match && qTokens.length) {
for (var i = 0; i < qTokens.length; i++) {
if (cSearch.indexOf(qTokens[i]) === -1) {
match = false;
break;
}
}
}
card.hidden = !match;
if (match) visible++;
});
var hasActiveFilter = !!(state.status || state.type || state.location || state.q);
if (countEl) {
countEl.innerHTML = 'Showing <strong>' + visible + '</strong> of ' + totalCount + ' projects';
}
if (emptyEl) {
emptyEl.hidden = visible > 0;
}
resetBtns.forEach(function (btn) {
if (btn.closest('[data-prop-empty]')) {
btn.hidden = false;
} else {
btn.hidden = !hasActiveFilter;
}
});
if (syncUrl) {
updateBrowserUrl(state);
}
}
if (typeSelect) {
typeSelect.addEventListener('change', function () {
applyFilters(readControls(), true);
});
}
if (locSelect) {
locSelect.addEventListener('change', function () {
applyFilters(readControls(), true);
});
}
if (statusSelect) {
statusSelect.addEventListener('change', function () {
applyFilters(readControls(), true);
});
}
if (searchInput) {
searchInput.addEventListener('input', function () {
applyFilters(readControls(), true);
});
}
if (clearSearchBtn && searchInput) {
clearSearchBtn.addEventListener('click', function () {
searchInput.value = '';
applyFilters(readControls(), true);
searchInput.focus();
});
}
statusTabs.forEach(function (tab) {
tab.addEventListener('click', function () {
var nextStatus = normStatus(tab.getAttribute('data-status-tab') || '');
var cur = readControls();
cur.status = nextStatus;
applyFilters(cur, true);
});
});
quickStatusLinks.forEach(function (link) {
link.addEventListener('click', function (e) {
var qsStatus = normStatus(link.getAttribute('data-quick-status') || '');
if (!qsStatus) return;
e.preventDefault();
var nextState = { status: qsStatus, type: '', location: '', q: '' };
applyFilters(nextState, true);
if (window.NS && typeof window.NS.scrollToHash === 'function') {
window.NS.scrollToHash('#home-property', true, true);
} else {
dirSection.scrollIntoView({ behavior: 'smooth' });
}
});
});
resetBtns.forEach(function (btn) {
btn.addEventListener('click', function () {
applyFilters({ status: '', type: '', location: '', q: '' }, true);
});
});
window.addEventListener('popstate', function () {
applyFilters(parseUrlFilters(), false);
});
var initialState = parseUrlFilters();
applyFilters(initialState, false);
if (window.location.hash === '#home-property' && window.NS && typeof window.NS.scrollToHash === 'function') {
requestAnimationFrame(function () {
window.NS.scrollToHash('#home-property', false, false);
});
}
}
function initGalleryAndLightbox() {
var gallery = document.querySelector('[data-gallery]');
var lightbox = document.querySelector('[data-lightbox]');
if (!gallery) return;
var mainImg = gallery.querySelector('[data-gallery-main]');
var openBtn = gallery.querySelector('[data-lightbox-open]');
var thumbs = [].slice.call(gallery.querySelectorAll('[data-gallery-thumb]'));
var items = [];
if (thumbs.length) {
items = thumbs.map(function (btn) {
return {
src: btn.getAttribute('data-full-src') || '',
srcset: btn.getAttribute('data-full-srcset') || '',
alt: btn.getAttribute('data-full-alt') || '',
width: btn.getAttribute('data-full-w') || '',
height: btn.getAttribute('data-full-h') || ''
};
});
} else if (mainImg) {
items = [{
src: mainImg.getAttribute('src') || '',
srcset: mainImg.getAttribute('srcset') || '',
alt: mainImg.getAttribute('alt') || '',
width: mainImg.getAttribute('width') || '',
height: mainImg.getAttribute('height') || ''
}];
}
var curIdx = 0;
function selectImage(idx) {
if (!items.length) return;
curIdx = (idx + items.length) % items.length;
var it = items[curIdx];
if (mainImg && it.src) {
mainImg.setAttribute('src', it.src);
if (it.srcset) mainImg.setAttribute('srcset', it.srcset);
else mainImg.removeAttribute('srcset');
mainImg.setAttribute('alt', it.alt);
if (it.width) mainImg.setAttribute('width', it.width);
if (it.height) mainImg.setAttribute('height', it.height);
}
thumbs.forEach(function (t, i) {
t.setAttribute('aria-pressed', i === curIdx ? 'true' : 'false');
});
syncLightboxImage();
}
thumbs.forEach(function (btn, idx) {
btn.addEventListener('click', function () {
selectImage(idx);
});
});
if (!lightbox) return;
var lbImg = lightbox.querySelector('[data-lightbox-img]');
var lbCount = lightbox.querySelector('[data-lightbox-count]');
var lbCloseEls = [].slice.call(lightbox.querySelectorAll('[data-lightbox-close]'));
var lbPrev = lightbox.querySelector('[data-lightbox-prev]');
var lbNext = lightbox.querySelector('[data-lightbox-next]');
var lbCloseBtn = lightbox.querySelector('.plightbox__close');
var lbOpen = false;
var lastFocus = null;
function syncLightboxImage() {
if (!lbImg || !items.length) return;
var it = items[curIdx];
lbImg.setAttribute('src', it.src);
lbImg.setAttribute('alt', it.alt);
if (it.width) lbImg.setAttribute('width', it.width);
if (it.height) lbImg.setAttribute('height', it.height);
if (lbCount) lbCount.textContent = (curIdx + 1) + ' / ' + items.length;
}
function openLightbox(trigger) {
if (!items.length) return;
lastFocus = trigger || document.activeElement;
syncLightboxImage();
lightbox.hidden = false;
lbOpen = true;
if (window.NS && window.NS.lockScroll) window.NS.lockScroll('lightbox');
if (lbCloseBtn) {
try { lbCloseBtn.focus({ preventScroll: true }); } catch (e) { lbCloseBtn.focus(); }
}
}
function closeLightbox() {
if (!lbOpen) return;
lbOpen = false;
lightbox.hidden = true;
if (window.NS && window.NS.unlockScroll) window.NS.unlockScroll('lightbox');
if (lastFocus && typeof lastFocus.focus === 'function') {
try { lastFocus.focus({ preventScroll: true }); } catch (e) { lastFocus.focus(); }
}
}
if (openBtn) {
openBtn.addEventListener('click', function () { openLightbox(openBtn); });
}
if (mainImg) {
mainImg.addEventListener('click', function () { openLightbox(openBtn || mainImg); });
}
lbCloseEls.forEach(function (el) {
el.addEventListener('click', closeLightbox);
});
if (lbPrev) {
lbPrev.addEventListener('click', function () { selectImage(curIdx - 1); });
}
if (lbNext) {
lbNext.addEventListener('click', function () { selectImage(curIdx + 1); });
}
document.addEventListener('keydown', function (e) {
if (!lbOpen) return;
if (e.key === 'Escape') {
e.preventDefault();
closeLightbox();
} else if (e.key === 'ArrowRight' && items.length > 1) {
e.preventDefault();
selectImage(curIdx + 1);
} else if (e.key === 'ArrowLeft' && items.length > 1) {
e.preventDefault();
selectImage(curIdx - 1);
}
});
}
function initExitTabs() {
var groups = [].slice.call(document.querySelectorAll('[data-exit-tabs]'));
groups.forEach(function (root) {
var tabs = [].slice.call(root.querySelectorAll('[role="tab"][data-exit-tab]'));
var panels = [].slice.call(root.querySelectorAll('[role="tabpanel"][data-exit-panel]'));
if (tabs.length < 2) return;
function activate(idx, moveFocus) {
var targetIdx = (idx + tabs.length) % tabs.length;
tabs.forEach(function (tab, i) {
var active = i === targetIdx;
tab.setAttribute('aria-selected', active ? 'true' : 'false');
tab.setAttribute('tabindex', active ? '0' : '-1');
if (active && moveFocus) {
try { tab.focus({ preventScroll: true }); } catch (e) { tab.focus(); }
}
});
panels.forEach(function (panel, i) {
panel.hidden = i !== targetIdx;
});
}
tabs.forEach(function (tab, idx) {
tab.addEventListener('click', function () {
activate(idx, false);
});
tab.addEventListener('keydown', function (e) {
if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
e.preventDefault();
activate(idx + 1, true);
} else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
e.preventDefault();
activate(idx - 1, true);
} else if (e.key === 'Home') {
e.preventDefault();
activate(0, true);
} else if (e.key === 'End') {
e.preventDefault();
activate(tabs.length - 1, true);
}
});
});
});
}
function initCalculator() {
var boxes = [].slice.call(document.querySelectorAll('[data-calc-box]'));
boxes.forEach(function (box) {
var range = box.querySelector('[data-calc-range]');
if (!range) return;
var min = parseFloat(box.getAttribute('data-min')) || parseFloat(range.min) || 10;
var max = parseFloat(box.getAttribute('data-max')) || parseFloat(range.max) || 100;
var step = parseFloat(box.getAttribute('data-step')) || parseFloat(range.step) || 5;
var interest = parseFloat(box.getAttribute('data-rate')) || 30;
var years = parseFloat(box.getAttribute('data-years')) || 1;
var decBtn = box.querySelector('[data-calc-dec]');
var incBtn = box.querySelector('[data-calc-inc]');
var invOut = box.querySelector('[data-calc-inv]');
var prinEl = box.querySelector('[data-calc-principal]');
var profEl = box.querySelector('[data-calc-profit]');
var matEl = box.querySelector('[data-calc-maturity]');
var segPrin = box.querySelector('[data-calc-seg-prin]');
var segProf = box.querySelector('[data-calc-seg-prof]');
var prinPctEl = box.querySelector('[data-calc-prin-pct]');
var profPctEl = box.querySelector('[data-calc-prof-pct]');
var maxReachable = min + Math.floor((max - min) / step) * step;
function update() {
var invVal = parseFloat(range.value);
if (isNaN(invVal)) invVal = min;
invVal = Math.max(min, Math.min(max, invVal));
var profit = invVal * years * interest / 100;
var maturity = invVal + profit;
var sliderPct = max > min ? ((invVal - min) / (max - min)) * 100 : 0;
range.style.setProperty('--pct', sliderPct.toFixed(2) + '%');
var invText = '₹ ' + fmtLakhsNum(invVal) + ' Lakhs';
if (invOut) invOut.textContent = invText;
if (prinEl) prinEl.textContent = invText;
if (profEl) profEl.textContent = '₹' + profit.toFixed(2) + ' L';
if (matEl) matEl.textContent = '₹' + maturity.toFixed(2) + ' L';
var prinShare = maturity > 0 ? (invVal / maturity) * 100 : 50;
var profShare = 100 - prinShare;
if (segPrin) segPrin.style.width = prinShare.toFixed(1) + '%';
if (segProf) segProf.style.width = profShare.toFixed(1) + '%';
if (prinPctEl) prinPctEl.textContent = Math.round(prinShare) + '%';
if (profPctEl) profPctEl.textContent = Math.round(profShare) + '%';
if (decBtn) decBtn.disabled = invVal <= min;
if (incBtn) incBtn.disabled = invVal >= maxReachable;
}
range.addEventListener('input', update);
range.addEventListener('change', update);
if (decBtn) {
decBtn.addEventListener('click', function () {
var cur = parseFloat(range.value) || min;
range.value = String(Math.max(min, cur - step));
range.dispatchEvent(new Event('input', { bubbles: true }));
});
}
if (incBtn) {
incBtn.addEventListener('click', function () {
var cur = parseFloat(range.value) || min;
range.value = String(Math.min(maxReachable, cur + step));
range.dispatchEvent(new Event('input', { bubbles: true }));
});
}
update();
});
}
function initMapCards() {
var mapCards = [].slice.call(document.querySelectorAll('[data-map-card]'));
mapCards.forEach(function (card) {
var loadBtn = card.querySelector('[data-load-map]');
var closeBtn = card.querySelector('[data-close-map]');
var preview = card.querySelector('[data-map-preview]');
var liveWrap = card.querySelector('[data-map-live]');
var frameBox = card.querySelector('[data-map-frame]');
if (!loadBtn || !preview || !liveWrap || !frameBox) return;
loadBtn.addEventListener('click', function () {
var url = loadBtn.getAttribute('data-load-map') || '';
var title = loadBtn.getAttribute('data-map-title') || 'Property Location Map';
if (!url) return;
frameBox.innerHTML = '';
var iframe = document.createElement('iframe');
iframe.className = 'pmap__iframe';
iframe.title = title;
iframe.loading = 'lazy';
iframe.referrerPolicy = 'no-referrer-when-downgrade';
iframe.src = url;
frameBox.appendChild(iframe);
preview.hidden = true;
liveWrap.hidden = false;
});
if (closeBtn) {
closeBtn.addEventListener('click', function () {
liveWrap.hidden = true;
frameBox.innerHTML = '';
preview.hidden = false;
loadBtn.focus();
});
}
});
}
function initPropertyConnectForms() {
var forms = [].slice.call(document.querySelectorAll('[data-property-form]'));
forms.forEach(function (form) {
var propSelect = form.querySelector('select[name="property"]');
var contextInput = form.querySelector('input[name="context"]');
var typeSync = form.querySelector('[data-prop-type-sync]');
function syncSelectedProperty() {
if (!propSelect) return;
var opt = propSelect.options[propSelect.selectedIndex];
if (!opt) return;
var pName = opt.value || opt.textContent || '';
var pType = opt.getAttribute('data-prop-type') || 'Property Investment';
var pCity = opt.getAttribute('data-prop-city') || '';
if (contextInput) {
contextInput.value = pName + (pCity ? ' (' + pCity + ')' : '');
}
if (typeSync) {
typeSync.value = pType;
typeSync.checked = true;
}
form.setAttribute('data-form-source', 'Property: ' + pName);
}
if (propSelect) {
propSelect.addEventListener('change', syncSelectedProperty);
}
form.addEventListener('reset', function () {
setTimeout(syncSelectedProperty, 0);
});
syncSelectedProperty();
if (window.NS && typeof window.NS.wireEnquiryForm === 'function') {
window.NS.wireEnquiryForm(form);
}
});
}
function boot() {
initPropertiesHub();
initGalleryAndLightbox();
initExitTabs();
initCalculator();
initMapCards();
initPropertyConnectForms();
}
if (document.readyState === 'loading') {
document.addEventListener('DOMContentLoaded', boot);
} else {
boot();
}
})();