'use strict';
/* RISE Self-Esteem, the mobile app (iOS / Android with Capacitor, or a browser for testing).
   Every account, test result, premium and message lives on riseselfesteem.com: this app
   only talks to the site's API (/api/account, /api/premium, /api/app, /test/api). */

// ---------- Platform, storage, language ----------
const P = window.EclatNative || {};
const NATIVE = !!window.EclatNative;
const PLATFORM = NATIVE ? P.platform : 'web';
const CFG = window.RISE_CONFIG || {};
const LANGS = ['en', 'fr', 'de', 'es', 'it'];
const LANG_NAMES = { en: 'English', fr: 'Français', de: 'Deutsch', es: 'Español', it: 'Italiano' };
const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} },
  json: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
};
// In the browser, ?api=http://localhost:8080 points the app at a local copy of the site
(() => { const q = new URLSearchParams(location.search).get('api'); if (!NATIVE && q) store.set('apiBase', q === 'default' ? null : q); })();
const API = ((!NATIVE && store.get('apiBase')) || CFG.apiBase || 'https://riseselfesteem.com').replace(/\/$/, '');
const SITE = 'https://riseselfesteem.com';

function pickLang() {
  const saved = store.get('lang');
  if (LANGS.includes(saved)) return saved;
  for (const l of navigator.languages || [navigator.language || 'en']) {
    const k = String(l).slice(0, 2).toLowerCase();
    if (LANGS.includes(k)) return k;
  }
  return 'en';
}
const state = { account: null, unread: 0, config: null, lang: pickLang(), dash: null, test: {} };

function t(key, vars = {}) {
  let s = window.I18N[state.lang]?.[key] ?? window.I18N.en[key] ?? key;
  for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(v);
  return s;
}
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $view = document.getElementById('view');
const locale = () => ({ en: 'en-GB', fr: 'fr-FR', de: 'de-DE', es: 'es-ES', it: 'it-IT' }[state.lang]);
const fmtDate = (d) => new Date(d).toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' });
const fmtShort = (d) => new Date(d).toLocaleDateString(locale(), { day: 'numeric', month: 'short' });
const fmtTime = (d) => new Date(d).toLocaleString(locale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const todayKey = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

// Line icons (Lucide style)
const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  chart: '<path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 5-6"/>',
  book: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>',
  chat: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22z"/>',
  user: '<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>',
  play: '<path d="m7 4 13 8-13 8z"/>',
  pause: '<path d="M7 4h3v16H7zM14 4h3v16h-3z"/>',
  lock: '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  arrow: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  back: '<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  star: '<path d="M11.5 2.8a.6.6 0 0 1 1 0l2.6 5.3 5.8.8a.6.6 0 0 1 .3 1l-4.2 4.1 1 5.8a.6.6 0 0 1-.8.6L12 17.7l-5.2 2.7a.6.6 0 0 1-.8-.6l1-5.8-4.2-4.1a.6.6 0 0 1 .3-1l5.8-.8z"/>',
  target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  headphones: '<path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"/>',
  pen: '<path d="M12 20h9"/><path d="M16.4 3.6a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4z"/>',
  news: '<path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2"/><path d="M18 14h-8M15 18h-5M10 6h8v4h-8z"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20M2 12h20"/>',
  send: '<path d="M14.5 21.7a.5.5 0 0 0 .9 0L22 2.5a.5.5 0 0 0-.6-.6L2.3 8.5a.5.5 0 0 0 0 .9l8 3.2a2 2 0 0 1 1.1 1.1z"/><path d="m21.9 2.1-10.9 10.9"/>',
  mail: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>',
  trend: '<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M6.3 17.7l-1.4 1.4M19.1 4.9l-1.4 1.4"/>',
  share: '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="m16 6-4-4-4 4M12 2v13"/>',
  redo: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
  trash: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  alert: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
  ext: '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
};
const icon = (n, s = 20) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;
// Mood faces 1..5
const face = (n, s = 34) => {
  const mouth = ['M8 17c1.5-2.2 6.5-2.2 8 0', 'M8.5 16.5c1.5-1 5.5-1 7 0', 'M8.5 16h7', 'M8.5 15c1.5 1.2 5.5 1.2 7 0', 'M8 14.5c1.8 2.6 6.2 2.6 8 0'][n - 1];
  return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M9 9.5h.01M15 9.5h.01" stroke-width="2.6"/><path d="${mouth}"/></svg>`;
};

// Light text formatting (articles, book): paragraphs, ## headings, **bold**, *italic*, lists, > quotes
function md(text) {
  const inline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>');
  return String(text || '').split(/\n\s*\n/).map((block) => {
    const b = block.trim();
    if (!b) return '';
    if (b.startsWith('### ')) return `<h3>${inline(b.slice(4))}</h3>`;
    if (b.startsWith('## ')) return `<h2>${inline(b.slice(3))}</h2>`;
    if (b.split('\n').every((l) => /^\s*[-•]\s+/.test(l))) return `<ul>${b.split('\n').map((l) => `<li>${inline(l.replace(/^\s*[-•]\s+/, ''))}</li>`).join('')}</ul>`;
    if (b.startsWith('> ')) return `<blockquote>${inline(b.replace(/^>\s?/gm, ''))}</blockquote>`;
    return `<p>${inline(b).replace(/\n/g, '<br>')}</p>`;
  }).join('');
}
// Result texts come from the site as simple HTML: keep only harmless tags
function safeHtml(html) {
  const tpl = document.createElement('template');
  tpl.innerHTML = String(html || '');
  const walk = (node) => {
    for (const el of [...node.children]) {
      if (!['P', 'BR', 'B', 'STRONG', 'I', 'EM', 'UL', 'OL', 'LI', 'H3', 'H4', 'SPAN'].includes(el.tagName)) { el.replaceWith(...el.childNodes); continue; }
      for (const a of [...el.attributes]) el.removeAttribute(a.name);
      walk(el);
    }
  };
  walk(tpl.content);
  return tpl.innerHTML;
}

// ---------- API (riseselfesteem.com) ----------
class ApiError extends Error { constructor(msg, status, code) { super(msg); this.status = status; this.code = code; } }
async function api(path, body, method) {
  const headers = { Accept: 'application/json' };
  const token = store.get('token');
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  let res;
  try {
    res = await fetch(API + path, { method: method || (body === undefined ? 'GET' : 'POST'), headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch { throw new ApiError(t('err_network'), 0, 'network'); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && data.error === 'not_signed_in' && token) signedOut();
    const key = `err_${data.error}`;
    throw new ApiError(window.I18N.en[key] ? t(key) : (state.lang === 'en' && data.message) || t('err_generic'), res.status, data.error);
  }
  return data;
}

function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 3000);
}
function openLink(url) {
  if (NATIVE && P.Browser) P.Browser.open({ url });
  else window.open(url, '_blank', 'noopener');
}
document.addEventListener('click', (ev) => {
  const a = ev.target.closest('a[data-ext]');
  if (a) { ev.preventDefault(); openLink(a.href); }
});
const sitePage = (p) => `${SITE}${state.lang === 'en' ? '' : '/' + state.lang}${p}`;
const legalLinks = () => {
  const terms = state.config?.offer?.termsUrl;
  const termsUrl = terms ? (terms.startsWith('/') ? SITE + terms : terms) : sitePage('/terms-condition/');
  return `<a href="${esc(termsUrl)}" data-ext>${t('terms')}</a> · <a href="${esc(sitePage('/privacy-policy/'))}" data-ext>${t('privacy')}</a>`;
};

function route() {
  const [p, q] = location.hash.slice(1).split('?');
  return { path: p || '/', params: new URLSearchParams(q || '') };
}
const go = (hash) => { if (location.hash === hash) render(); else location.hash = hash; };

