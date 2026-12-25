const Locale = (() => {
  const key = 'guyuyizhang_language';
  const supported = ['zh', 'en'];
  const isAndroid = location.hostname === 'appassets.androidplatform.net';
  const channel = window.GUYU_CHANNEL || 'taptap';
  const defaultLanguage = isAndroid || window.GUYU_OFFICIAL_WEB || ['steam','taptap'].includes(channel) ? 'zh' : 'en';
  let preference;
  try { preference = localStorage.getItem(key); } catch (_) {}
  let language = supported.includes(preference) ? preference : defaultLanguage;
  let dictionary, pattern, observer, englishRequest, initialRequest;
  let selection = 0;
  let queued = false;
  const pendingRoots = new Set();

  const originals=new WeakMap(), attrs=new WeakMap();
  const punctuation={'。':'. ','，':', ','、':', ','：':': ','；':'; ','？':'? ','！':'! ','（':'(','）':')'};
  function text(value){
    if(language==='zh'||!pattern||!/[\u3400-\u9fff]/.test(value))return value;
    return String(value).replace(pattern,k=>' '+dictionary[k]+' ')
      .replace(/\bDay\s*(\d+)\s*days\b/g,'Day $1')
      .replace(/[。，、：；？！（）]/g,k=>punctuation[k])
      .replace(/ +/g,' ').replace(/ ([,.;:!?)])/g,'$1').replace(/\( /g,'(').trim();
  }
  function syncText(node,value){
    const raw=String(value??''),owner=node.nodeType===3?node.parentElement:node;
    const output=owner?.closest('script,style,textarea,input,.tt,[data-no-translate]')?raw:text(raw);
    const target=node.nodeType===3?node:(node.childNodes.length===1&&node.firstChild.nodeType===3?node.firstChild:null);
    if(target){originals.set(target,{raw,output});if(target.nodeValue!==output)target.nodeValue=output;}
    else{if(node.textContent!==output)node.textContent=output;if(node.firstChild?.nodeType===3)originals.set(node.firstChild,{raw,output});}
  }
  function syncAttribute(el,key,value){
    const raw=String(value),output=el.closest('[data-no-translate]')?raw:text(raw),record=attrs.get(el)||{};record[key]={raw,output};attrs.set(el,record);if(el.getAttribute(key)!==output)el.setAttribute(key,output);
  }
  function visit(root){
    if(!root||root.nodeType!==1)return;
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),nodes=[];let node;
    while(node=walker.nextNode())nodes.push(node);
    for(const n of nodes){if(n.parentElement?.closest('script,style,textarea,input,.tt,[data-no-translate]'))continue;
      const previous=originals.get(n),raw=previous&&n.nodeValue===previous.output?previous.raw:n.nodeValue;
      const output=text(raw);originals.set(n,{raw,output});if(n.nodeValue!==output)n.nodeValue=output;
    }
    for(const el of [root,...root.querySelectorAll('[title],[aria-label],[placeholder],[alt]')]){
      if(el.closest('[data-no-translate]'))continue;
      let record=attrs.get(el)||{};
      for(const key of ['title','aria-label','placeholder','alt']){if(!el.hasAttribute(key))continue;const value=el.getAttribute(key),p=record[key],raw=p&&value===p.output?p.raw:value,output=text(raw);record[key]={raw,output};if(value!==output)el.setAttribute(key,output);}
      attrs.set(el,record);
    }
  }
  function installEnglish(entries) {
    entries = {...entries, '休息 1 小时':'Rest 1 hour','休息 2 小时':'Rest 2 hours','休息 3 小时':'Rest 3 hours','快捷保存':'Quick save','键鼠操作':'Controls',
      '邮箱 · 兑换 · 键鼠操作':'Mail · Codes · Controls',
      '单击物品或按回车存取一份。右键或 Shift + 回车可选择数量。':'Click or press Enter to move one. Right-click or Shift + Enter to select a quantity.',
      '方向键浏览，按左右方向到边缘可跨栏。':'Use arrow keys to browse. At an edge, left and right switch panes.'};
    dictionary = entries;
    const keys = Object.keys(entries).filter(Boolean).sort((a, b) => b.length - a.length);
    pattern = new RegExp(keys.map(value => value.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&')).join('|'), 'g');
  }

  function loadEnglish() {
    if (dictionary) return Promise.resolve(true);
    if (englishRequest) return englishRequest;
    englishRequest = new Promise(resolve => {
      const script = document.createElement('script');
      const version = window.BUILD_VER;
      script.src = 'js/i18n.js' + (version ? '?v=' + encodeURIComponent(version) : '');
      const timeout = setTimeout(() => finish(false), 8000);
      function finish(ok) {
        clearTimeout(timeout);
        script.onload = script.onerror = null;
        script.remove();
        englishRequest = null;
        resolve(ok);
      }
      script.onload = () => finish(Boolean(dictionary));
      script.onerror = () => finish(false);
      document.head.append(script);
    });
    return englishRequest;
  }

  function onMutations(records) {
    for (const {target} of records) {
      const root = target.nodeType === 3 ? target.parentElement : target;
      if (root) pendingRoots.add(root);
    }
    if (queued) return;
    queued = true;
    queueMicrotask(() => {
      queued = false;
      const roots = [...pendingRoots];
      pendingRoots.clear();
      if (language !== 'en') return;
      for (const root of roots) {
        if (root.isConnected && !roots.some(other => other !== root && other.contains(root))) visit(root);
      }
    });
  }

  function label() { return language === 'zh' ? 'Switch to English' : '切换为中文'; }
  function buttonText() { return language === 'zh' ? 'EN' : '中'; }
  function control() {
    return '<button type="button" class="language-control" data-language-toggle data-no-translate aria-label="' +
      label() + '">' + buttonText() + '</button>';
  }

  function apply() {
    observer?.disconnect();
    document.documentElement.lang = language === 'en' ? 'en' : 'zh-CN';
    document.documentElement.dataset.language = language;
    document.title = language === 'en' ? 'Isle of Lost Chapters — Survival Adventure' : '孤屿遗章 · 黑白沉浸式文字生存';
    if (channel==='steam') {
      document.title += language==='zh'?' · PC 试玩版':' · PC Playtest';
      const badge=document.querySelector('.steam-stamp');
      if(badge)badge.textContent='PC   /   '+(language==='zh'?'试玩版':'Playtest')+'  '+window.BUILD_VER.split('-')[0]+'   ·   F1';
    }
    if (dictionary) visit(document.body);
    for (const button of document.querySelectorAll('[data-language-toggle]')) {
      button.textContent = buttonText();
      button.setAttribute('aria-label', label());
      button.removeAttribute('title');
    }
    if (language === 'en' && dictionary) {
      observer ||= new MutationObserver(onMutations);
      observer.observe(document.body, {
        subtree: true, childList: true, characterData: true, attributes: true,
        attributeFilter: ['title', 'aria-label', 'placeholder', 'alt']
      });
    }
  }

  function set(value) {
    if (!supported.includes(value)) return false;
    const request = ++selection;
    const select = () => {
      if (request !== selection) return false;
      language = value;
      try { localStorage.setItem(key, value); } catch (_) {}
      apply();
      window.dispatchEvent?.(new Event('guyu-language-changed'));
      return true;
    };
    return value === 'en' && !dictionary ? loadEnglish().then(ok => ok && select()) : select();
  }

  function ready() {
    if (!initialRequest) {
      const request = selection;
      initialRequest = language === 'en' && !dictionary
        ? loadEnglish().then(ok => {
            if (!ok && request === selection) language = 'zh';
            apply();
          })
        : (apply(), Promise.resolve());
    }
    return initialRequest;
  }

  document.addEventListener('click', async event => {
    const button = event.target.closest?.('[data-language-toggle]');
    if (!button) return;
    button.disabled = true;
    try {
      if (!await set(language === 'zh' ? 'en' : 'zh')) button.title = '英文加载失败，点击重试';
    } finally {
      button.disabled = false;
    }
  });

  return {text, set, apply, ready, control, syncText, syncAttribute, translate: visit,
    current: () => language, installEnglish};
})();
window.Locale = Locale;
