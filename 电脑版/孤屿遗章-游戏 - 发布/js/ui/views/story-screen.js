/* 全屏漫画使用面板的时间控制，画面与操作区覆盖整个游戏视口。 */
const StoryScreen = (() => {
  const warmed=new Map();
  const lowBandwidth = () => navigator.connection?.saveData || /2g/.test(navigator.connection?.effectiveType || '');
  function prefetch(scene) {
    const frame=scene?.frames?.[0];
    if (!frame || lowBandwidth()) return;
    for (const src of [frame.art, frame.companion].filter(Boolean)) {
      if (warmed.has(src)) continue;
      const img = new Image();
      img.fetchPriority = 'low';
      img.src = src;
      warmed.set(src, img);
      if (warmed.size > 2) warmed.delete(warmed.keys().next().value);
      img.decode?.().catch(() => {
        if (warmed.get(src) === img) warmed.delete(src);
      });
    }
  }
  function mount(root, cfg, select, leave, colored) {
    const {frames, title} = cfg.cinematic;
    const en = Locale.current() === 'en';
    const palette = cfg.tint === 'linghui' ? ' story-linghui' : colored ? ' story-colored' : '';
    const t = value => typeof value === 'string' ? Locale.text(value) : value[en ? 'en' : 'zh'];
    const text = (zh, english) => en ? english : zh;
    root.innerHTML = `
      <section class="story-screen${palette}" role="dialog" aria-modal="true" aria-labelledby="story-title" data-no-translate>
        <h2 id="story-title" class="story-sr"></h2>
        <output class="story-count story-sr" aria-live="off"></output>
        <div class="story-tools">
          <button type="button" data-story-skip hidden></button>
          <button type="button" data-story-leave hidden></button>
        </div>
        <div class="story-stage">
          <div class="story-art"></div>
          <button type="button" class="story-hit" aria-describedby="story-caption"></button>
          <button type="button" class="story-hotspot" hidden></button>
          <aside class="story-detail" hidden role="region" aria-labelledby="story-detail-title">
            <h3 id="story-detail-title"></h3><p></p><button type="button" data-story-detail-close></button>
          </aside>
        </div>
        <div class="story-overlay-copy">
          <p id="story-caption" aria-live="polite"></p>
          <div class="story-controls"></div>
        </div>
      </section>`;
    const screen = root.firstElementChild;
    const get = selector => screen.querySelector(selector);
    const art = get('.story-art');
    const hit = get('.story-hit');
    const hotspot = get('.story-hotspot');
    const detail = get('.story-detail');
    const closeDetail = get('[data-story-detail-close]');
    const controls = get('.story-controls');
    const leaveButton = get('[data-story-leave]');
    const titleNode = get('#story-title');
    titleNode.textContent = t(title);
    leaveButton.title = cfg.leaveLabel ? t(cfg.leaveLabel) : text('退出', 'Leave');
    leaveButton.setAttribute('aria-label', leaveButton.title);
    if(cfg.cinematic===StoryScenes.opening){
      leaveButton.classList.add('land-now');
      leaveButton.textContent=leaveButton.title;
    }
    const skip = get('[data-story-skip]');
    if (cfg.skipLabel) {
      skip.title = t(cfg.skipLabel);
      skip.setAttribute('aria-label', skip.title);
      skip.onclick = () => select(0);
    }
    leaveButton.onclick = leave;
    leaveButton.hidden = !cfg.canLeave;
    closeDetail.textContent = text('收起', 'Close');
    const motion = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let index = 0;
    let currentImage;
    const preloaded = new Map();
    const background=document.querySelector('#scene-img,#map-img');
    if (background?.complete && background.naturalWidth) {
      const source=background.currentSrc||background.src;
      art.style.setProperty('--story-base','url('+JSON.stringify(source)+')');
    }
    let start;
    let dragged = false;
    let turning = false;

    function picture(frame, priority) {
      const plate = document.createElement('div');
      plate.className = frame.companion ? 'story-plate story-diptych' : 'story-plate';
      const requests = [frame.art, frame.companion].filter(Boolean).map(src => {
        const img = new Image();
        img.alt = '';
        img.draggable = false;
        img.decoding = 'async';
        img.fetchPriority = priority;
        img.classList.add('story-art-pending');
        if (src === frame.art && frame.focus) img.style.objectPosition = 'center ' + frame.focus;
        plate.append(img);

        const decode = url => {
          if (img.decode) {
            img.src = url;
            return img.decode();
          }
          return new Promise((resolve, reject) => {
            img.onload = resolve;
            img.onerror = reject;
            img.src = url;
          });
        };
        return decode(src)
          .catch(() => src === frame.art && frame.fallback ? decode(frame.fallback) : Promise.reject())
          .then(() => img.classList.remove('story-art-pending'), () => {});
      });
      return {plate, ready: Promise.all(requests)};
    }

    function frameAt(position, priority) {
      if (!preloaded.has(position)) preloaded.set(position, picture(frames[position], priority));
      return preloaded.get(position);
    }

    async function advance() {
      if (turning || index >= frames.length - 1 || !detail.hidden) return;
      turning = true;
      const previous = currentImage;
      const next = frameAt(index + 1, 'auto');
      for (const img of next.plate.querySelectorAll('img')) img.fetchPriority = 'auto';
      let timer;
      try {
        // Keep this panel interactive if the next illustration stalls or fails.
        await Promise.race([next.ready, new Promise(resolve => { timer = setTimeout(resolve, 1800); })]);
      } finally {
        clearTimeout(timer);
      }
      if (!screen.isConnected || !detail.hidden) {
        turning = false;
        return;
      }
      index++;
      draw();
      (index < frames.length - 1 ? hit : get('[data-story-choice]')).focus({preventScroll:true});
      if (motion && currentImage.animate) {
        previous.classList.add('story-outgoing');
        currentImage.animate([{transform:'translateY(100%)'}, {transform:'translateY(0)'}],
          {duration:290, easing:'cubic-bezier(.2,.75,.3,1)'}).finished.then(finish, finish);
        previous.animate([{transform:'translateY(0)'}, {transform:'translateY(-100%)'}],
          {duration:290, easing:'cubic-bezier(.2,.75,.3,1)'});
      } else finish();
      function finish() { previous.remove(); turning = false; }
    }

    function closeInspection() {
      detail.hidden = true;
      controls.inert = false;
      skip.disabled = false;
      hotspot.hidden = false;
      hit.disabled = index === frames.length - 1;
      hotspot.focus({preventScroll:true});
    }

    function button(label, activate) {
      const node = document.createElement('button');
      node.type = 'button';
      node.textContent = t(label);
      node.onclick = activate;
      controls.append(node);
      return node;
    }

    function draw() {
      const frame = frames[index];
      currentImage = frameAt(index, 'high').plate;
      art.append(currentImage);
      preloaded.delete(index);
      if (frames[index + 1]) frameAt(index + 1, 'auto');
      if (frames[index + 2] && !lowBandwidth()) frameAt(index + 2, 'low');
      get('.story-count').textContent = (index + 1) + ' / ' + frames.length;
      get('#story-caption').textContent = t(frame.caption);
      hit.setAttribute('aria-label', text('下一格', 'Next panel'));
      hit.disabled = index === frames.length - 1;
      hotspot.hidden = !frame.inspect;
      if (frame.inspect) {
        hotspot.title = t(frame.inspect.label);
        hotspot.setAttribute('aria-label', hotspot.title);
        hotspot.style.setProperty('--hot-x', frame.inspect.x + '%');
        hotspot.style.setProperty('--hot-y', frame.inspect.y + '%');
        hotspot.onclick = () => {
          if (turning) return;
          get('#story-detail-title').textContent = t(frame.inspect.title);
          detail.querySelector('p').textContent = t(frame.inspect.note);
          detail.hidden = false;
          controls.inert = true;
          skip.disabled = true;
          hotspot.hidden = true;
          hit.disabled = true;
          closeDetail.focus({preventScroll:true});
        };
      }
      controls.replaceChildren();
      skip.hidden = !cfg.skipLabel || hit.disabled;
      if (index === frames.length - 1) {
        cfg.choices.forEach((choice, n) => {
          if (n === cfg.leaveChoice) return;
          const node = button(choice.label, () => select(n));
          node.dataset.storyChoice = n;
          if (cfg.skipLabel && n === 0) {
            node.className = 'story-engage';
            node.setAttribute('aria-label', node.textContent);
            node.title = node.textContent;
            node.innerHTML = '<svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m4 3 3 1 11 12-2 2L5 6zM3 20l5-5m-3-2 5 5M20 3l-3 1-4 5m-4 4-3 3m9-1 6 6m-2-8-5 5"/></svg>';
          }
          if (choice.hint) {
            const hint = document.createElement('small');
            hint.textContent = t(choice.hint);
            node.append(hint);
          }
        });
      }
    }

    hit.onpointerdown = event => { start = event; dragged = false; };
    hit.onpointermove = event => {
      if (start && Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY) > 11) dragged = true;
    };
    hit.onpointerup = event => {
      if (start && Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY) > 11) dragged = true;
      start = null;
    };
    hit.onpointercancel = () => { start = null; dragged = true; };
    hit.onclick = event => { if (!dragged || !event.detail) advance(); };
    closeDetail.onclick = closeInspection;
    const back = () => {
      if (!detail.hidden) closeInspection();
      else if (cfg.canLeave) leave();
    };
    screen.onkeydown = event => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        back();
      }
      if (event.key === 'ArrowDown' || event.key === 'ArrowRight' ||
          (event.target === screen && (event.key === 'Enter' || event.key === ' '))) {
        event.preventDefault();
        advance();
      }
      if (event.key !== 'Tab') return;
      const buttons = [...screen.querySelectorAll('button')].filter(b => !b.disabled && b.getClientRects().length);
      if (buttons.length && (!screen.contains(document.activeElement) || document.activeElement === buttons[event.shiftKey ? 0 : buttons.length - 1])) {
        event.preventDefault();
        buttons[event.shiftKey ? buttons.length - 1 : 0].focus();
      }
    };
    draw();
    screen.tabIndex = -1;
    screen.focus({preventScroll:true});
    return back;
  }
  return {mount,prefetch};
})();