// ---------- Account ----------
function setAccount(account, unread) {
  state.account = account;
  if (unread !== undefined) state.unread = unread;
}
function signedIn(data) {
  store.set('token', data.token);
  setAccount(data.account, 0);
  if (data.account.lang && data.account.lang !== state.lang && !store.get('lang')) setLang(data.account.lang, false);
}
function signedOut() {
  store.set('token', null);
  state.account = null; state.dash = null; state.unread = 0;
}
async function refreshMe() {
  if (!store.get('token')) return null;
  const d = await api('/api/app/me');
  setAccount(d.account, d.unread);
  return d.account;
}
function setLang(l, persist = true) {
  state.lang = LANGS.includes(l) ? l : 'en';
  document.documentElement.lang = state.lang;
  store.set('lang', state.lang);
  state.test.texts = null;
  state.dash = null;
  if (persist && state.account) api('/api/account/me', { lang: state.lang }).catch(() => {});
}
// Tests taken before signing in are added to the account afterwards
async function claimPending() {
  const list = store.json('pendingTests', []);
  if (!list.length || !state.account) return;
  const left = [];
  for (const c of list) {
    try { await api('/api/account/claim', c); } catch (e) { if (e.status === 0 || e.status >= 500) left.push(c); }
  }
  store.set('pendingTests', left.length ? JSON.stringify(left) : null);
}

// ---------- In-app purchases (Google Play Billing, checked by the site) ----------
// The app buys with Google Play and sends the purchase token to riseselfesteem.com, which
// checks it with Google and opens premium on the RISE account. No third-party service.
const iap = {
  get plugin() { return P.NativePurchases; },
  get cfg() { return state.config?.play || {}; },
  available() { return NATIVE && PLATFORM === 'android' && !!this.plugin && !!this.cfg.enabled; },
  async products() {
    if (!this.available()) return [];
    const { products } = await this.plugin.getProducts({ productIdentifiers: [this.cfg.product], productType: 'subs' });
    // one plan: the yearly base plan
    return (products || []).filter((x) => x.identifier === this.cfg.plan || x.planIdentifier === this.cfg.plan);
  },
  async verify(tokens) {
    const d = await api('/api/app/play-verify', { tokens });
    setAccount(d.account);
    return d;
  },
  async buy(product) {
    const tr = await this.plugin.purchaseProduct({
      productIdentifier: this.cfg.product, planIdentifier: this.cfg.plan, offerToken: product.offerToken || undefined,
      productType: 'subs', appAccountToken: 'rise_' + state.account.id,
    });
    return this.verify([tr.purchaseToken || tr.transactionId]);
  },
  // Subscriptions Google Play knows on this phone
  async owned() {
    const { purchases } = await this.plugin.getPurchases({ productType: 'subs' });
    return (purchases || []).filter((x) => x.productIdentifier === this.cfg.product && (x.purchaseState == null || String(x.purchaseState) === '1'))
      .map((x) => x.purchaseToken || x.transactionId).filter(Boolean);
  },
  async restore() {
    if (!this.available() || !state.account) return null;
    const tokens = await this.owned();
    return tokens.length ? this.verify(tokens) : { none: true };
  },
  manage() { return this.plugin.manageSubscriptions(); },
};

// ---------- Daily reminder (local notification) ----------
const reminders = {
  get plugin() { return P.LocalNotifications; },
  async enable(time) {
    if (!this.plugin) return false;
    const perm = await this.plugin.requestPermissions();
    if (perm.display !== 'granted') return false;
    const [hour, minute] = time.split(':').map(Number);
    await this.plugin.cancel({ notifications: [{ id: 1 }] }).catch(() => {});
    await this.plugin.schedule({ notifications: [{ id: 1, title: t('notif_title'), body: t('notif_body'), schedule: { on: { hour, minute }, allowWhileIdle: false } }] });
    store.set('reminder', time);
    return true;
  },
  async disable() {
    store.set('reminder', null);
    if (this.plugin) await this.plugin.cancel({ notifications: [{ id: 1 }] }).catch(() => {});
  },
};

// ---------- Content counts ----------
// How many audios, chapters and posts exist (from /api/app/config, refreshed when the app comes back).
// Empty kinds are hidden and not announced; they come back by themselves once added in the dashboard.
const count = (k) => state.content?.[k] ?? 0;
const libraryEmpty = () => !!state.content && !count('audios') && !count('chapters') && !count('posts');

// ---------- Layout ----------
const TABS = [['/today', 'home', 'tab_today'], ['/progress', 'chart', 'tab_progress'], ['/library', 'book', 'tab_library'], ['/coach', 'chat', 'tab_coach'], ['/account', 'user', 'tab_account']];
const TAB_OF = { '/program': '/today', '/journal': '/progress', '/report': '/progress', '/audio': '/library', '/book': '/library', '/read': '/library', '/blog': '/library', '/post': '/library', '/premium': '/account', '/contact': '/account', '/faq': '/account' };
function chrome(path) {
  const tabs = document.getElementById('tabs');
  const top = document.getElementById('top');
  const inTest = path === '/test';
  document.body.classList.toggle('test-mode', inTest);
  top.innerHTML = `<a href="#/${state.account ? 'today' : ''}" class="brand" aria-label="RISE Self-Esteem"><img src="img/logo-white.webp" alt="RISE" width="40" height="39"></a>
    <span class="top-title">RISE <b>Self-Esteem</b></span>
    <button class="lang-btn" id="langBtn" aria-label="${t('language')}">${icon('globe', 18)}<span>${state.lang.toUpperCase()}</span></button>`;
  document.getElementById('langBtn').onclick = langMenu;
  if (!state.account || inTest) { tabs.hidden = true; document.body.classList.remove('with-tabs'); return; }
  const cur = TAB_OF[path] || path;
  tabs.hidden = false;
  document.body.classList.add('with-tabs');
  tabs.innerHTML = TABS.filter(([h]) => h !== '/library' || !libraryEmpty()).map(([h, ic, k]) => `<a href="#${h}" class="${cur === h ? 'on' : ''}"${cur === h ? ' aria-current="page"' : ''}>${icon(ic, 22)}<span>${t(k)}</span>${h === '/coach' && state.unread ? `<i class="dot">${state.unread}</i>` : ''}</a>`).join('');
}
function langMenu() {
  const old = document.querySelector('.sheet');
  if (old) return old.remove();
  const s = document.createElement('div');
  s.className = 'sheet';
  s.innerHTML = `<div class="sheet-card" role="dialog" aria-label="${t('language')}"><h3>${t('language')}</h3>${LANGS.map((l) => `<button data-l="${l}" class="${l === state.lang ? 'on' : ''}">${LANG_NAMES[l]}${l === state.lang ? icon('check', 18) : ''}</button>`).join('')}</div>`;
  s.onclick = (ev) => {
    const b = ev.target.closest('[data-l]');
    if (b) { setLang(b.dataset.l); loadConfig().finally(render); }
    if (b || ev.target === s) s.remove();
  };
  document.body.appendChild(s);
}
const upsell = (text) => `<a class="card upsell" href="#/premium">${icon('star', 22)}<span><b>RISE Premium</b><span>${text}</span></span>${icon('arrow', 18)}</a>`;
const head = (title, sub, back) => `<header class="page-head">${back ? `<a class="back" href="${back}" aria-label="${t('back')}">${icon('back', 20)}</a>` : ''}<div><h1>${title}</h1>${sub ? `<p class="muted">${sub}</p>` : ''}</div></header>`;
const empty = (ic, text) => `<div class="empty">${icon(ic, 30)}<p>${text}</p></div>`;
const loading = () => { $view.innerHTML = '<div class="spinner" aria-label="…"></div>'; };

// ---------- Welcome (signed out) ----------
function pageWelcome() {
  if (state.account) return go('#/today');
  const pending = store.json('pendingTests', []).length;
  $view.innerHTML = `<section class="welcome">
    <img class="welcome-logo" src="img/logo-white.webp" alt="RISE Rapid Improvement Self-Esteem" width="120" height="116">
    <h1>${t('hero_title')}</h1>
    <p class="lead">${t('hero_sub')}</p>
    <div class="stack-btns">
      <a class="btn sun big" href="#/test">${t('cta_test')} ${icon('arrow', 18)}</a>
      <a class="btn light" href="#/signup">${t('create_account')}</a>
      <a class="btn ghost-light" href="#/login">${t('have_account_btn')}</a>
    </div>
    ${pending ? `<p class="small welcome-note">${t('pending_note')}</p>` : ''}
    <p class="small welcome-note">${t('same_account')}</p>
  </section>
  <section class="welcome-more">
    <div class="feature">${icon('target', 22)}<div><b>${t('f_test')}</b><p>${t('f_test_d')}</p></div></div>
    <div class="feature">${icon('sun', 22)}<div><b>${t('f_action')}</b><p>${t('f_action_d')}</p></div></div>
    ${count('audios') && count('chapters') ? `<div class="feature">${icon('headphones', 22)}<div><b>${t('f_audio')}</b><p>${t('f_audio_d')}</p></div></div>`
      : count('audios') ? `<div class="feature">${icon('headphones', 22)}<div><b>${t('f_audio_only')}</b><p>${t('f_audio_only_d')}</p></div></div>`
      : count('chapters') ? `<div class="feature">${icon('book', 22)}<div><b>${t('f_book_only')}</b><p>${t('f_book_only_d')}</p></div></div>` : ''}
    <div class="feature">${icon('chat', 22)}<div><b>${t('f_chat')}</b><p>${t('f_chat_d')}</p></div></div>
    <p class="small center links">${count('posts') ? `<a href="#/blog">${t('nav_blog')}</a> · ` : ''}<a href="#/faq">${t('faq_title')}</a> · <a href="#/contact">${t('nav_contact')}</a></p>
    <p class="small center links">${legalLinks()}</p>
  </section>`;
}

