// Keep this web-only introduction outside the four generated manual sections.
function addFamilyBanner() {
  const banner = one('.help .doc-title');
  if (!banner) return;
  const title = banner.querySelector('h1');
  const copy = {
    'zh-Hans': [
      '父母省心，儿女安心。',
      '周末，帮父母把下周的药分好，也可以教他们按星期和时间自己分装。在手机上设好提醒，到了时间，对应的药格会亮。',
      '父母吃完药，按一下发光的「确认」键。用你的手机绑定药盒并开启远程同步后，出门在外也能看到他们的打卡记录。',
      '查看实体药盒', '设置用药提醒', '药盒概念效果图'
    ],
    'zh-Hant': [
      '父母省心，兒女安心。',
      '週末，幫父母把下週的藥分好，也可以教他們依星期和時間自己分裝。在手機上設好提醒，時間一到，對應的藥格會亮。',
      '父母吃完藥，按一下發光的「確認」鍵。用你的手機綁定藥盒並開啟遠端同步後，出門在外也能看到他們的打卡紀錄。',
      '查看實體藥盒', '設定用藥提醒', '藥盒概念示意圖'
    ],
    en: [
      'A weekly routine you can share',
      'Help your parents sort a week of medication by day and time. Set reminders on your phone. When a dose is due, the right compartment lights up.',
      'After taking their medication, your parents press the lit button to check in. Pair the box with your phone and turn on remote sync to see their check-ins while you’re away.',
      'Explore the pill box', 'Set reminders', 'Pill box concept'
    ],
    ja: [
      '離れていても、家族に安心を',
      '週に一度、ご両親と一緒に曜日と時間ごとにお薬を分けましょう。スマホで設定した時間になると、ピルボックスが光で開ける場所を知らせます。',
      '服用後は、光っている確認ボタンを押すだけ。ご自身のスマホとピルボックスをペアリングしてリモート同期をオンにすると、外出先でもご両親の服薬記録を確認できます。',
      'ピルボックスを見る', '通知を設定する', '薬箱のコンセプト画像'
    ]
  };
  banner.classList.add('family-guide');
  banner.innerHTML = `
    <div class="guide-copy">
      <h2></h2><p></p><p></p>
      <div class="guide-actions"><a class="solid"><span></span> ↗</a><a class="link"><span></span> ↓</a></div>
    </div>
    <div class="guide-photo">
      <picture><source type="image/webp" media="(max-width: 820px)" srcset="site/story-small.webp"><source type="image/webp" srcset="site/story.webp"><img src="site/story.jpg" alt="" fetchpriority="high"></picture>
      <figure><div class="render-box">
        <picture><source type="image/webp" media="(max-width: 820px)" srcset="site/box-small.webp"><source type="image/webp" srcset="site/box.webp"><img src="site/box.jpg" width="1448" height="1086" alt=""></picture>
      </div><figcaption></figcaption></figure>
    </div>`;
  banner.querySelector('.guide-copy').prepend(title);
  const fields = banner.querySelectorAll('h2,p,.guide-actions span,figcaption');
  function translateBanner() {
    fields.forEach((node, i) => { node.textContent = copy[locale][i]; });
    banner.querySelector('.solid').href = 'box.html?lang=' + locale;
    banner.querySelector('.link').href = '#' + 'stej'[locales.indexOf(locale)] + '3';
    banner.querySelector('.guide-photo > picture img').alt = t('母女在家中一起查看手机');
    banner.querySelector('.render-box img').alt = t('矩形药盒，七列四行，前方是宽幅确认键');
  }
  translateBanner();
  window.addEventListener('site-language', translateBanner);
}
addFamilyBanner();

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
