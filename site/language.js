const languagePicker = document.querySelector('#language');
const locales = ['zh-Hans','zh-Hant','en','ja'];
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
  try {
    const saved = localStorage.getItem(choiceKey);
    if (locales.includes(saved)) return saved;
  } catch {}
  return (navigator.languages || [navigator.language]).map(matchLocale).find(Boolean) || 'zh-Hans';
}
let locale = preferredLanguage();
function t(source) {
  return translations[source]?.[locales.indexOf(locale)-1] ?? source;
}
// Capture only the original static copy. Demo controls render their own state.
const localize = [];
const walker = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
while (walker.nextNode()) {
  const node = walker.currentNode;
  const original = node.data;
  const key = original.trim();
  if (!translations[key] || node.parentElement.closest('select,script,style,.doc-copy')) continue;
  localize.push(() => { node.data = original.replace(key,t(key)); });
}
for (const attr of ['aria-label','alt','title','content']) {
  for (const el of document.querySelectorAll('['+attr+']')) {
    if (el.closest('.doc-copy')) continue;
    const key = el.getAttribute(attr);
    if (translations[key]) localize.push(() => el.setAttribute(attr,t(key)));
  }
}
for (const a of document.querySelectorAll('a[href]')) {
  const href = a.getAttribute('href');
  if (!/^(index|box|story|features|help|privacy)\.html/.test(href)) continue;
  const [path,anchor] = href.split('#');
  localize.push(() => {
    const i = locales.indexOf(locale);
    if (path==='help.html' || path==='privacy.html') {
      const section = /^s\d+$/.test(anchor) ? 'stej'[i]+anchor.slice(1) : ['zh','zh-Hant','en','ja'][i];
      a.href = path+'#'+section;
    } else {
      a.href = path+'?lang='+locale+(anchor ? '#'+anchor : '');
    }
  });
}
function applyLanguage() {
  document.documentElement.lang = locale;
  languagePicker.value = locale;
  document.querySelector('.language span').textContent = ['简体','繁體','EN','日本語'][locales.indexOf(locale)];
  localize.forEach(update => update());
  window.dispatchEvent(new Event('site-language'));
}
languagePicker.onchange = () => {
  locale = languagePicker.value;
  try { localStorage.setItem(choiceKey,locale); } catch {}
  const url = new URL(location.href);
  url.searchParams.set('lang',locale);
  try { history.replaceState(null,'',url); } catch {}
  applyLanguage();
};
applyLanguage();