// ---------- Sign in, sign up, forgot password ----------
function pageAuth(mode, params) {
  if (state.account) return go('#/today');
  const signup = mode === 'signup';
  const forgot = mode === 'forgot';
  const title = forgot ? t('forgot_title') : signup ? t('signup_title') : t('login_title');
  $view.innerHTML = `${head(title, forgot ? t('forgot_text') : signup ? t('signup_sub') : t('same_account'), '#/')}
  <form class="card form" id="f" novalidate>
    ${signup ? `<label>${t('first_name')}<input id="name" autocomplete="given-name" maxlength="100"></label>` : ''}
    <label>${t('email')}<input id="email" type="email" autocomplete="email" inputmode="email" required></label>
    ${forgot ? '' : `<label>${t('password')}<input id="password" type="password" autocomplete="${signup ? 'new-password' : 'current-password'}" minlength="8" required>${signup ? `<span class="hint">${t('password_hint')}</span>` : ''}</label>`}
    ${signup ? `<label class="check"><input type="checkbox" id="consent"> <span>${t('consent_text')} <a href="${esc(sitePage('/privacy-policy/'))}" data-ext>${t('privacy')}</a></span></label>
    <p class="small muted">${t('signup_legal', { links: legalLinks() })}</p>` : ''}
    <p class="error" id="err" role="alert"></p>
    <button class="btn sun full">${forgot ? t('forgot_btn') : signup ? t('signup_btn') : t('login_btn')}</button>
    ${signup ? `<p class="small center">${t('have_account')} <a href="#/login">${t('login_link')}</a></p>`
      : forgot ? `<p class="small center"><a href="#/login">${t('back_login')}</a></p>`
      : `<p class="small center"><a href="#/forgot">${t('forgot_link')}</a></p><p class="small center">${t('no_account')} <a href="#/signup">${t('signup_link')}</a></p>`}
  </form>`;
  document.getElementById('f').onsubmit = async (ev) => {
    ev.preventDefault();
    const v = (id) => document.getElementById(id)?.value.trim();
    const err = document.getElementById('err');
    const btn = ev.target.querySelector('button');
    err.textContent = '';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v('email'))) { err.textContent = t('err_invalid_email'); return; }
    if (!forgot && (document.getElementById('password').value.length < 8)) { err.textContent = t('err_weak_password'); return; }
    if (signup && !document.getElementById('consent').checked) { err.textContent = t('err_consent_required'); return; }
    btn.disabled = true;
    try {
      if (forgot) {
        await api('/api/account/forgot', { email: v('email') });
        $view.querySelector('.form').innerHTML = `<div class="done-box">${icon('mail', 30)}<p>${t('forgot_sent')}</p><a class="btn" href="#/login">${t('back_login')}</a></div>`;
        return;
      }
      const data = await api(signup ? '/api/account/register' : '/api/account/login', {
        name: v('name'), email: v('email'), password: document.getElementById('password').value, lang: state.lang, client: PLATFORM,
        consent: signup ? true : undefined,
      });
      signedIn(data);
      await claimPending();
      if (params.get('next') === 'premium') go('#/premium'); else go('#/today');
      toast(signup ? t('welcome_new', { name: data.account.name || '' }) : t('welcome_back'));
    } catch (e) { err.textContent = e.message; btn.disabled = false; }
  };
}

