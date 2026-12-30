// The App generators own the four language sections. Keep their copy intact.
const indexBox = one('.doc-index');
const indexList = one('.doc-index div');
const sections = all('.doc-copy > [lang]');
const compact = matchMedia('(max-width: 820px)');
const cards = section => [...section.querySelectorAll('.card')];
// Keep the generated guide readable without scripts and fold only FAQ pairs on screen.
for (const question of all('.help .doc-copy .card[id$="11"] > h3')) {
  const answer = question.nextElementSibling;
  if (answer?.tagName !== 'P') continue;
  const entry = document.createElement('details');
  const summary = document.createElement('summary');
  summary.textContent = question.textContent;
  question.replaceWith(entry);
  entry.append(summary, answer);
}
window.addEventListener('beforeprint', () => {
  for (const entry of all('.help .doc-copy details:not([open])')) {
    entry.dataset.printOpen = '';
    entry.open = true;
  }
});
window.addEventListener('afterprint', () => {
  for (const entry of all('.help .doc-copy details[data-print-open]')) {
    entry.open = false;
    delete entry.dataset.printOpen;
  }
});
sections.forEach((section, i) => {
  cards(section).forEach((card, n) => {
    if (!card.id) card.id = 'policy-' + locales[i] + '-' + n;
  });
});
function targetSection() {
  return document.getElementById(location.hash.slice(1))?.closest('.doc-copy > [lang]');
}
function layoutIndex() { indexBox.open = !compact.matches; }
layoutIndex();
compact.addEventListener('change', layoutIndex);
indexList.addEventListener('click', () => { if (compact.matches) indexBox.open = false; });
let activeCards = [], active = -1, reading = null;
// A reader can scroll beyond the chapter named in the URL.
languagePicker.addEventListener('change', () => {
  trackSection();
  reading = activeCards[0]?.getBoundingClientRect().top <= 145 ? active : -1;
}, true);
function trackSection() {
  let current = 0;
  while (current+1 < activeCards.length && activeCards[current+1].getBoundingClientRect().top < 145) current++;
  if (current === active) return;
  indexList.children[active]?.removeAttribute('aria-current');
  active = current;
  const link = indexList.children[current];
  link.setAttribute('aria-current','location');
  if (!compact.matches) {
    const rect = link.getBoundingClientRect(), box = indexBox.getBoundingClientRect();
    if (rect.top < box.top || rect.bottom > box.bottom) indexBox.scrollTop += rect.top - box.top - box.height/2;
  }
}
function displayDocument() {
  const section = sections.find(s => s.lang === locale);
  const before = targetSection();
  const anchor = document.getElementById(location.hash.slice(1));
  const n = reading ?? (before ? cards(before).indexOf(anchor) : -1);
  const switching = reading !== null;
  reading = null;
  sections.forEach(s => s.hidden = s !== section);
  activeCards = cards(section);
  active = -1;
  indexList.replaceChildren(...activeCards.map(card => {
    const link = document.createElement('a');
    link.href = '#'+card.id;
    link.textContent = card.querySelector('h2').textContent;
    return link;
  }));
  if (switching || (before && before !== section)) {
    const url = new URL(location.href);
    url.hash = activeCards[n]?.id || section.id;
    history.replaceState(null,'',url);
  }
  for (const link of all('.privacy-cover [data-policy]')) {
    link.href = '#' + activeCards[Number(link.dataset.policy)].id;
  }
  document.title = (one('.privacy-cover') ? t('隐私政策') : one('.doc-title h1').textContent)+' · JianjiBox';
  if (n >= 0) activeCards[n]?.scrollIntoView({behavior:'instant'});
  trackSection();
}
window.addEventListener('scroll',trackSection,{passive:true});
window.addEventListener('site-language',displayDocument);
window.addEventListener('hashchange', () => {
  const section = targetSection();
  if (section && section.lang !== locale) {
    locale = section.lang;
    applyLanguage();
  } else if (section?.id === location.hash.slice(1)) {
    window.scrollTo(0,0);
  }
  trackSection();
});
displayDocument();
window.addEventListener('load', () => {
  if (targetSection()?.id === location.hash.slice(1)) window.scrollTo({top:0,behavior:'instant'});
});
// Search the active language only. Keep queries on the device.
function setupGuideSearch() {
  const host = one('.help .doc-title');
  if (!host) return;
  const input = document.createElement('input');
  input.type = 'search';
  input.autocomplete = 'off';
  const results = document.createElement('div');
  results.className = 'guide-results';
  results.setAttribute('aria-live','polite');
  const shortcuts = document.createElement('div');
  shortcuts.className = 'guide-shortcuts';
  host.append(input, shortcuts, results);
  function search() {
    results.replaceChildren();
    const key = input.value.trim().toLocaleLowerCase();
    if (!key) return;
    for (const card of activeCards) {
      const match = [...card.querySelectorAll('h2,h3,summary,p,li')].find(el => el.textContent.toLocaleLowerCase().includes(key));
      if (!match) continue;
      const link = document.createElement('a');
      link.href = '#'+card.id;
      link.textContent = card.querySelector('h2').textContent;
      if (match.tagName !== 'H2') {
        const excerpt = document.createElement('small');
        const text = match.textContent.trim();
        const start = Math.max(0, text.toLocaleLowerCase().indexOf(key)-24);
        excerpt.textContent = (start?'…':'')+text.slice(start,start+100)+(text.length>start+100?'…':'');
        link.append(excerpt);
      }
      link.onclick = event => {
        event.preventDefault();
        const detail = match.closest('details');
        if (detail) detail.open = true;
        history.pushState(null,'','#'+card.id);
        match.tabIndex = -1;
        match.focus({preventScroll:true});
        match.scrollIntoView({block:'center',behavior:'instant'});
      };
      results.append(link);
    }
    if (!results.children.length) results.textContent = t('没有找到相关内容，请换个关键词。');
  }
  function refreshSearch() {
    input.placeholder = t('搜索手册，例如「撤回」或「库存」');
    input.setAttribute('aria-label', t('搜索用户手册'));
    shortcuts.replaceChildren(...[0,5,9].map(i => {
      const a = document.createElement('a');
      a.href = '#'+activeCards[i].id;
      a.textContent = activeCards[i].querySelector('h2').textContent.replace(/^\d+[.、]\s*/, '');
      return a;
    }));
    search();
  }
  input.addEventListener('input',search);
  input.addEventListener('keydown',event=>{
    if(event.key==='Enter') results.querySelector('a')?.click();
  });
  refreshSearch();
  window.addEventListener('site-language',refreshSearch);
}
setupGuideSearch();
