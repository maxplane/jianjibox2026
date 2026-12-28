// The App generators own the four language sections. Keep their copy intact.
const indexBox = one('.doc-index');
const indexList = one('.doc-index div');
const sections = all('.doc-copy > [lang]');
const compact = matchMedia('(max-width: 820px)');
const cards = section => [...section.querySelectorAll('.card')];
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
  reading = activeCards[0]?.getBoundingClientRect().top <= 125 ? active : -1;
}, true);
function trackSection() {
  let current = 0;
  while (current+1 < activeCards.length && activeCards[current+1].getBoundingClientRect().top < 125) current++;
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
  document.title = one('.doc-title h1').textContent+' · JianjiBox';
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
});
displayDocument();
window.addEventListener('load', () => {
  if (targetSection()?.id === location.hash.slice(1)) window.scrollTo({top:0,behavior:'instant'});
});