// ---------- The RISE test (same questions and scoring as the website) ----------
async function testTexts() {
  if (!state.test.texts) state.test.texts = await api(`/api/app/test?lang=${state.lang}`);
  return state.test.texts;
}
async function pageTest() {
  loading();
  let init, tx;
  try { [init, tx] = await Promise.all([api('/test/api/init', {}), testTexts()]); }
  catch (e) { $view.innerHTML = `${head(t('test_title'), '', state.account ? '#/today' : '#/')}${empty('alert', e.message)}`; return; }
  const questions = init.questions;
  const total = questions.length;
  // The draft is kept by question id, so it survives an app restart
  const draft = store.json('testDraft', {});
  let answers = draft.answers && Date.now() - (draft.t || 0) < 30 * 864e5 ? draft.answers : {};
  const demo = {};
  let i = 0;
  let busy = false;
  const qText = (q) => tx.q[String(q.id)] || q.text;
  const answered = () => questions.filter((q) => answers[q.id] !== undefined).length;
  const saveDraft = () => store.set('testDraft', JSON.stringify({ answers, t: Date.now() }));
  // Points: 1 to 5, 5 being the answer of a high self-esteem (reversed statements count backwards)
  const points = (q, choice) => (q.order === 'asc' ? choice + 1 : 5 - choice);
  const choiceOf = (q) => (answers[q.id] === undefined ? -1 : q.order === 'asc' ? answers[q.id] - 1 : 5 - answers[q.id]);
  const onKey = (ev) => {
    if (!document.querySelector('.tq')) return document.removeEventListener('keydown', onKey);
    if (/^[1-5]$/.test(ev.key)) pick(Number(ev.key) - 1);
    else if (ev.key === 'ArrowLeft') back();
  };
  document.addEventListener('keydown', onKey);
  intro();

  function intro() {
    const n = answered();
    const resume = n > 0 && n < total;
    $view.innerHTML = `<section class="tintro">
      <a class="close" href="#/${state.account ? 'today' : ''}" aria-label="${t('close')}">${icon('x', 22)}</a>
      <p class="eyebrow">RISE® · Rapid Improvement Self-Esteem</p>
      <h1>${t('test_title')}</h1>
      <p class="lead">${t('test_intro')}</p>
      <div class="tchips"><span><b>${total}</b> ${t('test_chip_q')}</span><span><b>~7</b> ${t('test_chip_min')}</span><span><b>100%</b> ${t('test_chip_anon')}</span></div>
      <div class="stack-btns">
        ${resume ? `<button class="btn sun big" id="resume">${t('test_resume', { n: n + 1 })}</button><button class="btn ghost-light" id="restart">${t('test_restart')}</button>`
          : `<button class="btn sun big" id="start">${t('test_start')} ${icon('arrow', 18)}</button>`}
      </div>
      <p class="small faint">${t('test_disclaimer')}</p>
    </section>`;
    const on = (id, fn) => { const el = document.getElementById(id); if (el) el.onclick = fn; };
    on('start', () => { i = 0; question(); });
    on('resume', () => { const k = questions.findIndex((q) => answers[q.id] === undefined); i = k === -1 ? total - 1 : k; question(); });
    on('restart', () => { answers = {}; saveDraft(); i = 0; question(); });
  }

  function question(dir = 'next') {
    if (i >= total) return extra();
    const q = questions[i];
    const picked = choiceOf(q);
    $view.innerHTML = `<section class="tq">
      <div class="tq-top">
        <button class="iconbtn" id="tqBack" aria-label="${t('prev')}" ${i === 0 ? 'disabled' : ''}>${icon('back', 20)}</button>
        <div class="tq-progress"><div class="tq-bar"><div style="width:${(answered() / total) * 100}%"></div></div><span>${i + 1} / ${total}</span></div>
        <button class="iconbtn" id="tqQuit" aria-label="${t('close')}">${icon('x', 20)}</button>
      </div>
      <div class="tq-card ${dir}">
        <h2 class="tq-statement">${esc(qText(q))}</h2>
        <div class="likert" role="radiogroup" aria-label="${esc(qText(q))}">
          ${tx.likert.map((l, j) => `<button class="lk lk${j + 1} ${picked === j ? 'on' : ''}" role="radio" aria-checked="${picked === j}" data-v="${j}"><span class="lk-dot"></span><span class="lk-label">${esc(l)}</span></button>`).join('')}
        </div>
      </div>
      <p class="tq-hint small faint">${t('test_hint')}</p>
    </section>`;
    $view.querySelectorAll('.lk').forEach((b) => { b.onclick = () => pick(Number(b.dataset.v)); });
    document.getElementById('tqBack').onclick = back;
    document.getElementById('tqQuit').onclick = intro;
  }
  function pick(choice) {
    if (busy || !document.querySelector('.tq')) return;
    const q = questions[i];
    busy = true;
    answers[q.id] = points(q, choice);
    saveDraft();
    $view.querySelectorAll('.lk').forEach((b) => { const on = Number(b.dataset.v) === choice; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
    const milestone = { 10: 'test_m1', 20: 'test_m2', 30: 'test_m3' }[i + 1];
    setTimeout(() => { busy = false; if (milestone && answered() === i + 1) toast(t(milestone)); i++; question('next'); }, 240);
  }
  function back() { if (i > 0) { i--; question('prev'); } }

  function extra() {
    const sel = (k, label, list) => `<label>${esc(label)}<select data-k="${k}"><option value="">${esc(t('select'))}</option>${list.map((o) => `<option value="${esc(o.value)}"${demo[k] === o.value ? ' selected' : ''}>${esc(o.label)}</option>`).join('')}</select></label>`;
    $view.innerHTML = `<section class="tq tx">
      <div class="tq-top"><button class="iconbtn" id="tqBack" aria-label="${t('prev')}">${icon('back', 20)}</button>
        <div class="tq-progress"><div class="tq-bar"><div style="width:100%"></div></div><span>${icon('check', 16)}</span></div><span></span></div>
      <div class="tq-card next form">
        <h2>${t('test_almost')}</h2>
        <p class="faint">${t('test_extra_text')}</p>
        ${sel('gender', t('gender'), tx.gender)}${sel('age', t('age'), tx.age)}${sel('education', t('education'), tx.education)}
        <p class="error" id="terr" role="alert"></p>
        <button class="btn sun big full" id="score">${t('test_score_btn')}</button>
      </div>
    </section>`;
    $view.querySelectorAll('select[data-k]').forEach((s) => { s.onchange = () => { demo[s.dataset.k] = s.value || null; }; });
    document.getElementById('tqBack').onclick = () => { i = total - 1; question('prev'); };
    document.getElementById('score').onclick = async (ev) => {
      const missing = questions.findIndex((q) => answers[q.id] === undefined);
      if (missing !== -1) { i = missing; return question('prev'); }
      ev.target.disabled = true;
      try {
        const r = await api('/test/api/submit', {
          user: init.user, gender: demo.gender || null, age: demo.age || null, education: demo.education || null,
          answers: questions.map((q) => ({ q: q.id, a: answers[q.id] })),
        });
        store.set('testDraft', null);
        const claim = { userId: init.user, claim: init.claim };
        if (state.account) { try { await api('/api/account/claim', claim); } catch { store.set('pendingTests', JSON.stringify([...store.json('pendingTests', []), claim].slice(-5))); } }
        else store.set('pendingTests', JSON.stringify([...store.json('pendingTests', []), claim].slice(-5)));
        state.dash = null;
        result(r);
      } catch (e) { document.getElementById('terr').textContent = e.message; ev.target.disabled = false; }
    };
  }

  function result(r) {
    document.body.classList.remove('test-mode');
    document.getElementById('top').hidden = false;
    const lv = tx.levels[r.title];
    const title = lv ? lv[0] : r.title;
    const text = lv ? lv[1] : String(r.interpretation || '').replace(/<p>Want to learn more[\s\S]*$/, '');
    const pct = Math.round(((r.score - 40) / 160) * 100);
    $view.innerHTML = `<section class="tres">
      <div class="card tres-main">
        <p class="eyebrow">${t('test_your_score')}</p>
        <div class="score-ring lv${level(r.title)}" style="--p:0"><span><b id="scoreNum">0</b><small>/ 200</small></span></div>
        <h2>${esc(title)}</h2>
        ${r.percentile != null ? `<p class="muted">${t('percentile', { n: r.percentile, count: Number(r.totalObservations || 0).toLocaleString(locale()) })}</p>` : ''}
        <div class="prose">${safeHtml(text)}</div>
      </div>
      <div class="card tres-next">
        ${state.account
          ? `<p>${icon('check', 18)} ${t('test_saved')}</p><a class="btn sun full" href="#/today">${t('test_next_step')}</a>`
          : `<h3>${t('test_keep_title')}</h3><p class="muted">${t('test_keep_text')}</p><a class="btn sun full" href="#/signup">${t('create_account')}</a><a class="btn ghost full" href="#/login">${t('have_account_btn')}</a>`}
        <div class="row">
          <button class="btn ghost small" id="share">${icon('share', 16)} ${t('test_share')}</button>
          <button class="btn ghost small" id="retake">${icon('redo', 16)} ${t('test_retake')}</button>
        </div>
      </div>
    </section>`;
    window.scrollTo(0, 0);
    const ring = $view.querySelector('.score-ring');
    const num = document.getElementById('scoreNum');
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / 1100);
      const e = 1 - Math.pow(1 - k, 3);
      num.textContent = Math.round(40 + (r.score - 40) * e);
      ring.style.setProperty('--p', Math.round(pct * e));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    document.getElementById('retake').onclick = () => go('#/test?again=' + Date.now());
    document.getElementById('share').onclick = async () => {
      const textShare = t('test_share_text', { s: r.score, l: title });
      try {
        if (navigator.share) await navigator.share({ title: 'RISE Self-Esteem', text: textShare, url: SITE + '/test/' });
        else { await navigator.clipboard.writeText(`${textShare} ${SITE}/test/`); toast(t('copied')); }
      } catch {}
    };
  }
}

// ---------- Today ----------
async function dashboard(force) {
  if (!state.dash || force) {
    state.dash = await api(`/api/app/dashboard?lang=${state.lang}`);
    state.unread = state.dash.unread;
  }
  return state.dash;
}
function journalForm() {
  return `<form class="card form" id="jf"><h3>${icon('pen', 20)} ${t('journal_title')}</h3><p class="small muted">${t('journal_sub')}</p>
    ${[1, 2, 3].map((n) => `<input class="g" placeholder="${n}. …" maxlength="300" aria-label="${t('journal_title')} ${n}">`).join('')}
    <label>${t('journal_note')}<textarea id="note" maxlength="2000" rows="3"></textarea></label>
    <p class="error" id="jerr" role="alert"></p><button class="btn">${t('save')}</button></form>`;
}
function bindJournal(el) {
  el.querySelector('#jf').onsubmit = async (ev) => {
    ev.preventDefault();
    try {
      await api('/api/app/journal', { gratitudes: [...el.querySelectorAll('.g')].map((i) => i.value), note: el.querySelector('#note').value });
      toast(t('journal_saved'));
      await dashboard(true);
      render();
    } catch (e) { el.querySelector('#jerr').textContent = e.message; }
  };
}
async function pageToday() {
  if (!state.account) return go('#/');
  loading();
  const d = await dashboard();
  const a = state.account;
  const todayMood = d.moods.find((m) => m.date === todayKey());
  const next = d.program.find((p) => !p.done);
  const doneCount = d.program.filter((p) => p.done).length;
  const last = d.tests[d.tests.length - 1];
  const tx = last ? await testTexts().catch(() => null) : null;
  $view.innerHTML = `<div class="stack">
    <header class="hello"><h1>${esc(a.name ? t('hello', { name: a.name }) : t('hello_anon'))}</h1>${a.premium ? `<span class="pill sun">${icon('star', 14)} Premium</span>` : ''}</header>
    ${a.consent ? '' : `<div class="card consent-card"><h3>${t('consent_title')}</h3><p class="small">${t('consent_text')} <a href="${esc(sitePage('/privacy-policy/'))}" data-ext>${t('privacy')}</a></p><button class="btn sun small" id="consentOk">${t('consent_ok')}</button></div>`}
    <div class="card affirmation"><span class="eyebrow">${t('affirmation')}</span><p>${esc(d.affirmation)}</p></div>
    ${next ? `<div class="card action-card"><p class="eyebrow">${t('action_of_day', { n: next.day })}</p>${next.locked
      ? `<p>${t('unlock_program')}</p><a class="btn small" href="#/premium">${t('see_premium')}</a>`
      : `<h2>${esc(next.text)}</h2><button class="btn sun" id="doneDay">${icon('check', 18)} ${t('done_btn')}</button>`}
      <a class="link-row" href="#/program">${t('program_title', { d: doneCount })} ${icon('arrow', 16)}</a></div>`
      : `<div class="card action-card"><h2>${t('program_done')}</h2><a class="link-row" href="#/program">${t('program_see')} ${icon('arrow', 16)}</a></div>`}
    <div class="card"><h3>${t('mood_q')}</h3>
      <div class="moods">${[1, 2, 3, 4, 5].map((n) => `<button data-s="${n}" class="m${n} ${todayMood?.score === n ? 'on' : ''}" aria-label="${t('mood_' + n)}" aria-pressed="${todayMood?.score === n}">${face(n)}</button>`).join('')}</div></div>
    ${last ? `<a class="card test-card" href="#/progress"><span class="eyebrow">${t('last_test')}</span><span class="test-score"><b>${last.score}</b>/200</span><span>${esc(tx?.levels?.[last.title]?.[0] || last.title)} · ${fmtShort(last.date * 1000)}</span>${icon('arrow', 18)}</a>`
      : `<a class="card cta-card" href="#/test">${icon('target', 24)}<span><b>${t('cta_test')}</b><span>${t('test_meta')}</span></span>${icon('arrow', 18)}</a>`}
    ${journalForm()}
  </div>`;
  $view.querySelectorAll('.moods button').forEach((b) => { b.onclick = async () => {
    try { await api('/api/app/mood', { score: Number(b.dataset.s) }); toast(t('mood_saved')); await dashboard(true); render(); } catch (e) { toast(e.message); }
  }; });
  bindJournal($view);
  const ok = document.getElementById('consentOk');
  if (ok) ok.onclick = async () => {
    ok.disabled = true;
    try { setAccount((await api('/api/account/me', { consent: true })).account); render(); } catch (e) { toast(e.message); ok.disabled = false; }
  };
  const btn = document.getElementById('doneDay');
  if (btn) btn.onclick = async () => {
    btn.disabled = true;
    try { await api('/api/app/program', { day: next.day, done: true }); toast(t('bravo')); await dashboard(true); render(); } catch (e) { toast(e.message); btn.disabled = false; }
  };
}

async function pageProgram() {
  if (!state.account) return go('#/');
  loading();
  const d = await dashboard();
  const done = d.program.filter((p) => p.done).length;
  const open = d.program.filter((p) => !p.locked);
  const locked = d.program.filter((p) => p.locked);
  $view.innerHTML = `${head(t('program_name'), t('program_sub'), '#/today')}
    <div class="card"><p class="small muted">${t('program_title', { d: done })}</p><div class="bar-track"><div class="bar-fill" style="width:${(done / d.program.length) * 100}%"></div></div>
    <ul class="program">${open.map((p) => `<li class="${p.done ? 'done' : ''}">
      <span class="day">${p.day}</span>
      <label class="grow"><input type="checkbox" data-day="${p.day}" ${p.done ? 'checked' : ''}> <span>${esc(p.text)}</span></label>
    </li>`).join('')}${locked.length ? `<li class="locked"><span class="day">${icon('lock', 15)}</span><a class="grow" href="#/premium">${t('locked_days', { a: locked[0].day, b: locked[locked.length - 1].day })}</a></li>` : ''}</ul></div>
    ${state.account.premium ? '' : upsell(t('program_upsell'))}`;
  $view.querySelectorAll('[data-day]').forEach((c) => { c.onchange = async () => {
    try { await api('/api/app/program', { day: Number(c.dataset.day), done: c.checked }); await dashboard(true); render(); } catch (e) { toast(e.message); c.checked = !c.checked; }
  }; });
}

// ---------- Progress: tests, premium report, mood, journal ----------
async function pageProgress() {
  if (!state.account) return go('#/');
  loading();
  const [d, tx] = await Promise.all([dashboard(), testTexts().catch(() => ({ levels: {} }))]);
  const tests = d.tests;
  const days = [];
  for (let k = d.historyDays - 1; k >= 0; k--) { const x = new Date(Date.now() - k * 864e5); days.push(`${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`); }
  const byDate = Object.fromEntries(d.moods.map((m) => [m.date, m.score]));
  const avg = d.moods.length ? (d.moods.reduce((s, m) => s + m.score, 0) / d.moods.length).toLocaleString(locale(), { maximumFractionDigits: 1 }) : '·';
  const last = tests[tests.length - 1];
  const lvName = (x) => tx.levels?.[x.title]?.[0] || x.title;
  $view.innerHTML = `${head(t('tab_progress'), t('progress_sub'))}
  <div class="stack">
    <div class="card"><h3>${t('progress_tests')}</h3>
      ${tests.length ? `<div class="chart tests" role="img" aria-label="${t('progress_tests')}">${tests.slice(-10).map((x) => `<div class="col"><div class="bar lv${level(x.title)}" style="height:${Math.max(6, ((x.score - 40) / 160) * 100)}%"><span>${x.score}</span></div><span class="small muted">${fmtShort(x.date * 1000)}</span></div>`).join('')}</div>
        <p><b>${last.score}/200</b> · ${esc(lvName(last))}${last.percentile != null ? ` · ${t('percentile_short', { n: last.percentile })}` : ''}</p>
        ${tests.length > 1 ? `<p class="small muted">${t('since_first', { d: signed(last.score - tests[0].score), n: tests.length })}</p>` : ''}`
        : `<p class="muted">${t('progress_no_test')}</p>`}
      <a class="btn small" href="#/test">${icon('redo', 16)} ${tests.length ? t('test_retake') : t('cta_test')}</a></div>
    <div id="report"></div>
    <div class="card"><h3>${t('progress_mood', { d: d.historyDays })}</h3>
      <p class="small muted">${t("average")} ${avg} / 5 · ${t("checkins", { n: d.moods.length })}</p>
      <div class="chart mood">${days.map((day) => byDate[day] ? `<div class="bar m${byDate[day]}" style="height:${byDate[day] * 20}%" title="${fmtDate(day)}"></div>` : '<div class="bar empty"></div>').join('')}</div></div>
    <a class="card link-card" href="#/journal">${icon('pen', 22)}<span><b>${t('journal_entries')}</b><span>${t('journal_count', { n: d.entries.length })}</span></span>${icon('arrow', 18)}</a>
    ${state.account.premium ? '' : upsell(t('progress_upsell'))}
  </div>`;
  if (state.account.premium && tests.length) report(document.getElementById('report'), tx).catch(() => {});
}
// Level 1..5 from the result's name given by the site (its thresholds stay on the site)
const LEVELS = ['very low self-esteem', 'low self-esteem', 'average self-esteem', 'high self-esteem', 'very high self-esteem'];
const level = (title) => LEVELS.indexOf(String(title || '').toLowerCase().replace('self esteem', 'self-esteem')) + 1 || 3;
const signed = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
async function report(box, tx) {
  const { report: rep } = await api(`/api/premium/report?lang=${state.lang}`);
  if (!rep.tests) return;
  const text = (it) => tx.q?.[String(it.q)] || it.text;
  const said = (i) => tx.likert?.[i] ?? '';
  const list = (title, items, line) => (items.length ? `<h4>${title}</h4><ul class="items">${items.map((it) => `<li class="${line === 'moved' ? (it.after > it.before ? 'up' : 'down') : ''}">${esc(text(it))}<small>${line === 'moved' ? `${esc(said(it.answerBefore))} → <b>${esc(said(it.answerAfter))}</b>` : `${t('you_answered')} ${esc(said(it.answer))}`}</small></li>`).join('')}</ul>` : '');
  box.innerHTML = `<div class="card report"><h3>${icon('star', 18)} ${t('report_title')}</h3>
    ${rep.advice ? `<p class="advice">${esc(rep.advice)}</p>` : ''}
    ${list(t('strengths'), rep.strengths, 'answer')}${list(t('work_on'), rep.work, 'answer')}${list(t('changed'), rep.moved, 'moved')}</div>`;
}

async function pageJournal() {
  if (!state.account) return go('#/');
  loading();
  const d = await dashboard();
  $view.innerHTML = `${head(t('journal_entries'), '', '#/progress')}<div class="stack">${journalForm()}
    <div class="card">${d.entries.length ? d.entries.map((e) => `<div class="entry">
        <div class="small muted">${fmtTime(e.at * 1000)} · <button class="linkbtn" data-del="${e.id}">${t('delete')}</button></div>
        ${e.gratitudes.length ? `<ul>${e.gratitudes.map((g) => `<li>${esc(g)}</li>`).join('')}</ul>` : ''}
        ${e.note ? `<p>${esc(e.note)}</p>` : ''}</div>`).join('') : empty('pen', t('journal_empty'))}
    </div>
    ${d.hiddenEntries ? upsell(t('journal_hidden', { n: d.hiddenEntries })) : ''}
  </div>`;
  bindJournal($view);
  $view.querySelectorAll('[data-del]').forEach((b) => { b.onclick = async () => {
    if (!b.dataset.confirm) { b.dataset.confirm = '1'; b.textContent = t('confirm_delete'); return; }
    await api('/api/app/journal-delete', { id: Number(b.dataset.del) }).catch((e) => toast(e.message));
    await dashboard(true); render();
  }; });
}

// ---------- Library: audio, book, blog ----------
async function pageLibrary() {
  loading();
  const [au, ch, po] = await Promise.all([api(`/api/app/audios?lang=${state.lang}`), api(`/api/app/chapters?lang=${state.lang}`), api(`/api/app/posts?lang=${state.lang}`)].map((p) => p.catch(() => null)));
  if (au && ch && po) {  // the lists are the truth: update the counts (and the tab bar) at once
    state.content = { audios: au.audios.length, chapters: ch.chapters.length, posts: po.posts.length };
    chrome('/library');
  }
  const card = (href, ic, title, sub) => `<a class="card link-card" href="${href}">${icon(ic, 24)}<span><b>${title}</b><span>${sub}</span></span>${icon('arrow', 18)}</a>`;
  const all = count('audios') && count('chapters') && count('posts');
  $view.innerHTML = `${head(t('tab_library'), all ? t('library_sub') : libraryEmpty() ? '' : t('library_sub_some'), state.account ? '' : '#/')}<div class="stack">
    ${count('audios') ? card('#/audio', 'headphones', t('audio_title'), t('count_items', { n: count('audios') })) : ''}
    ${count('chapters') ? card('#/book', 'book', t('book_title'), t('count_chapters', { n: count('chapters') })) : ''}
    ${count('posts') ? card('#/blog', 'news', t('nav_blog'), t('count_posts', { n: count('posts') })) : ''}
    ${libraryEmpty() ? empty('book', t('library_empty')) : ''}
    <div class="coach-card card"><img src="img/coach.webp" alt="" width="1124" height="864" loading="lazy"><div><b>Dr. Samir Nassif, Ph.D. PCC</b><p class="small">${t('coach_bio')}</p></div></div>
  </div>`;
}

async function pageAudio() {
  loading();
  const { audios } = await api(`/api/app/audios?lang=${state.lang}`);
  $view.innerHTML = `${head(t('audio_title'), t('audio_sub'), '#/library')}<div class="stack">
    <div class="card player" id="player" hidden><p class="eyebrow">${t('now_playing')}</p><h3 id="ptitle"></h3><audio id="audio" controls preload="metadata"></audio></div>
    ${audios.length ? `<div class="list">${audios.map((a) => `
      <button class="card audio-item ${a.locked || !a.url ? 'locked' : ''}" data-id="${a.id}">
        <span class="play">${icon(a.locked ? 'lock' : 'play', 18)}</span>
        <span class="grow"><b>${esc(a.title)}</b><span class="small muted">${a.minutes ? t('minutes', { n: a.minutes }) : ''}${a.free ? ` · ${t('free_badge')}` : ''}</span>${a.description ? `<span class="small muted">${esc(a.description)}</span>` : ''}</span>
      </button>`).join('')}</div>` : empty('headphones', t('audio_empty'))}
    ${state.account?.premium || !audios.some((a) => a.locked) ? '' : upsell(t('audio_upsell'))}
  </div>`;
  const audio = document.getElementById('audio');
  $view.querySelectorAll('.audio-item').forEach((b) => { b.onclick = () => {
    const a = audios.find((x) => String(x.id) === b.dataset.id);
    if (a.locked) return go('#/premium');
    if (!a.url) return go('#/login');
    document.getElementById('player').hidden = false;
    document.getElementById('ptitle').textContent = a.title;
    audio.src = a.url;
    audio.play().catch(() => {});
    $view.querySelectorAll('.audio-item').forEach((x) => x.classList.toggle('playing', x === b));
    if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: a.title, artist: 'RISE Self-Esteem · Dr. Samir Nassif', artwork: [{ src: 'icons/icon-512.webp', sizes: '512x512', type: 'image/webp' }] });
  }; });
}

