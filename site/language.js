const languagePicker = document.querySelector('#language');
const locales = ['zh-Hans','zh-Hant','en','ja'];
const pageLanguage = document.documentElement.lang;
const pageURLs = new Map([...document.querySelectorAll('link[hreflang]')]
  .map(link => [link.hreflang, new URL(link.href)]));
const choiceKey = 'jianjibox.language';
function matchLocale(tag) {
  if (/^zh(-(Hant|TW|HK|MO))($|-)/i.test(tag)) return 'zh-Hant';
  if (/^zh($|-)/i.test(tag)) return 'zh-Hans';
  if (/^ja($|-)/i.test(tag)) return 'ja';
  if (/^en($|-)/i.test(tag)) return 'en';
}
function preferredLanguage() {
  const linked = document.getElementById(location.hash.slice(1))?.closest('.doc-copy > [lang]');
  if (linked) return linked.lang;
  const policy = location.hash.match(/^#policy-(zh-Hans|zh-Hant|ja|en)-\d+$/);
  if (policy) return policy[1];
  const requested = new URL(location.href).searchParams.get('lang');
  if (locales.includes(requested)) return requested;
  if (pageLanguage !== 'zh-Hans') return pageLanguage;
  try {
    const saved = localStorage.getItem(choiceKey);
    if (locales.includes(saved)) return saved;
  } catch {}
  return (navigator.languages || [navigator.language]).map(matchLocale).find(Boolean) || 'zh-Hans';
}
let locale = preferredLanguage();
// The Chinese entry point needs no dictionary until a visitor changes languages.
let dictionaryPending = false;
function loadDictionary() {
  if (locale === 'zh-Hans' || dictionaryPending || typeof translations !== 'undefined') return;
  dictionaryPending = true;
  const script = document.createElement('script');
  script.src = '/site/strings.js?v=23';
  script.onload = () => {
    dictionaryPending = false;
    if (locale !== 'zh-Hans') applyLanguage();
  };
  script.onerror = () => {
    dictionaryPending = false;
    locale = 'zh-Hans';
    applyLanguage();
  };
  document.head.append(script);
}
function t(source) {
  if (locale === 'zh-Hans' || typeof translations === 'undefined') return source;
  return translations[source]?.[locales.indexOf(locale)-1] ?? source;
}
// Capture only the original static copy. Demo controls render their own state.
const localize = [];
// The three pre-rendered translations share the Chinese dictionary keys.
const sourceKeys = new Map();
if (pageLanguage !== 'zh-Hans' && typeof translations !== 'undefined') {
  const index = locales.indexOf(pageLanguage) - 1;
  for (const [key, values] of Object.entries(translations)) {
    if (!sourceKeys.has(values[index])) sourceKeys.set(values[index], key);
  }
}
const sourceKey = text => sourceKeys.get(text) ?? text;
const walker = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
while (walker.nextNode()) {
  const node = walker.currentNode;
  const original = node.data;
  const text = original.trim();
  const key = sourceKey(text);
  if (!key || node.parentElement.closest('#language,script,style,.doc-copy,.doc-index div')) continue;
  localize.push(() => {
    if (translations[key]) node.data = original.replace(text, t(key));
  });
}
for (const attr of ['aria-label','alt','title','content']) {
  for (const el of document.querySelectorAll('['+attr+']')) {
    if (el.closest('.doc-copy') || el.matches('[property="og:site_name"]')) continue;
    const key = sourceKey(el.getAttribute(attr));
    localize.push(() => {
      if (translations[key]) el.setAttribute(attr,t(key));
    });
  }
}
const links = [];
for (const a of document.querySelectorAll('a[href]')) {
  const href = a.getAttribute('href');
  const [path, anchor] = href.split('#');
  if (path !== './' && !/^(box|story|features|help|privacy)\.html$/.test(path)) continue;
  links.push(() => {
    const target = new URL(path, pageURLs.get(locale) || location.href);
    if (anchor) target.hash = path === 'help.html' && /^[stej]\d+$/.test(anchor)
      ? 'stej'[locales.indexOf(locale)] + anchor.slice(1) : anchor;
    a.href = target.pathname + target.hash;
  });
}
function updatePageIdentity() {
  const target = pageURLs.get(locale);
  if (!target) return; // Older cached HTML has no localized paths.
  const url = new URL(location.href);
  url.pathname = target.pathname;
  url.searchParams.delete('lang');
  if (url.href !== location.href) {
    try { history.replaceState(history.state, '', url); } catch {}
  }
  document.querySelector('link[rel="canonical"]').href = target.href;
  document.querySelector('[property="og:url"]').content = target.href;
  document.querySelector('[property="og:locale"]').content = ['zh_CN','zh_TW','en_US','ja_JP'][locales.indexOf(locale)];
  document.querySelector('[property="og:site_name"]').content = ['简记药箱','簡記藥箱','JianjiBox','JianjiBox'][locales.indexOf(locale)];
  const schema = document.querySelector('script[type="application/ld+json"]');
  const data = JSON.parse(schema.textContent);
  const page = data['@graph'][0];
  Object.assign(page, {url:target.href, inLanguage:locale, name:document.title,
    description:document.querySelector('meta[name="description"]').content});
  if (page.about) Object.assign(page.about, {url:target.href, name:document.querySelector('[property="og:site_name"]').content});
  schema.textContent = JSON.stringify(data);
}
function applyLanguage() {
  document.documentElement.lang = locale;
  languagePicker.value = locale;
  document.querySelector('.language span').textContent = ['简体','繁體','EN','日本語'][locales.indexOf(locale)];
  loadDictionary();
  if (typeof translations !== 'undefined') localize.forEach(update => update());
  if (!dictionaryPending) updatePageIdentity();
  links.forEach(update => update());
  window.dispatchEvent(new Event('site-language'));
}
languagePicker.onchange = () => {
  locale = languagePicker.value;
  try { localStorage.setItem(choiceKey,locale); } catch {}
  applyLanguage();
};
applyLanguage();
