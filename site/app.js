const one = s => document.querySelector(s);
const all = s => [...document.querySelectorAll(s)];
// Enable only after the public listing is available.
const appStore = { available: false, url: 'https://apps.apple.com/app/id6800207752' };
// Only an external group's public URL belongs here, never a personal invitation.
const testFlightInvite = 'https://testflight.apple.com/join/N8u9ytDf';
function showBeta() {
  const open = /^https:\/\/testflight\.apple\.com\/join\/[a-zA-Z0-9]+$/.test(testFlightInvite);
  const heading = one('#download h2');
  const action = one('#download .solid');
  const install = one('#download .link');
  const email = 'jianjibox@outlook.com';
  const message = t('我想参加简记药箱的 TestFlight 测试。');
  one('.get-app strong').textContent = t(open ? '加入测试' : '申请测试');
  one('.get-app span').textContent = 'TestFlight';
  one('.get-app').href = open ? testFlightInvite : '#download';
  heading.textContent = t('试用简记药箱');
  heading.nextElementSibling.textContent = t(open
    ? '在 iPhone 上安装 Apple 的 TestFlight，然后打开简记药箱的邀请链接，接受邀请并安装测试版。'
    : '发送邮件申请邀请。收到邀请后，在 iPhone 上安装 TestFlight，打开邀请邮件中的链接即可加入。');
  let note = one('#download small');
  if (!note) {
    note = document.createElement('small');
    heading.parentElement.append(note);
  }
  note.textContent = open ? t('名额与版本状态以 TestFlight 显示为准。')
    : email + ' · ' + t('请勿在申请邮件中填写用药信息。');
  action.textContent = t(open ? '加入简记药箱测试 ↗' : '邮件申请邀请');
  action.href = open ? testFlightInvite : 'mailto:' + email + '?subject=' +
    encodeURIComponent('JianjiBox TestFlight') + '&body=' + encodeURIComponent(message);
  install.textContent = t('安装 TestFlight ↗');
  install.href = 'https://apps.apple.com/app/testflight/id899247664';
}
function updateDownload() {
  if (!appStore.available) return showBeta();
  const download = one('.get-app');
  download.href = appStore.url;
  download.querySelector('span').textContent = 'App Store ↗';
  one('#download h2 + p').textContent = t('在 iPhone 上打开 App Store，下载简记药箱。');
  const link = one('#download .solid');
  link.href = appStore.url;
  link.textContent = t('前往 App Store ↗');
}
updateDownload();
window.addEventListener('site-language', updateDownload);
const menu = one('#menu');
function toggleMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  one('nav').classList.toggle('open', open);
}
menu.onclick = () => toggleMenu(!one('nav').classList.contains('open'));
one('#nav').addEventListener('click', event => {
  if (event.target.closest('a')) toggleMenu(false);
});
document.addEventListener('click', e => {
  if (!e.target.closest('header')) toggleMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && one('nav').classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});

const theme = one('#theme');
const systemTheme = matchMedia('(prefers-color-scheme: dark)');
const themeKey = 'jianjibox.theme';
function applyTheme() {
  document.body.dataset.scene = theme.value === 'auto'
    ? (systemTheme.matches ? 'night' : 'forest') : theme.value;
}
try {
  const saved = localStorage.getItem(themeKey);
  if (['forest','night'].includes(saved)) theme.value = saved;
} catch {}
theme.onchange = () => {
  applyTheme();
  try { localStorage.setItem(themeKey, theme.value); } catch {}
};
systemTheme.addEventListener('change', applyTheme);
window.addEventListener('storage', event => {
  if (event.key !== themeKey) return;
  theme.value = ['forest','night'].includes(event.newValue) ? event.newValue : 'auto';
  applyTheme();
});
applyTheme();

// Placeholders remain inert until the official account URLs are available.
const social = document.createElement('div');
social.className = 'social';
for (const [name, icon, url] of [
  ['X', 'x', ''],
  ['抖音', 'tiktok', ''],
  ['小红书', 'xiaohongshu', ''],
  ['TikTok', 'tiktok', '']
]) {
  const link = document.createElement('a');
  link.className = 'social-' + name;
  link.setAttribute('aria-label', name);
  link.title = name;
  if (url) link.href = url;
  else link.setAttribute('aria-disabled', 'true');
  const image = new Image();
  image.alt = '';
  image.src = 'site/' + icon + '.svg';
  link.append(image);
  social.append(link);
}
one('footer .legal').append(social);

