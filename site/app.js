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
document.addEventListener('click', e => {
  if (!e.target.closest('header')) toggleMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && one('nav').classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});

function setScene(scene) {
  document.body.dataset.scene = scene;
  all('[data-theme]').forEach(el => el.setAttribute('aria-pressed', String(el.dataset.theme === scene)));
}
all('[data-theme]').forEach(el => el.onclick = () => setScene(el.dataset.theme));

// This preview never persists information or requests notification permission.
if (one('.device')) {
  const items = [
    ['上午 8:00','维生素 D','1 粒','早餐后',26],
    ['中午 12:30','钙片','1 片','午餐后',12],
    ['晚上 8:00','复合维生素','1 粒','晚餐后',18]
  ];
  const state = items.map(() => '');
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
    start.nodeValue = t(finished() ? '重新体验' : state.some(Boolean) ? '继续体验' : initialLabel);
    tabs.forEach((el,i) => el.setAttribute('aria-pressed', String(i===panel)));
    const title = ['早上好！','家庭药箱','打卡记录','设置'][panel];
    const subtitle = ['今天的用药安排','今日余量 · 示例批次','今天 · 演示记录','仅调整网页预览'][panel];
    let html = '<div class="hello">'+t(title)+'</div><p class="quote">'+t(subtitle)+'</p>';

    if (panel===0 || panel===2) {
      const rows = items.map(([time,name,dose,when],i) => {
        if (complete(i) !== (panel===2)) return '';
        const label = state[i] || '打卡';
        const summary = pill(i)+'<div><b>'+t(name)+'</b><small>'+t(dose)+' · '+t(when)+'</small></div>';
        return '<div class="time">'+t(time)+'</div>'+(panel===0 ?
          '<button class="dose" data-dose="'+i+'">'+summary+'<span class="action">'+t(label)+'</span></button>' :
          '<div class="dose">'+summary+'<strong class="action '+(label==='已打卡'?'done':'')+'">'+t(label)+'</strong></div>');
      }).join('');
      html += rows || note(panel===2?'暂无记录，回到「今日」试试打卡。':'今天的提醒都已处理。');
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
    one('.sheet').innerHTML = '<b>'+t('确认打卡')+'</b>'+t(items[index][1])+' · '+items[index][2]+
      '<button data-action="已打卡">'+t('打卡')+'</button><button data-action="稍后">'+t('稍后提醒')+'</button><button data-action="已跳过">'+t('跳过')+'</button><button data-close>'+t('取消')+'</button><small>'+t('网页演示 · 不会发送真实提醒')+'</small>';
    one('.device').scrollIntoView({block:'nearest'});
    one('[data-action]').focus({preventScroll:true});
  }
  function closeSheet() {
    shade.hidden = true;
    content.inert = one('.dock').inert = false;
    if (returnTo?.isConnected) returnTo.focus({preventScroll:true});
  }
  one('#try').onclick = e => {
    if (finished()) state.fill('');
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
      closeSheet();
    }
    if ('panel' in d) panel=+d.panel;
    if ('history' in d) panel=2;
    if ('reset' in d) {
      state.fill('');
      panel=0;
    }
    if ('size' in d) content.classList.toggle('big');
    if ('switch' in d) setScene(({morning:'forest',forest:'night',night:'morning'})[document.body.dataset.scene]);
    render();
    if ('action' in d) {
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
  const soundButtons = all('.listen,.grille');
  const renderBox = one('.render-box');
  let context, tone, timer, remaining = 0;
  function setSound(on) {
    soundButtons.forEach(button => button.setAttribute('aria-pressed', String(on)));
    const label = t(on ? '停止试听' : '试听蜂鸣');
    one('.listen').textContent = label;
    one('.grille').setAttribute('aria-label', label);
  }
  function silence() {
    remaining = 0;
    clearInterval(timer);
    if (tone) tone.stop();
    tone = null;
    setSound(false);
  }
  function beep() {
    if (!remaining || document.hidden || demo.dataset.light === 'off') return;
    // Use one timer for the preview. Seeking the CSS animation can itself
    // emit an iteration event, so never trigger a beep from that event.
    for (const light of renderBox.getAnimations({subtree:true})) {
      if (light.animationName === 'led') light.currentTime = 0;
    }
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const now = context.currentTime;
    oscillator.frequency.value = 1040;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(.055, now + .01);
    gain.gain.linearRampToValueAtTime(0, now + .18);
    oscillator.connect(gain).connect(context.destination);
    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
      if (tone === oscillator && remaining === 0) silence();
    };
    tone = oscillator;
    oscillator.start();
    oscillator.stop(now + .19);
    remaining--;
  }
  soundButtons.forEach(button => button.onclick = async () => {
    if (remaining || tone) return silence();
    if (demo.dataset.light === 'off') modes[0].click();
    try {
      context ??= new AudioContext();
      remaining = 5;
      setSound(true);
      await context.resume();
      if (!remaining) return;
      timer = setInterval(beep, 1000);
      beep();
    } catch {
      silence();
      setNote('浏览器无法播放声音，仍可查看灯光演示。');
    }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) silence(); });
  window.addEventListener('pagehide', silence);
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) silence();
  }).observe(demo);
  let lastNote = '绿灯闪烁，提醒你查看 D4 药格。';
  function setNote(message) {
    lastNote = message;
    one('#light-note').textContent = t(message);
  }
  window.addEventListener('site-language', () => {
    setSound(Boolean(remaining || tone));
    setNote(lastNote);
  });
  function showLight(mode, message) {
    if (mode === 'off') silence();
    demo.dataset.light = mode;
    key.disabled = mode === 'off';
    modes.forEach(el => el.setAttribute('aria-pressed', String(el.dataset.mode === mode)));
    setNote(message);
  }
  modes.forEach(button => button.onclick = () => {
    const mode = button.dataset.mode;
    showLight(mode, [
      '绿灯闪烁，提醒你查看 D4 药格。',
      '橙灯闪烁，手机已打卡，等待确认。',
      '红灯闪烁，提醒已超时。请先核对用药记录。'
    ][mode]);
  });
  key.onclick = () => showLight('off', '模拟确认完成，灯光已熄灭。选择上方状态可再次体验。');
}

const example = one('.example');
if (example) {
  const choices = all('.example button[data-people]');
  for (const button of choices) {
    button.onclick = () => {
      example.dataset.people = button.dataset.people;
      choices.forEach(el => el.setAttribute('aria-pressed', String(el === button)));
      all('.example p').forEach((el, i) => el.hidden = i !== choices.indexOf(button));
    };
  }
}
