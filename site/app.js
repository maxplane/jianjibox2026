const one = s => document.querySelector(s);
const all = s => [...document.querySelectorAll(s)];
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
  const reset = '<button class="setting" data-reset>重置演示</button>';
  const note = text => '<p class="note">'+text+'</p>';
  const start = one('#try').lastChild;
  const initialLabel = start.nodeValue;
  const complete = i => ['已打卡','已跳过'].includes(state[i]);
  const finished = () => state.every((_, i) => complete(i));
  function render() {
    start.nodeValue = finished() ? '重新体验' : state.some(Boolean) ? '继续体验' : initialLabel;
    tabs.forEach((el,i) => el.setAttribute('aria-pressed', String(i===panel)));
    const title = ['早上好！','家庭药箱','打卡记录','设置'][panel];
    const subtitle = ['给忙碌的一天，留一点从容。','今日余量 · 示例批次','今天 · 演示记录','仅调整网页预览'][panel];
    let html = '<div class="hello">'+title+'</div><p class="quote">'+subtitle+'</p>';

    if (panel===0 || panel===2) {
      const rows = items.map(([time,name,dose,when],i) => {
        if (complete(i) !== (panel===2)) return '';
        const label = state[i] || '打卡';
        const summary = pill(i)+'<div><b>'+name+'</b><small>'+dose+' · '+when+'</small></div>';
        return '<div class="time">'+time+'</div>'+(panel===0 ?
          '<button class="dose" data-dose="'+i+'">'+summary+'<span class="action">'+label+'</span></button>' :
          '<div class="dose">'+summary+'<strong class="action '+(label==='已打卡'?'done':'')+'">'+label+'</strong></div>');
      }).join('');
      html += rows || note(panel===2?'暂无记录，回到「今日」试试打卡。':'今天的提醒都已处理。');
      if (panel===0 && state.some((_,i)=>complete(i))) html += '<button class="setting" data-history>查看打卡记录 →</button>';
      if (!rows || (panel===2 && rows)) html += reset;
    } else if (panel===1) {
      html += items.map(([,name,dose,,qty],i) =>
        '<div class="dose">'+pill(i)+'<div><b>'+name+'</b><small>批次 1</small></div><b style="margin-left:auto">'+
        (qty-Number(state[i]==='已打卡'))+dose.slice(1)+'</b></div>').join('<br>')+note('完成打卡后，余量随之更新。');
    } else {
      html += '<button class="setting" data-size>大字模式 · '+(content.classList.contains('big')?'开':'关')+'</button>'+
        '<button class="setting" data-switch>切换背景主题</button>'+reset;
    }
    content.innerHTML = html;
    content.scrollTop = 0;
  }
  function choose(index,origin) {
    returnTo = origin;
    selected = index;
    shade.hidden = false;
    content.inert = one('.dock').inert = true;
    one('.sheet').innerHTML = '<b>确认打卡</b>'+items[index][1]+' · '+items[index][2]+
      '<button data-action="已打卡">打卡</button><button data-action="稍后">稍后提醒</button><button data-action="已跳过">跳过</button><button data-close>取消</button><small>网页演示 · 不会发送真实提醒</small>';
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
      const label = d.action==='稍后'?'已选择稍后提醒':d.action+' · 已写入演示记录';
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
  render();
}
const demo = one('.demo-box');
if (demo) {
  const key = one('.confirm-key');
  const modes = all('[data-mode]');
  function showLight(mode, message) {
    demo.dataset.light = mode;
    key.disabled = mode === 'off';
    modes.forEach(el => el.setAttribute('aria-pressed', String(el.dataset.mode === mode)));
    one('#light-note').textContent = message;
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
