/* Steam 货摊。交易由原货架按钮和数量弹窗完成，浏览、输入、取消不修改库存。 */
const PCMerchant = (() => {
  const actions = new WeakMap();
  const t = (zh, en) => Locale.current() === 'zh' ? zh : en;

  function register(button, batch) {
    actions.set(button, batch);
    button.setAttribute('aria-keyshortcuts','Shift+Enter');
  }

  function bindGoods(goods) {
    const buttons = [...goods.querySelectorAll('button')].filter(b => actions.has(b));
    if (!buttons.length) return;
    const hint = document.createElement('div');
    hint.className = 'pc-trade-hint';
    hint.setAttribute('data-no-translate', '');
    hint.textContent = t('单击交易 1 件　·　右键或 Shift + Enter 选数量　·　方向键浏览',
                         'Click for one · Right-click or Shift + Enter for quantity · Arrow keys to browse');
    goods.querySelector('.pc-trade-hint')?.remove();
    const anchor = goods.querySelector('.tabs,.wallet-bar,.modal-title');
    if (anchor) anchor.after(hint);
    else goods.prepend(hint);

    goods.oncontextmenu = event => {
      const card = event.target.closest('.trade-card');
      if (!card) return;
      const button = buttons.find(b => card.contains(b));
      if (!button) return;
      event.preventDefault();
      if (!button.disabled && event.button === 2) actions.get(button)();
    };
    goods.onkeydown = event => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
      const btn = event.target;
      if (!actions.has(btn) || btn.disabled) return;
      if (event.key === 'Enter' && (event.shiftKey || event.repeat)) {
        event.preventDefault();
        if (!event.repeat) actions.get(btn)();
        return;
      }
      if (!event.key.startsWith('Arrow') || event.shiftKey) return;
      const enabled = buttons.filter(b => b.isConnected && !b.disabled && b.offsetHeight);
      const origin = btn.getBoundingClientRect();
      const vertical = ['ArrowUp','ArrowDown'].includes(event.key);
      const sign = ['ArrowUp','ArrowLeft'].includes(event.key) ? -1 : 1;
      let next, nearest = Infinity;
      for (const other of enabled) {
        const rect = other.getBoundingClientRect();
        const dy = rect.y - origin.y, dx = rect.x - origin.x;
        const distance = sign * (vertical ? dy : dx);
        if (distance < 4 || (!vertical && Math.abs(dy) > origin.height / 2)) continue;
        const cost = distance + (vertical ? Math.abs(dx) : 0);
        if (cost < nearest) { next = other; nearest = cost; }
      }
      event.preventDefault();
      next?.focus();
    };
  }

  function bindQuantity(m, cfg) {
    if (!['buy','sell','exchange'].includes(cfg?.kind)) return;
    const slider=m.querySelector('#batchn-n'), confirm=m.querySelector('#batchn-do');
    if (!slider || !confirm) return;
    const panel=slider.closest('.modal-content');
    if (panel.querySelector('.pc-trade-count')) return;
    panel.classList.add('pc-trade-order');
    const input = document.createElement('input');
    input.type='number'; input.className='pc-trade-count';
    input.min=slider.min; input.max=slider.max; input.step='1';
    input.setAttribute('aria-label',t('交易数量','Quantity'));
    slider.after(input);
    const line = document.createElement('div');
    line.setAttribute('data-no-translate','');
    line.setAttribute('role','status');
    line.className='pc-trade-total';
    panel.querySelector('.modal-actions').before(line);
    const max=Number(slider.max);
    const unit=cfg.kind==='sell' ? cfg.saleUnit : 0;
    function refresh(){
      const valid=input.validity.valid && Number.isInteger(input.valueAsNumber);
      confirm.disabled=!valid;
      input.setAttribute('aria-invalid',String(!valid));
      const n=input.valueAsNumber;
      if (!valid) line.textContent=t('请输入整数 ','Enter a whole number ')+ '1 – '+max;
      else if (unit) line.textContent=t('合计收入 ','Total proceeds ')+n*unit+t(' 贝壳',' shells');
      else if (cfg.kind==='buy') {
        const balance=Game.tradeFunds(cfg.currency)-n*cfg._unit;
        const currency=cfg.currency==='coin'?t(' 金币',' gold'):t(' 贝壳',' shells');
        line.textContent=t('预计余款 ','Projected balance ')+balance+currency;
      } else if (cfg.kind==='exchange') {
        line.textContent=t('支付 ','Cost ')+(cfg.dir==='coin'?n+t(' 金币',' gold'):n*Game.SHELL_PER_COIN+t(' 贝壳',' shells'));
      }else line.textContent=t('数量上限 ','Maximum ')+max;
    }
    slider.addEventListener('input',()=>{input.value=slider.value;refresh();});
    input.oninput=()=>{
      if (input.validity.valid && Number.isInteger(input.valueAsNumber)){
        slider.value=input.value;
        slider.dispatchEvent(new Event('input',{bubbles:true}));
      }else refresh();
    };
    panel.addEventListener('keydown',event=>{
      if(event.key==='Enter' && event.repeat)event.preventDefault();
    });
    input.onkeydown=e=>{
      if(e.key==='Escape'){e.preventDefault();m.querySelector('#modal-close')?.click();}
      if(e.key==='Enter'){e.preventDefault();if(!confirm.disabled)confirm.focus();}
    };
    slider.value='1';
    slider.dispatchEvent(new Event('input',{bubbles:true}));
    input.focus({preventScroll:true});
    input.select();
  }

  function bind(m,kind,cfg){
    if (kind==='batchn') return bindQuantity(m,cfg);
    const goods=m.querySelector('.merchant-goods');
    if(goods) bindGoods(goods);
  }
  return Object.freeze({register,bind});
})();