async function pageBook() {
  loading();
  const { chapters } = await api(`/api/app/chapters?lang=${state.lang}`);
  $view.innerHTML = `${head(t('book_title'), t('book_sub'), '#/library')}
    <div class="card">${chapters.length ? `<ol class="toc">${chapters.map((c, i) => `<li>${c.locked
      ? `<a href="#/premium" class="locked"><span>${t('chapter', { n: i + 1 })}</span>${esc(c.title)} ${icon('lock', 15)}</a>`
      : `<a href="#/read?id=${c.id}"><span>${t('chapter', { n: i + 1 })}</span>${esc(c.title)}</a>`}</li>`).join('')}</ol>` : empty('book', t('book_empty'))}
    </div>${state.account?.premium || !chapters.some((c) => c.locked) ? '' : upsell(t('book_upsell'))}`;
}
async function pageRead(params) {
  loading();
  try {
    const [{ chapter }, { chapters }] = await Promise.all([api(`/api/app/chapter?id=${encodeURIComponent(params.get('id'))}`), api(`/api/app/chapters?lang=${state.lang}`)]);
    const idx = chapters.findIndex((c) => c.id === chapter.id);
    const next = chapters[idx + 1];
    $view.innerHTML = `<article class="article">${head(esc(chapter.title), t('chapter', { n: idx + 1 }), '#/book')}
      <div class="prose card">${md(chapter.body)}</div>
      ${next ? (next.locked ? upsell(t('book_upsell')) : `<a class="btn sun" href="#/read?id=${next.id}">${t('next_chapter')} ${icon('arrow', 18)}</a>`) : ''}</article>`;
  } catch (e) { toast(e.message); go(e.code === 'not_premium' ? '#/premium' : '#/book'); }
}

