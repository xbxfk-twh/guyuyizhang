/* 只在玩家主动打开时交给浏览器。表单归 TapTap 管理，不在本地模拟送达。 */
const IslandLetter=(()=>{
  const url='https://www.taptap.cn/survey/6b2d55bad27b93fd8a752c44';
  const L=(zh,en)=>Locale.current()==='en'?en:zh;
  const bottle='<img alt="" src="assets/img/ui/letter.webp" draggable="false">';
  function entry(){
    return `<button type="button" data-open-letter class="letter-invite" data-no-translate>
      ${bottle}
      <span><b>${L('给作者提建议','Write to the developer')}</b>
      <small>${L('哪儿不好用？你想怎么改？','What felt awkward? How would you change it?')}</small></span>
      <svg aria-hidden="true" viewBox="0 0 32 20" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M1 10h28m-9-8 9 8-9 8"/></svg>
    </button>`;
  }
  function view(){
    return `<section class="letter" data-no-translate>
      <aside><h2>${L('给作者提建议','Write to the developer')}</h2>
      <p>${L('哪儿卡住了？跟我说说当时点了什么。','Where did you get stuck? Tell me what you tried and what happened.')}</p>
      ${bottle}</aside>
      <div class="letter-side">
        <div class="letter-form">
          <div><h3>${L('你想在岛上添点什么？','What would you add to the island?')}</h3>
            <p>${L('想到什么就写什么，几句话就好。','A couple of lines are plenty.')}</p>
            <a id="letter-open" href="${url}" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">${L('去 TapTap 写建议','Open TapTap form')} <span aria-hidden="true">↗</span></a>
          </div>
          <figure><img src="assets/img/ui/letter-code.png" alt="${L('建议表二维码','QR code for feedback')}"><figcaption>${L('也可以扫码','Or scan to write')}</figcaption></figure>
        </div>
        <p class="letter-privacy">${L('我能看到建议、TapTap ID 和提交时间。别填联系方式、密码或存档码。','I can see your note, TapTap ID and submission time. Keep contact details, passwords and save codes private.')}</p>
        <div class="letter-link"><input readonly spellcheck="false" inputmode="none" aria-label="${L('建议表网址','Feedback link')}" value="${url}"><button type="button" id="letter-copy">${L('复制网址','Copy link')}</button></div>
        <small class="letter-result" role="status" aria-live="polite">${L('点不开？试试复制网址到浏览器。','If the form won’t open, copy the link into your browser.')}</small>
      </div>
    </section>`;
  }
  function bindCopy(btn,input,address,onCopy){
    if(!btn||!input)return;
    const select=()=>{input.focus({preventScroll:true});input.select();input.setSelectionRange(0,input.value.length);};
    input.onclick=select;
    btn.onclick=async()=>{
      if(btn.disabled)return;
      btn.disabled=true;
      let ok=false;
      try{
        if(navigator.clipboard?.writeText){
          try{await navigator.clipboard.writeText(address);ok=true;}catch{}
        }
        if(!btn.isConnected)return;
        if(!ok){select();try{ok=!!document.execCommand('copy');}catch{}}
        onCopy(ok);
      }finally{btn.disabled=false;}
    };
  }
  function bind(root){
    const msg=root.querySelector('.letter-result');
    bindCopy(root.querySelector('#letter-copy'),root.querySelector('.letter-link input'),url,ok=>{
      msg.textContent=ok?L('复制好了。粘贴到浏览器就能写。','Link copied. Paste it in your browser.'):
        L('选中上面的网址，按 Ctrl + C 复制。','Select the address and hold to copy, or press Ctrl+C.');
    });
  }
  return Object.freeze({entry,view,bind,bindCopy});
})();
