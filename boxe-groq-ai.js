/* BOXÉ WORLD AI — Groq server-side edition
 * API key remains in Supabase Edge Function secrets; never exposed to browser.
 */
(() => {
  'use strict';
  const ENDPOINT = 'https://gghcqenaqkpjkoltlkqc.supabase.co/functions/v1/boxe-groq-chat';
  const PUBLIC_KEY = 'sb_publishable_nB6k385gFiVs8W-yIRbrww_F0UB65fb';
  const STORE_KEY = 'boxe_local_ai_chat_v1';
  let busy = false;
  let chat = [];
  const style = document.createElement('style');
  style.textContent = `
    #boxeLocalAiFab{position:fixed;right:14px;bottom:calc(108px + env(safe-area-inset-bottom));z-index:9998;border:0;border-radius:999px;padding:12px 16px;background:linear-gradient(120deg,#ff9b52,#e9512e);color:#fff;font-weight:900;box-shadow:0 8px 24px #a64b2c38;font-size:13px}
    #boxeLocalAiPanel{position:fixed;z-index:9999;right:10px;bottom:145px;width:min(390px,calc(100vw - 20px));height:min(560px,calc(100dvh - 175px));background:#fffaf6;border:1px solid #f0d9ca;border-radius:20px;box-shadow:0 18px 55px #4b261f35;display:none;overflow:hidden;color:#34251f;font-family:inherit}
    #boxeLocalAiPanel.open{display:flex;flex-direction:column}
    #boxeLocalAiPanel .bl-head{padding:13px 15px;background:linear-gradient(110deg,#fff0df,#ffe7d9);display:flex;align-items:center;justify-content:space-between;gap:8px;border-bottom:1px solid #f0ded2}
    #boxeLocalAiPanel .bl-head b{font-size:14px}.bl-sub{font-size:10px;color:#927568;margin-top:2px}
    #boxeLocalAiPanel .bl-close{font-size:23px;color:#815b4b;padding:0 5px}
    #boxeLocalAiPanel .bl-status{padding:8px 13px;background:#fff7ef;border-bottom:1px solid #f3e5dc;font-size:11px;color:#8b634e;min-height:32px}
    .boxe-ai-progress{padding:8px 13px;background:#fffaf6;border-bottom:1px solid #f3e5dc}.boxe-ai-track{height:8px;border-radius:20px;background:#f2e5dd;overflow:hidden}.boxe-ai-fill{height:100%;width:0;background:linear-gradient(90deg,#ffad62,#e95732);border-radius:20px;transition:width .2s}.boxe-ai-progress-line{display:flex;justify-content:space-between;gap:8px;margin-top:5px;font-size:10px;color:#927568}
    #boxeLocalAiPanel .bl-log{flex:1;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:9px}
    #boxeLocalAiPanel .bl-msg{max-width:88%;padding:10px 12px;border-radius:14px;font-size:12px;line-height:1.65;white-space:pre-wrap;overflow-wrap:anywhere}
    #boxeLocalAiPanel .bl-msg.user{align-self:flex-end;background:#ffe6d7;color:#713b27;border-bottom-right-radius:5px}
    #boxeLocalAiPanel .bl-msg.bot{align-self:flex-start;background:#fff;border:1px solid #f0e5dd;color:#49382f;border-bottom-left-radius:5px}
    #boxeLocalAiPanel .bl-compose{display:flex;gap:7px;padding:10px;border-top:1px solid #f0e1d7;background:#fff}
    #boxeLocalAiInput{min-width:0;flex:1;resize:none;border:1px solid #ead8cd;border-radius:12px;padding:10px;font:inherit;font-size:12px;max-height:90px;outline:none}
    #boxeLocalAiSend{border:0;border-radius:12px;padding:0 14px;background:#e95a32;color:#fff;font-weight:900}
    #boxeLocalAiSend:disabled{opacity:.45}#boxeLocalAiPanel .bl-note{font-size:9px;color:#9a8377;padding:0 12px 8px;background:#fff}
    @media(max-width:420px){#boxeLocalAiFab{bottom:calc(108px + env(safe-area-inset-bottom));right:12px}#boxeLocalAiPanel{bottom:calc(158px + env(safe-area-inset-bottom));height:min(520px,calc(100dvh - 180px))}}
  `;
  document.head.appendChild(style);
  const fab=document.createElement('button');fab.id='boxeLocalAiFab';fab.type='button';fab.textContent='✨ AI 助手';fab.setAttribute('aria-label','打开 BOXÉ WORLD AI 助手');
  const panel=document.createElement('section');panel.id='boxeLocalAiPanel';panel.setAttribute('aria-label','BOXÉ WORLD AI 助手');
  panel.innerHTML=`
    <div class="bl-head"><div><b>BOXÉ WORLD AI 助手</b><div class="bl-sub">Groq 云端 AI · 免费额度优先</div></div><button class="bl-close" type="button" aria-label="关闭">×</button></div>
    <div class="bl-status" id="boxeLocalAiStatus">正在检查 AI 服务…</div>
    <div class="boxe-ai-progress"><div class="boxe-ai-track"><div class="boxe-ai-fill" id="boxeLocalAiProgressFill"></div></div><div class="boxe-ai-progress-line"><span id="boxeLocalAiProgressText">连接服务器</span><b id="boxeLocalAiProgressPct">0%</b></div></div>
    <div class="bl-log" id="boxeLocalAiLog"><div class="bl-msg bot">你好！我是 BOXÉ WORLD AI 助手。可以问我游戏规则、积分、盲盒和发货流程。</div></div>
    <div class="bl-compose"><textarea id="boxeLocalAiInput" rows="1" maxlength="1200" placeholder="输入你想问的问题…"></textarea><button id="boxeLocalAiSend" type="button">发送</button></div>
    <div class="bl-note">AI 回答仅供参考；余额、抽奖、订单和物流以系统实时数据为准。达到免费额度时会暂停，不会自动升级付费。</div>`;
  document.body.append(fab,panel);
  const $=id=>document.getElementById(id);
  const setStatus=s=>{if($('boxeLocalAiStatus'))$('boxeLocalAiStatus').textContent=s;const x=$('boxeAiSettingsStatus');if(x)x.textContent=s;};
  const progress=(pct,label)=>{const f=$('boxeLocalAiProgressFill'),p=$('boxeLocalAiProgressPct'),t=$('boxeLocalAiProgressText');if(f)f.style.width=pct+'%';if(p)p.textContent=pct+'%';if(t)t.textContent=label;const sf=$('boxeAiSettingsProgressFill'),sp=$('boxeAiSettingsProgressPct'),st=$('boxeAiSettingsProgressText');if(sf)sf.style.width=pct+'%';if(sp)sp.textContent=pct+'%';if(st)st.textContent=label;};
  const addMessage=(role,content)=>{const n=document.createElement('div');n.className='bl-msg '+(role==='user'?'user':'bot');n.textContent=content;$('boxeLocalAiLog').appendChild(n);$('boxeLocalAiLog').scrollTop=$('boxeLocalAiLog').scrollHeight;return n;};
  const persist=()=>{try{localStorage.setItem(STORE_KEY,JSON.stringify(chat.slice(-12)));}catch(_){}};
  try{const saved=JSON.parse(localStorage.getItem(STORE_KEY)||'[]');if(Array.isArray(saved)){chat=saved.filter(x=>x&&['user','assistant'].includes(x.role)&&typeof x.content==='string').slice(-12);chat.forEach(x=>addMessage(x.role==='assistant'?'bot':'user',x.content));}}catch(_){}
  async function getSession(){const client=window.boxeSupabase;if(!client?.auth)return null;const {data,error}=await client.auth.getSession();if(error)throw error;return data?.session||null;}
  async function checkService(){try{progress(35,'检查云端 AI');const r=await fetch(ENDPOINT,{headers:{apikey:PUBLIC_KEY}});const d=await r.json();if(!r.ok||!d.configured)throw new Error(d.configured===false?'服务器还未读取到 GROQ_API_KEY，请检查 Supabase Secret。':'AI 服务暂时不可用。');progress(100,'Groq AI 已就绪');setStatus('Groq AI 已连接 · 免费额度优先');return true;}catch(e){progress(0,'连接失败');setStatus(e.message||'AI 服务连接失败，请稍后重试。');return false;}}
  async function sendMessage(){const input=$('boxeLocalAiInput'),send=$('boxeLocalAiSend');const text=(input.value||'').trim();if(!text||busy)return;busy=true;send.disabled=true;input.value='';addMessage('user',text);chat.push({role:'user',content:text});persist();const pending=addMessage('assistant','正在连接 Groq AI…');try{const session=await getSession();if(!session?.access_token)throw new Error('请先登录 BOXÉ WORLD 云端账号，再使用 AI 助手。');setStatus('正在请求 Groq AI…');progress(65,'AI 正在生成回答');const response=await fetch(ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json','apikey':PUBLIC_KEY,'Authorization':'Bearer '+session.access_token},body:JSON.stringify({messages:chat.slice(-8)})});const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||'AI 请求失败，请稍后再试。');const answer=String(data.answer||'').trim();if(!answer)throw new Error('AI 没有返回内容，请重新提问。');pending.textContent=answer;chat.push({role:'assistant',content:answer});persist();progress(100,'Groq AI 已就绪');setStatus('Groq AI 已就绪 · '+(data.model||'云端模型'));}catch(e){pending.textContent=e.message||'本次请求失败，请稍后重试。';setStatus(e.message||'AI 请求失败');progress(0,'等待重试');}finally{busy=false;send.disabled=false;$('boxeLocalAiLog').scrollTop=$('boxeLocalAiLog').scrollHeight;}}
  fab.addEventListener('click',()=>panel.classList.toggle('open'));panel.querySelector('.bl-close').addEventListener('click',()=>panel.classList.remove('open'));$('boxeLocalAiSend').addEventListener('click',sendMessage);$('boxeLocalAiInput').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendMessage();}});
  window.boxeLocalAI={start:()=>checkService(),ask:prompt=>{panel.classList.add('open');$('boxeLocalAiInput').value=String(prompt||'').slice(0,1200);sendMessage();},getState:()=>({status:'remote',ready:true,provider:'Groq'})};
  document.addEventListener('click',e=>{const b=e.target.closest('[data-act="downloadLocalAI"]');if(!b)return;e.preventDefault();b.disabled=true;setStatus('正在连接 Groq AI…');checkService().finally(()=>{b.disabled=false;});});
  fab.hidden=true;const updateVisibility=()=>{const app=document.getElementById('app'),auth=document.getElementById('auth');const appVisible=app&&getComputedStyle(app).display!=='none'&&app.offsetWidth>0;const authVisible=auth&&auth.classList.contains('show');fab.hidden=!(appVisible&&!authVisible);if(!appVisible||authVisible)panel.classList.remove('open');};
  new MutationObserver(updateVisibility).observe(document.body,{subtree:true,attributes:true,attributeFilter:['style','class']});updateVisibility();checkService();
})();