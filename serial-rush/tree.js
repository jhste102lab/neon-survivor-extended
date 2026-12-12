(() => {
  let selected, preview, previousFocus;
  const point = '<i class="tree-point" aria-hidden="true"></i>';
  const lock = `<svg class="tree-lock" viewBox="0 0 16 18" aria-hidden="true">
    <path fill="none" stroke="currentColor" stroke-width="2" d="M4 9V6a4 4 0 0 1 8 0v3"/>
    <path fill="currentColor" d="M1 8h14v9H1z"/><path stroke="#211833" stroke-width="2" d="M8 11v3"/>
  </svg>`;
  const seal = `<svg class="tree-seal" viewBox="0 0 260 260" fill="none" stroke="currentColor" aria-hidden="true">
    <circle cx="130" cy="130" r="127"/><circle cx="130" cy="130" r="121" stroke-width="5" stroke-dasharray="1 7"/>
    <circle cx="130" cy="130" r="114"/><circle cx="130" cy="130" r="83"/>
    <path d="M130 3 157 65 220 40 196 103 257 130 196 157 220 220 157 196 130 257 103 196 40 220 65 157 3 130 65 103 40 40 103 65Z"/>
    <path d="M130 16 244 130 130 244 16 130Z M49 49H211V211H49Z"/>
  </svg>`;

  function pick(item, evolved = levels[item.id] >= 2) {
    selected = item;
    preview = evolved;
  }

  function initial(items) {
    return items.find(item => levels[item.id] === 2 && canBuy(item.id)) ||
      items.find(item => levels[item.id] === 1) || items.find(item => canBuy(item.id)) ||
      items.find(item => levels[item.id]) || items[0];
  }

  function map(items) {
    let paths = '', nodes = '';
    items.forEach((item, i) => {
      const { id, name, evo, icon } = item;
      const lv = levels[id], active = item === selected;
      const x = i % 2 ? 1 : -1, y = i < 2 ? -1 : 1;
      const sibling = items.some(other => other !== item && levels[other.id]);
      const charged = lv === 2 && sibling;
      const origin = lv ? 'owned' : 'empty';
      const end = lv === 3 ? 'owned' : charged ? 'charged' : 'empty';
      paths += `<g transform="translate(50 50) scale(${x} ${y})">
        <path class="tree-line ${origin}" d="M0 0H6L18 12H19"/>
        <path class="tree-line ${end}" d="M19 12H25L34 21V36"/>
        <path class="tree-joint ${end}" d="M34 21l1.6 1.6-1.6 1.6-1.6-1.6Z"/>
      </g>`;
      for (const evolved of [false, true]) {
        const owned = evolved ? lv === 3 : lv > 0;
        const ready = canBuy(id) && (evolved ? charged : lv < 2);
        const picked = active && preview === evolved;
        const title = evolved ? evo : name;
        let badge = '';
        if (evolved && !owned && !charged) badge = lock;
        else if (ready) badge = '<b class="tree-plus">+</b>';
        else if (owned && evolved) badge = '<b class="tree-plus">✓</b>';
        nodes += `<button class="tree-node ${evolved ? 'tree-evolution' : ''} ${owned ? 'tree-owned' : ''} ${ready || (evolved && charged) ? 'tree-ready' : ''}"
          data-item="${id}" data-form="${+evolved}" aria-pressed="${picked}"
          aria-label="${title}, ${owned ? `Lv.${evolved ? 3 : Math.min(lv, 2)}` : ready ? '획득 가능' : '미획득'}"
          style="left:${50 + x * (evolved ? 34 : 19)}%;top:${50 + y * (evolved ? 36 : 12)}%">
          <span class="tree-gem">${iconHTML(icon + (evolved ? 12 : 0))}</span>${badge}
          ${evolved ? '' : `<span class="tree-name">${name}</span><span class="tree-ranks"><i class="${lv ? 'on' : ''}"></i><i class="${lv >= 2 ? 'on' : ''}"></i></span>`}
        </button>`;
      }
    });
    return `<div class="tree-map">${seal}
      <svg class="tree-paths" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${paths}</svg>
      <svg class="tree-core" viewBox="0 0 48 48" aria-hidden="true">
        <path fill="#201732" stroke="#e8b66c" stroke-width="2" d="M24 1 47 24 24 47 1 24Z"/>
        <path fill="#ffc979" d="M13 21 24 7 35 21 30 32H18Z"/><path stroke="#502c36" stroke-width="2" d="M24 8V22"/>
        <circle cx="24" cy="22" r="3" fill="#48345b"/><path stroke="#fff1c6" stroke-width="3" d="M18 35H30"/>
      </svg>${nodes}</div>`;
  }

  function detail(items) {
    const { id, name, evo, icon, hint, plus } = selected;
    const lv = levels[id], other = items.filter(item => item !== selected);
    const hasPartner = other.some(item => levels[item.id]);
    const evolve = preview || lv >= 2;
    let recipe;
    if (!evolve) {
      recipe = `<button class="tree-link" data-item="${id}" data-form="1">→ <span>${iconHTML(icon + 12)}</span>${evo}</button>`;
    } else if (lv < 3) {
      recipe = `<div class="tree-recipe">
        <button data-item="${id}" data-form="0" class="${lv >= 2 ? 'tree-met' : ''}" aria-label="${name} 2단계">${iconHTML(icon)}<b>Ⅱ</b></button>+
        ${other.map(item => `<button data-item="${item.id}" data-form="0" class="${levels[item.id] ? 'tree-met' : ''}" aria-label="${item.name} 선택">${iconHTML(item.icon)}</button>`).join('')}
        <small class="${hasPartner ? 'tree-met' : ''}">${hasPartner ? '✓' : '중 1'}</small>
      </div>`;
    } else recipe = `<div class="tree-done">진화 완료</div>`;
    return `<div class="tree-info" aria-live="polite">
      <span class="tree-detail-icon">${iconHTML(icon + (preview ? 12 : 0))}</span>
      <div><strong>${preview ? evo : name}</strong><b>${preview ? '진화' : lv ? `Lv.${Math.min(lv, 2)}` : '기본'}</b>
        <div class="tree-hint">${preview ? plus : hint}</div></div>
      </div><div class="tree-actions">${recipe}
      ${lv === 3 ? '' : `<button class="tree-buy" data-action="buy" ${canBuy(id) ? '' : 'disabled'}>
        ${preview && lv < 2 ? `<span>${iconHTML(icon)}</span>` : ''}${['획득','강화','진화'][lv]} ${point}1
      </button>`}</div>`;
  }

  function render(focus) {
    const tree = document.getElementById('tree');
    tree.onkeydown = event => {
      if (event.key !== 'Tab') return;
      const first = tree.querySelector('[data-action="enemies"]');
      const last = tree.querySelector('[data-action="back"]');
      if (event.target !== (event.shiftKey ? first : last)) return;
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    };
    const items = ITEMS.filter(item => item.branch === selected.branch);
    tree.innerHTML = `<div class="tree-frame" role="dialog" aria-modal="true" aria-label="무기 트리">
      <header class="tree-top"><strong>무기 트리</strong><span aria-label="보유 포인트 ${points}">${point}${points}</span>
        <button data-action="enemies"><svg viewBox="0 0 22 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M11 5Q6 2 1 3v13q5-1 10 2 5-3 10-2V3q-5-1-10 2v13"/></svg>적 도감</button>
      </header>
      <nav class="tree-tabs" aria-label="무기 계열">${BRANCHES.map((title, n) => `<button data-branch="${n}" aria-pressed="${selected.branch === n}">${title}<span>${ITEMS.filter(item => item.branch === n).map(item => `<i class="${levels[item.id] ? 'on' : ''}"></i>`).join('')}</span></button>`).join('')}</nav>
      ${map(items)}<div class="tree-detail">${detail(items)}</div>
      <button class="tree-back" data-action="back">${beforeTree==='home'?'처음으로':beforeTree==='break'?'뒤로':'전투로'} ${points ? `<span>남은 ${point}${points}</span>` : ''}<b>›</b></button>
    </div>`;
    const target = focus && tree.querySelector(focus);
    (target || tree.querySelector('.tree-node[aria-pressed=true]')).focus({ preventScroll: true });
  }

  function handle(event) {
    const btn = event.target.closest('button');
    if (!btn) return;
    const { action, item, form, branch } = btn.dataset;
    if (action === 'back') return window.leaveTree();
    if (action === 'enemies') return window.showEnemies();
    if (action === 'buy') {
      if (!window.buy(selected.id)) return;
      if (!points) return window.leaveTree();
      preview = levels[selected.id] === 3;
      render();
    } else if (item) {
      pick(ITEMS.find(entry => entry.id === item), form === '1');
      window.fx('select');
      render();
    } else if (branch != null && selected.branch !== +branch) {
      pick(initial(ITEMS.filter(entry => entry.branch === +branch)));
      window.fx('select');
      render(`[data-branch="${branch}"]`);
    }
  }

  window.Tree = {
    get selectedId() { return selected?.id; },
    open(preferredId) {
      const tree = document.getElementById('tree');
      if (tree.hidden) previousFocus = document.activeElement;
      pick(ITEMS.find(item => item.id === preferredId) || selected || initial(ITEMS));
      tree.hidden = false;
      tree.onclick = handle;
      render();
    },
    close() {
      const tree = document.getElementById('tree');
      tree.hidden = true;
      tree.onclick = null;
      tree.replaceChildren();
      previousFocus?.focus({ preventScroll: true });
      previousFocus = null;
    }
  };
})();