const postCard = (p) => `<a class="card post-card" href="#/post?slug=${encodeURIComponent(p.slug)}">
  ${p.image ? `<img src="${esc(p.image)}" alt="" loading="lazy">` : ''}
  <div><p class="small muted">${fmtDate(p.date * 1000)}</p><h3>${esc(p.title)}</h3>${p.excerpt ? `<p class="muted">${esc(p.excerpt)}</p>` : ''}</div></a>`;
async function pageBlog() {
  loading();
  const { posts } = await api(`/api/app/posts?lang=${state.lang}`);
  $view.innerHTML = `${head(t('nav_blog'), t('blog_sub'), state.account ? '#/library' : '#/')}<div class="stack">${posts.length ? posts.map(postCard).join('') : empty('news', t('blog_empty'))}</div>`;
}
async function pagePost(params) {
  loading();
  try {
    const { post } = await api(`/api/app/post?slug=${encodeURIComponent(params.get('slug'))}`);
    $view.innerHTML = `<article class="article">${head(esc(post.title), fmtDate(post.date * 1000), '#/blog')}
      ${post.image ? `<img class="cover" src="${esc(post.image)}" alt="">` : ''}
      <div class="prose card">${md(post.body)}</div></article>`;
  } catch { go('#/blog'); }
}