const angleImage = one('.angle-image');
if (angleImage) {
  const angles = all('[data-angle]');
  const descriptions = all('.angle-copy p');
  const labels = ['侧面可见托盘下方的折叠支架','透明翻盖','斜前方看宽幅透光确认键'];
  function updateAngle() {
    const index = Number(angleImage.dataset.view || 0);
    angleImage.setAttribute('aria-label', t(labels[index]));
    angles.forEach((item, i) => {
      item.setAttribute('aria-pressed', String(index === i));
      descriptions[i].hidden = index !== i;
    });
  }
  angles.forEach(button => button.onclick = () => {
    angleImage.dataset.view = button.dataset.angle;
    updateAngle();
  });
  window.addEventListener('site-language', updateAngle);
  updateAngle();
}

// This preview never persists information or requests notification permission.
if (one('.device')) {
  const items = [
    ['上午 8:00','维生素 D','1 粒','早餐后',26],
    ['中午 12:30','钙片','1 片','午餐后',12],
    ['晚上 8:00','复合维生素','1 粒','晚餐后',18]
  ];
  const state = items.map(() => '');
  const loggedAt = items.map(() => '');
  const devices = all('[data-device]');
  const locations = ['D1', 'D2', 'D4'];
  let useBox = devices.length > 0 && location.hash === '#box';
  let panel = 0, selected = 0, returnTo;
  const shade = one('.shade'), content = one('.phone-content');
  const tabs = all('[data-panel]');
  const pill = i => '<span class="pill p' + i + '" aria-hidden="true"></span>';
  const reset = () => '<button class="setting" data-reset>'+t('重置演示')+'</button>';
  const note = text => '<p class="note">'+t(text)+'</p>';
  const start = one('#try').lastChild;
  const initialLabel = document.body.classList.contains('index') ? '体验打卡' : '试试打卡';
  const complete = i => ['已打卡','已跳过'].includes(state[i]);
  const finished = () => state.every((_, i) => complete(i));
  function render() {
    devices.forEach(button => {
      button.setAttribute('aria-pressed', String((button.dataset.device === 'box') === useBox));
    });
    all('[data-method]').forEach(article => {
      article.hidden = (article.dataset.method === 'box') !== useBox;
    });
    start.nodeValue = t(finished() ? '重新体验' : state.some(Boolean) ? '继续体验' : initialLabel);
    tabs.forEach((el,i) => el.setAttribute('aria-pressed', String(i===panel)));
    const title = ['早上好！','家庭药箱','打卡记录','设置'][panel];
    const subtitle = ['今天的用药安排','今日余量 · 示例批次','今天 · 演示记录','仅调整网页预览'][panel];
    let html = '<div class="hello">'+t(title)+'</div><p class="quote">'+t(subtitle)+'</p>';

    if (panel===0 || panel===2) {
      const rows = items.map(([time,name,dose,when],i) => {
        if (complete(i) !== (panel===2)) return '';
        const label = state[i] || '打卡';
        const location = useBox && panel===0 ? '<small>'+t('实体药盒')+' · '+locations[i]+'</small>' : '';
        const summary = pill(i)+'<div><b>'+t(name)+'</b><small>'+t(dose)+' · '+t(when)+'</small>'+location+'</div>';
        const stamp = panel===2 && loggedAt[i] ? ' · '+t('打卡时间')+' '+loggedAt[i] : '';
        return '<div class="time">'+t(time)+stamp+'</div>'+(panel===0 ?
          '<button class="dose" data-dose="'+i+'">'+summary+'<span class="action">'+t(label)+'</span></button>' :
          '<div class="dose">'+summary+'<strong class="action '+(label==='已打卡'?'done':'')+'">'+t(label)+'</strong></div>');
      }).join('');
      html += rows || note(panel===2?'暂无记录，回到「今日」试试打卡。':'今天的提醒都已处理。');
      if (panel===0 && state.includes('等待确认')) html += note('点「等待确认」完成确认或撤回。');
      if (panel===0 && state.some((_,i)=>complete(i))) html += '<button class="setting" data-history>'+t('查看打卡记录 →')+'</button>';
      if (!rows || (panel===2 && rows)) html += reset();
    } else if (panel===1) {
      html += items.map(([,name,dose,,qty],i) =>
        '<div class="dose">'+pill(i)+'<div><b>'+t(name)+'</b><small>'+t('批次 1')+'</small></div><b style="margin-left:auto">'+
        (qty-Number(state[i]==='已打卡'))+(locale==='ja'?'':' ')+t(dose.slice(2))+'</b></div>').join('<br>')+note('完成打卡后，余量随之更新。');
    } else {
      html += '<button class="setting" data-size>'+t('大字模式')+' · '+(content.classList.contains('big')?t('开'):t('关'))+'</button>'+
        '<button class="setting" data-switch>'+t('切换背景主题')+'</button>'+reset();
    }
    content.innerHTML = html;
    content.scrollTop = 0;
  }
  function choose(index,origin) {
    returnTo = origin;
    selected = index;
    shade.hidden = false;
    content.inert = one('.dock').inert = true;
    const pending = state[index]==='等待确认';
    const actions = pending
      ? '<button data-action="已打卡">'+t('确认已完成')+'</button><button data-action="">'+t('撤回打卡')+'</button>'
      : '<button data-action="'+(useBox?'等待确认':'已打卡')+'">'+t('打卡')+'</button><button data-action="稍后">'+t('稍后提醒')+'</button><button data-action="已跳过">'+t('跳过')+'</button>';
    one('.sheet').innerHTML = '<b>'+t(pending?'等待确认':'确认打卡')+'</b>'+t(items[index][1])+' · '+t(items[index][2])+
      actions+'<button data-close>'+t('取消')+'</button><small>'+t(pending?'确认前不扣库存，也不写入记录。':'网页演示 · 不会发送真实提醒')+'</small>';
    one('.device').scrollIntoView({block:'nearest'});
    one('[data-action]').focus({preventScroll:true});
  }
  function closeSheet() {
    shade.hidden = true;
    content.inert = one('.dock').inert = false;
    if (returnTo?.isConnected) returnTo.focus({preventScroll:true});
  }
  function resetDemo() {
    state.fill('');
    loggedAt.fill('');
    panel = 0;
  }
  devices.forEach(button => button.onclick = () => {
    const next = button.dataset.device === 'box';
    if (next === useBox) return;
    if (!shade.hidden) closeSheet();
    useBox = next;
    resetDemo();
    render();
  });
  if (devices.length) {
    window.addEventListener('hashchange', () => {
      const target = devices.find(button => '#' + button.id === location.hash);
      if (target) target.click();
    });
  }
  one('#try').onclick = e => {
    if (finished()) resetDemo();
    panel = 0;
    render();
    choose(+one('[data-dose]').dataset.dose, e.currentTarget);
  };
  one('.device').onclick = e => {
    if (e.target===shade) return closeSheet();
    const button=e.target.closest('button');
    if(!button) return;
    const d=button.dataset;
    if ('dose' in d) return choose(+d.dose,button);
    if ('close' in d) return closeSheet();
    if ('action' in d) {
      state[selected]=d.action;
      if (d.action==='已打卡') {
        loggedAt[selected]=new Date().toLocaleTimeString(locale,{hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
      }
      closeSheet();
    }
    if ('panel' in d) panel=+d.panel;
    if ('history' in d) panel=2;
    if ('reset' in d) resetDemo();
    if ('size' in d) content.classList.toggle('big');
    if ('switch' in d) {
      theme.value = document.body.dataset.scene === 'forest' ? 'night' : 'forest';
      theme.onchange();
    }
    render();
    if (d.action && d.action !== '等待确认') {
      const label = d.action==='稍后'?t('已选择稍后提醒'):t(d.action)+' · '+t('已写入演示记录');
      const el = document.createElement('div');
      el.className='feedback';
      el.setAttribute('role','status');
      el.textContent=label;
      content.append(el);
      setTimeout(()=>el.remove(),2000);
    }
  };
  document.addEventListener('keydown', e => {
    if (shade.hidden) return;
    if (e.key==='Escape') closeSheet();
    if (e.key==='Tab') {
      const buttons = all('.sheet button');
      if (document.activeElement === buttons[e.shiftKey ? 0 : buttons.length-1]) {
        e.preventDefault();
        buttons[e.shiftKey ? buttons.length-1 : 0].focus();
      }
    }
  });
  window.addEventListener('site-language', () => {
    if (!shade.hidden) closeSheet();
    render();
  });
  render();
}
const demo = one('.demo-box');
if (demo) {
  const key = one('.confirm-key');
  const modes = all('[data-mode]');
  const choices = all('[data-sound]');
  const renderBox = one('.render-box');
  const notes = [
    '绿灯闪烁，提醒你查看 D4 药格。',
    '橙灯闪烁，手机已打卡，等待确认。',
    '红灯闪烁，提醒已超时。请先核对用药记录。'
  ];
  const cache = new Map();
  let context, active, source, timer, request, lastNote = notes[0];
  function setNote(message) {
    lastNote = message;
    one('#light-note').textContent = t(message);
  }
  window.addEventListener('site-language', () => setNote(lastNote));
  function stop() {
    clearTimeout(timer);
    request?.abort();
    request = null;
    if (source) {
      source.onended = null;
      source.stop();
      source.disconnect();
      source = null;
    }
    active?.setAttribute('aria-pressed', 'false');
    active?.removeAttribute('aria-busy');
    active = null;
  }
  function showLight(mode, message) {
    stop();
    demo.dataset.light = mode;
    key.disabled = mode === 'off';
    modes.forEach(el => el.setAttribute('aria-pressed', String(el.dataset.mode === mode)));
    setNote(message);
  }
  modes.forEach(button => button.onclick = () => showLight(button.dataset.mode, notes[button.dataset.mode]));
  key.onclick = () => showLight('off', '模拟确认完成，灯光已熄灭。选择上方状态可再次体验。');

  function morning() {
    // Keep the original 1040 Hz, 10 ms attack and 180 ms decay.
    const rate = context.sampleRate;
    const buffer = context.createBuffer(1, Math.ceil(rate * .19), rate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) {
      const time = i / rate;
      const envelope = Math.max(0, Math.min(time / .01, (.18 - time) / .17));
      samples[i] = .055 * envelope * Math.sin(2 * Math.PI * 1040 * time);
    }
    return buffer;
  }
  async function loadSound(name, signal) {
    if (cache.has(name)) return cache.get(name);
    if (name === 'morning') return morning();
    const response = await fetch('site/audio/' + name + '.mp3', {signal});
    if (!response.ok) throw new Error('Audio unavailable');
    const buffer = await context.decodeAudioData(await response.arrayBuffer());
    cache.set(name, buffer);
    return buffer;
  }
  function play(buffer, count) {
    if (document.hidden) return stop();
    const node = context.createBufferSource();
    source = node;
    source.buffer = buffer;
    source.connect(context.destination);
    source.onended = () => {
      node.disconnect();
      if (source !== node) return;
      source = null;
      if (count === 1) stop();
    };
    // Each onset resets both LED masks, respecting reduced motion.
    for (const light of renderBox.getAnimations({subtree:true})) {
      if (light.animationName === 'led') light.currentTime = 0;
    }
    source.start();
    if (count > 1) timer = setTimeout(() => play(buffer, count - 1), Math.ceil(buffer.duration) * 1000);
  }
  choices.forEach(button => button.onclick = async () => {
    const same = active === button;
    stop();
    if (same) return;
    const voice = button.closest('.voices');
    // A due-dose voice must never accompany an overdue or pending confirmation.
    if (voice || key.disabled) showLight('0', notes[0]);
    else setNote(notes[demo.dataset.light]);
    active = button;
    active.setAttribute('aria-pressed', 'true');
    active.setAttribute('aria-busy', 'true');
    request = new AbortController();
    const {signal} = request;
    const name = button.dataset.sound;
    try {
      context ??= new AudioContext();
      const [, buffer] = await Promise.all([context.resume(), loadSound(name, signal)]);
      if (signal.aborted) return;
      button.removeAttribute('aria-busy');
      play(buffer, voice ? 1 : name === 'morning' ? 5 : 3);
    } catch {
      if (signal.aborted) return;
      stop();
      setNote('浏览器无法播放声音，仍可查看灯光演示。');
    }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  window.addEventListener('pagehide', stop);
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) stop();
  }).observe(demo.closest(".sound-demo"));
}