// ---------- Messages with Dr. Nassif ----------
async function pageCoach() {
  if (!state.account) return go('#/login');
  loading();
  const { messages } = await api('/api/premium/messages');
  const premium = state.account.premium;
  state.unread = 0;
  chrome('/coach');
  $view.innerHTML = `<div class="card chat">
    <div class="chat-head"><img src="img/coach-face.webp" alt="" width="56" height="56"><div><h2>Dr. Samir Nassif</h2><p class="small muted">${t('coach_chat_intro')}</p></div></div>
    <div class="messages" id="msgs">${messages.length ? messages.map((m) => `<div class="msg ${m.from}"><div class="bubble">${esc(m.body).replace(/\n/g, '<br>')}</div><span class="small muted">${m.from === 'coach' ? 'Dr. Samir Nassif' : t('you')} · ${fmtTime(m.date * 1000)}</span></div>`).join('') : `<p class="muted center">${premium ? t('coach_chat_empty') : t('coach_chat_locked')}</p>`}</div>
    ${premium ? `<form id="mf" class="composer"><textarea id="mt" maxlength="3000" rows="2" placeholder="${t('coach_chat_ph')}" required aria-label="${t('coach_chat_ph')}"></textarea><button class="btn sun icon-only" aria-label="${t('send')}">${icon('send', 20)}</button></form>
      <p class="small muted">${t('coach_chat_warning')}</p>` : upsell(t('coach_chat_upsell'))}
  </div>`;
  const box = document.getElementById('msgs');
  box.scrollTop = box.scrollHeight;
  const f = document.getElementById('mf');
  if (f) f.onsubmit = async (ev) => {
    ev.preventDefault();
    const b = f.querySelector('button');
    b.disabled = true;
    try { await api('/api/premium/messages', { body: document.getElementById('mt').value }); render(); } catch (e) { toast(e.message); b.disabled = false; }
  };
}

// ---------- Premium ----------
async function pagePremium() {
  loading();
  const offer = state.config?.offer || {};
  const a = state.account;
  const features = `<ul class="checks">${(offer.features || []).map((f) => `<li>${icon('check', 18)} ${esc(f)}</li>`).join('')}</ul>`;
  const top = `${head(esc(offer.title || 'RISE Premium'), esc(offer.lead || ''), a ? '#/account' : '#/')}`;
  if (a?.premium) {
    $view.innerHTML = `${top}<div class="card">${features}<p class="pill sun">${icon('star', 14)} ${t('already_premium')}</p><p class="muted">${premiumLine(a)}</p><a class="btn" href="#/account">${t('manage_sub')}</a></div>`;
    return;
  }
  if (!NATIVE) {
    // In a browser (tests), subscribing happens on the website with Stripe
    $view.innerHTML = `${top}<div class="card">${features}<a class="btn sun full" href="${esc(sitePage('/premium/'))}" data-ext>${t('web_subscribe')} ${icon('ext', 16)}</a><p class="small muted">${t('web_subscribe_note')}</p></div>`;
    return;
  }
  let products = [];
  try { products = await iap.products(); } catch (e) { toast(e.message || t('err_generic')); }
  const card = (pr) => `<button class="card plan featured" data-pkg="${esc(pr.identifier)}">
      <b>${t('plan_year')}</b>
      <span class="price">${esc(pr.priceString)} <small>${t('per_year')}</small></span>
    </button>`;
  $view.innerHTML = `${top}<div class="stack">
    <div class="card">${features}</div>
    ${products.length ? `<div class="plans">${products.map(card).join('')}</div>` : `<p class="card muted">${t('iap_none')}</p>`}
    <div class="center stack small">
      <button class="linkbtn" id="restore">${t('restore')}</button>
      <p class="muted">${t('iap_legal', { store: 'Google Play' })}</p>
      <p>${legalLinks()}</p>
    </div></div>`;
  $view.querySelectorAll('[data-pkg]').forEach((b) => { b.onclick = async () => {
    if (!state.account) return go('#/signup?next=premium');
    const pr = products.find((x) => x.identifier === b.dataset.pkg);
    $view.querySelectorAll('[data-pkg]').forEach((x) => { x.disabled = true; });
    try {
      toast(t('iap_wait'));
      const d = await iap.buy(pr);
      if (d.otherAccount) toast(t('iap_other_account'));
      else toast(state.account?.premium ? t('welcome_premium') : t('iap_pending'));
      go(state.account?.premium ? '#/today' : '#/account');
    } catch (e) {
      const code = String(e?.code || '');
      if (code === 'PURCHASE_PENDING') toast(t('iap_pending'));
      else if (code !== 'USER_CANCELED' && !e?.userCancelled) toast(e?.message || t('err_generic'));
      $view.querySelectorAll('[data-pkg]').forEach((x) => { x.disabled = false; });
    }
  }; });
  document.getElementById('restore').onclick = restorePurchases;
}
async function restorePurchases() {
  if (!state.account) return go('#/login');
  if (!iap.available()) return toast(t('iap_none'));
  try {
    const d = await iap.restore();
    if (d?.otherAccount) toast(t('iap_other_account'));
    else toast(state.account.premium ? t('restored') : t('nothing_restored'));
    render();
  } catch (e) { toast(e.message || t('err_generic')); }
}
function premiumLine(a) {
  if (!a.premium) return t('plan_free');
  const until = a.premiumUntil && a.premiumUntil < 2e9 ? fmtDate(a.premiumUntil * 1000) : null;
  const plan = a.premiumPlan === 'year' ? t('plan_year') : a.premiumPlan === 'month' ? t('plan_month') : 'Premium';
  const how = { app: t('src_app'), stripe: t('src_site'), admin: t('src_gift'), demo: t('src_gift') }[a.premiumSource] || '';
  return [plan, how, until ? t('until', { d: until }) : ''].filter(Boolean).join(' · ');
}

// ---------- Account ----------
function pageAccount() {
  if (!state.account) return go('#/login');
  const a = state.account;
  const rem = store.get('reminder');
  $view.innerHTML = `${head(t('tab_account'), '')}<div class="stack">
    <form class="card form" id="prof"><h3>${icon('user', 18)} ${t('profile')}</h3>
      <label>${t('first_name')}<input id="pname" maxlength="100" value="${esc(a.name)}"></label>
      <label>${t('email')}<input value="${esc(a.email)}" disabled></label>
      <label>${t('language')}<select id="plang">${LANGS.map((l) => `<option value="${l}"${l === state.lang ? ' selected' : ''}>${LANG_NAMES[l]}</option>`).join('')}</select></label>
      <button class="btn">${t('save')}</button></form>

    <div class="card"><h3>${icon('star', 18)} ${t('subscription')}</h3><p>${esc(premiumLine(a))}</p>
      ${a.premium ? (a.premiumSource === 'app' && NATIVE ? `<button class="btn ghost" id="manageStore">${t('manage_sub')}</button>`
        : a.premiumSource === 'stripe' ? `<p class="small muted">${t('sub_from_web')}</p>` : '')
        : `<a class="btn sun" href="#/premium">${t('go_premium')}</a>`}
      ${NATIVE ? `<button class="linkbtn" id="restore">${t('restore')}</button>` : ''}</div>

    ${NATIVE ? `<form class="card form" id="rem"><h3>${icon('bell', 18)} ${t('reminder_title')}</h3><p class="small muted">${t('reminder_text')}</p>
      <label>${t('time')}<input id="remTime" type="time" value="${esc(rem || '20:00')}"></label>
      <div class="row"><button class="btn small">${rem ? t('update') : t('enable')}</button>${rem ? `<button type="button" class="btn ghost small" id="remOff">${t('disable')}</button>` : ''}</div></form>` : ''}

    <form class="card form" id="pw"><h3>${icon('lock', 18)} ${t('change_password')}</h3>
      <label>${t('current_password')}<input type="password" id="pw0" autocomplete="current-password" required></label>
      <label>${t('new_password')}<input type="password" id="pw1" autocomplete="new-password" minlength="8" required><span class="hint">${t('password_hint')}</span></label>
      <p class="error" id="pwerr" role="alert"></p><button class="btn">${t('save')}</button></form>

    <div class="card links-card">
      <a href="#/faq">${icon('help', 18)} ${t('faq_title')}</a><a href="#/contact">${icon('mail', 18)} ${t('nav_contact')}</a>
      ${count('posts') ? `<a href="#/blog">${icon('news', 18)} ${t('nav_blog')}</a>` : ''}</div>
    ${a.consent ? `<div class="card"><h3>${icon('check', 18)} ${t('consent_title')}</h3>
      <p class="small muted">${t('consent_given')} <a href="${esc(sitePage('/privacy-policy/'))}" data-ext>${t('privacy')}</a></p>
      <p class="small muted">${t('consent_withdraw_text')}</p>
      <button class="btn ghost small" id="consentOff">${t('consent_withdraw')}</button></div>` : ''}
    <button class="btn ghost full" id="logout">${t('logout')}</button>

    <form class="card form danger-zone" id="del"><h3>${t('delete_title')}</h3>
      <p class="small muted">${t('delete_text')}</p>
      ${a.premium && a.premiumSource === 'app' ? `<p class="small error">${t('delete_store_warning', { store: 'Google Play' })}</p>` : ''}
      <label>${t('password')}<input id="delpw" type="password" required autocomplete="current-password"></label>
      <p class="error" id="derr" role="alert"></p><button class="btn danger">${t('delete_btn')}</button></form>
    <p class="small muted center">${legalLinks()}</p>
  </div>`;
  const on = (id, fn) => { const el = document.getElementById(id); if (el) el.onclick = fn; };
  document.getElementById('prof').onsubmit = async (ev) => {
    ev.preventDefault();
    try {
      const l = document.getElementById('plang').value;
      const d = await api('/api/account/me', { name: document.getElementById('pname').value, lang: l });
      setAccount(d.account);
      if (l !== state.lang) { setLang(l, false); await loadConfig(); state.dash = null; }
      toast(t('saved')); render();
    } catch (e) { toast(e.message); }
  };
  document.getElementById('pw').onsubmit = async (ev) => {
    ev.preventDefault();
    const err = document.getElementById('pwerr');
    if (document.getElementById('pw1').value.length < 8) { err.textContent = t('err_weak_password'); return; }
    try { await api('/api/account/me', { password: document.getElementById('pw0').value, newPassword: document.getElementById('pw1').value }); ev.target.reset(); err.textContent = ''; toast(t('password_changed')); }
    catch (e) { err.textContent = e.message; }
  };
  on('consentOff', async () => {
    const b = document.getElementById('consentOff');
    if (!b.dataset.confirm) { b.dataset.confirm = '1'; b.textContent = t('consent_withdraw_confirm'); return; }
    b.disabled = true;
    try { setAccount((await api('/api/account/me', { consent: false })).account); state.dash = null; toast(t('consent_withdrawn')); render(); }
    catch (e) { toast(e.message); b.disabled = false; }
  });
  on('logout', async () => { await api('/api/account/logout', {}).catch(() => {}); signedOut(); go('#/'); });
  on('restore', restorePurchases);
  on('manageStore', async () => {
    try { await iap.manage(); } catch { openLink('https://play.google.com/store/account/subscriptions?package=com.riseselfesteem'); }
  });
  const remForm = document.getElementById('rem');
  if (remForm) remForm.onsubmit = async (ev) => {
    ev.preventDefault();
    const time = document.getElementById('remTime').value || '20:00';
    if (await reminders.enable(time)) { toast(t('reminder_on', { t: time })); render(); } else toast(t('reminder_perm'));
  };
  on('remOff', async () => { await reminders.disable(); toast(t('reminder_off')); render(); });
  document.getElementById('del').onsubmit = async (ev) => {
    ev.preventDefault();
    const b = ev.target.querySelector('button');
    if (!b.dataset.confirm) { b.dataset.confirm = '1'; b.textContent = t('delete_confirm'); return; }
    try {
      await api('/api/account/delete', { password: document.getElementById('delpw').value });
      signedOut(); await reminders.disable(); store.set('testDraft', null); go('#/'); toast(t('account_deleted'));
    } catch (e) { document.getElementById('derr').textContent = e.message; b.dataset.confirm = ''; b.textContent = t('delete_btn'); }
  };
}

// ---------- FAQ, contact ----------
function pageFaq() {
  $view.innerHTML = `${head(t('faq_title'), '', state.account ? '#/account' : '#/')}
    <div class="faq">${(state.config?.faq || []).map((f) => `<details class="card"><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</div>
    <p class="small muted center">${t('contact_urgent')}</p>`;
}
function pageContact() {
  const a = state.account;
  $view.innerHTML = `${head(t('nav_contact'), t('contact_sub'), a ? '#/account' : '#/')}
  <form class="card form" id="cf">
    <label>${t('first_name')}<input id="cn" maxlength="80" value="${esc(a?.name || '')}"></label>
    <label>${t('email')}<input id="ce" type="email" required value="${esc(a?.email || '')}"></label>
    <label>${t('contact_msg')}<textarea id="cm" minlength="10" maxlength="5000" rows="6" required></textarea></label>
    <p class="error" id="cerr" role="alert"></p><button class="btn sun full">${t('send')}</button>
    <p class="small muted">${t('contact_urgent')}</p></form>`;
  document.getElementById('cf').onsubmit = async (ev) => {
    ev.preventDefault();
    const g = (id) => document.getElementById(id).value.trim();
    const err = document.getElementById('cerr');
    if (g('cm').length < 10) { err.textContent = t('err_message_short'); return; }
    try {
      await api('/api/support', { contactName: g('cn'), email: g('ce'), message: g('cm') });
      $view.querySelector('#cf').innerHTML = `<div class="done-box">${icon('check', 30)}<p>${t('contact_ok')}</p><a class="btn" href="#/${a ? 'account' : ''}">${t('back')}</a></div>`;
    } catch (e) { err.textContent = e.message; }
  };
}

// ---------- Router ----------
const PAGES = {
  '/': pageWelcome, '/test': pageTest, '/login': (p) => pageAuth('login', p), '/signup': (p) => pageAuth('signup', p), '/forgot': (p) => pageAuth('forgot', p),
  '/today': pageToday, '/program': pageProgram, '/progress': pageProgress, '/journal': pageJournal,
  '/library': pageLibrary, '/audio': pageAudio, '/book': pageBook, '/read': pageRead, '/blog': pageBlog, '/post': pagePost,
  '/coach': pageCoach, '/premium': pagePremium, '/account': pageAccount, '/faq': pageFaq, '/contact': pageContact,
};
async function render() {
  const { path, params } = route();
  const page = PAGES[path] || pageWelcome;
  document.getElementById('top').hidden = path === '/test';
  chrome(path);
  window.scrollTo(0, 0);
  try { await page(params); }
  catch (e) {
    if (e.status === 401) { go('#/login'); return; }
    $view.innerHTML = `<div class="card center stack">${empty('alert', e.message || t('err_generic'))}<button class="btn" id="retry">${t('retry')}</button></div>`;
    document.getElementById('retry').onclick = () => { state.dash = null; render(); };
  }
}
async function loadConfig() {
  state.config = await api(`/api/app/config?lang=${state.lang}`);
  if (state.config.content) state.content = state.config.content;
}
// Content added in the dashboard shows up without a new version: counts are read again when the app comes back
let configAt = Date.now();
async function refreshContent() {
  if (Date.now() - configAt < 30e3) return;
  configAt = Date.now();
  const before = JSON.stringify(state.content);
  try { await loadConfig(); } catch { return; }
  if (JSON.stringify(state.content) === before) return;
  const p = route().path;
  if (['/', '/library', '/account'].includes(p)) render(); else chrome(p);
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refreshContent(); });

window.addEventListener('hashchange', render);
(async () => {
  setLang(state.lang, false);
  try {
    await Promise.all([loadConfig(), refreshMe().catch((e) => { if (e.status !== 401) throw e; })]);
  } catch {
    chrome('/');
    $view.innerHTML = `<div class="card center stack">${empty('globe', t('server_down'))}<button class="btn" onclick="location.reload()">${t('retry')}</button></div>`;
    return;
  }
  if (state.account) claimPending().catch(() => {});
  if (NATIVE) {
    // renewals and purchases not yet checked: sent to the site at each start
    if (state.account) iap.restore().catch(() => {});
    P.App?.addListener('resume', async () => {
      if (!state.account) return;
      try { await refreshMe(); state.dash = null; chrome(route().path); } catch {}
      configAt = 0; refreshContent();
    });
    P.App?.addListener('backButton', () => { if (history.length > 1 && route().path !== '/' && route().path !== '/today') history.back(); else P.App.exitApp?.(); });
  }
  if (!location.hash && state.account) location.replace('#/today');
  render();
})();
