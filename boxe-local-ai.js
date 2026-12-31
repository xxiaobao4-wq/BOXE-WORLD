/* BOXÉ WORLD Local AI — Qwen 2.5 0.5B Instruct Q8
 * Runs in each player's browser. No API key, no paid endpoint, no account secrets.
 * First use downloads model assets; subsequent use depends on browser cache retention.
 */
(() => {
  'use strict';
  const MODEL_ID = 'onnx-community/Qwen2.5-0.5B-Instruct';
  const LIB_URL = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1';
  const STORE_KEY = 'boxe_local_ai_chat_v1';
  let generator = null;
  let loadingPromise = null;
  let busy = false;
  let runtimeDevice = '尚未检测';
  let chat = [];
  let downloadState = { status: 'idle', progress: 0, file: '', loaded: 0, total: 0 };

  const style = document.createElement('style');
  style.textContent = `
    #boxeLocalAiFab{position:fixed;right:14px;bottom:88px;z-index:9998;border:0;border-radius:999px;padding:12px 16px;background:linear-gradient(120deg,#ff9b52,#e9512e);color:#fff;font-weight:900;box-shadow:0 8px 24px #a64b2c38;font-size:13px}
    #boxeLocalAiPanel{position:fixed;z-index:9999;right:10px;bottom:145px;width:min(390px,calc(100vw - 20px));height:min(560px,calc(100dvh - 175px));background:#fffaf6;border:1px solid #f0d9ca;border-radius:20px;box-shadow:0 18px 55px #4b261f35;display:none;overflow:hidden;color:#34251f;font-family:inherit}
    #boxeLocalAiPanel.open{display:flex;flex-direction:column}
    #boxeLocalAiPanel .bl-head{padding:13px 15px;background:linear-gradient(110deg,#fff0df,#ffe7d9);display:flex;align-items:center;justify-content:space-between;gap:8px;border-bottom:1px solid #f0ded2}
    #boxeLocalAiPanel .bl-head b{font-size:14px}
    #boxeLocalAiPanel .bl-sub{font-size:10px;color:#927568;margin-top:2px}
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
    #boxeLocalAiSend:disabled{opacity:.45}
    #boxeLocalAiPanel .bl-note{font-size:9px;color:#9a8377;padding:0 12px 8px;background:#fff}
    @media(max-width:420px){#boxeLocalAiFab{bottom:82px}#boxeLocalAiPanel{bottom:138px;height:min(520px,calc(100dvh - 160px))}}
  `;
  document.head.appendChild(style);

  const fab = document.createElement('button');
  fab.id = 'boxeLocalAiFab';
  fab.type = 'button';
  fab.textContent = '✨ AI 助手';
  fab.setAttribute('aria-label','打开 BOXÉ WORLD AI 助手');
  const panel = document.createElement('section');
  panel.id = 'boxeLocalAiPanel';
  panel.setAttribute('aria-label','BOXÉ WORLD 本地 AI 助手');
  panel.innerHTML = `
    <div class="bl-head"><div><b>BOXÉ WORLD AI 助手</b><div class="bl-sub">Qwen 2.5 · 手机本地运行</div></div><button class="bl-close" type="button" aria-label="关闭">×</button></div>
    <div class="bl-status" id="boxeLocalAiStatus">首次使用需要下载模型；下载完成后可在本机运行。</div>
    <div class="boxe-ai-progress"><div class="boxe-ai-track"><div class="boxe-ai-fill" id="boxeLocalAiProgressFill"></div></div><div class="boxe-ai-progress-line"><span id="boxeLocalAiProgressText">等待下载</span><b id="boxeLocalAiProgressPct">0%</b></div></div>
    <div class="bl-log" id="boxeLocalAiLog"><div class="bl-msg bot">你好！我是 BOXÉ WORLD 本地助手。可以问我游戏规则、积分、盲盒和发货流程。</div></div>
    <div class="bl-compose"><textarea id="boxeLocalAiInput" rows="1" maxlength="800" placeholder="输入你想问的问题…"></textarea><button id="boxeLocalAiSend" type="button">发送</button></div>
    <div class="bl-note">本地模型回答可能出错；余额、抽奖、订单和风控以系统数据及规则为准。</div>
  `;
  document.body.append(fab,panel);

  const statusEl = () => document.getElementById('boxeLocalAiStatus');
  const logEl = () => document.getElementById('boxeLocalAiLog');
  const inputEl = () => document.getElementById('boxeLocalAiInput');
  const sendEl = () => document.getElementById('boxeLocalAiSend');
  const setStatus = (s) => { if(statusEl()) statusEl().textContent = s; const x=document.getElementById('boxeAiSettingsStatus'); if(x) x.textContent=s; };
  function setProgress(p={}) { const pct=Math.max(0,Math.min(100,Number(p.progress)||0)); downloadState={...downloadState,...p,progress:pct}; const fill=document.getElementById('boxeLocalAiProgressFill'),label=document.getElementById('boxeLocalAiProgressPct'),detail=document.getElementById('boxeLocalAiProgressText'); if(fill)fill.style.width=pct+'%'; if(label)label.textContent=Math.round(pct)+'%'; if(detail)detail.textContent=p.file ? String(p.file).split('/').pop() : (p.status==='done'?'模型已下载':p.status==='ready'?'模型已就绪':p.status==='loading'?'正在准备模型':'等待下载'); const sf=document.getElementById('boxeAiSettingsProgressFill'),sp=document.getElementById('boxeAiSettingsProgressPct'),st=document.getElementById('boxeAiSettingsProgressText'); if(sf)sf.style.width=pct+'%'; if(sp)sp.textContent=Math.round(pct)+'%'; if(st)st.textContent=detail?detail.textContent:'等待下载'; }
  const addMessage = (role, content) => {
    const node = document.createElement('div');
    node.className = 'bl-msg ' + (role === 'user' ? 'user' : 'bot');
    node.textContent = content;
    logEl().appendChild(node);
    logEl().scrollTop = logEl().scrollHeight;
    return node;
  };
  const persistChat = () => {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(chat.slice(-12))); } catch (_) {}
  };
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || '[]');
    if (Array.isArray(saved)) {
      chat = saved.filter(x => x && ['user','assistant'].includes(x.role) && typeof x.content === 'string').slice(-12);
      chat.forEach(x => addMessage(x.role === 'assistant' ? 'bot' : 'user', x.content));
    }
  } catch (_) {}

  async function loadModel() {
    if (generator) return generator;
    if (loadingPromise) return loadingPromise;
    loadingPromise = (async () => {
      downloadState.status='loading'; setProgress({status:'loading',progress:0});
      setStatus('正在准备本地 AI 引擎…首次需要联网下载模型文件。');
      const { pipeline, env } = await import(LIB_URL);
      env.allowRemoteModels = true;
      env.allowLocalModels = false;
      env.useBrowserCache = true;
      let lastError;
      if (navigator.gpu) {
        try {
          setStatus('检测到 WebGPU，正在下载并加载 Qwen Q8 模型…');
          generator = await pipeline('text-generation', MODEL_ID, { dtype: 'q8', device: 'webgpu', progress_callback: (p) => { if(p && p.status==='progress') setProgress({status:'downloading',progress:p.progress||0,file:p.file||'',loaded:p.loaded||0,total:p.total||0}); else if(p && p.status) setProgress({status:p.status,progress:downloadState.progress,file:p.file||''}); } });
        } catch (e) {
          lastError = e;
          generator = null;
        }
      }
      if (generator) runtimeDevice = 'WebGPU';
      if (!generator) {
        runtimeDevice = 'WASM / CPU';
        setStatus('设备未能启动 WebGPU，正在使用兼容模式（手机 CPU/WASM）；回答速度可能较慢。');
        try {
          generator = await pipeline('text-generation', MODEL_ID, { dtype: 'q8', device: 'wasm', progress_callback: (p) => { if(p && p.status==='progress') setProgress({status:'downloading',progress:p.progress||0,file:p.file||'',loaded:p.loaded||0,total:p.total||0}); else if(p && p.status) setProgress({status:p.status,progress:downloadState.progress,file:p.file||''}); } });
        } catch (e) {
          throw new Error('模型加载失败：' + (e && e.message ? e.message : '设备或网络不支持') + (lastError ? '；WebGPU 也无法启动。' : ''));
        }
      }
      downloadState.status='ready'; setProgress({status:'ready',progress:100});
      setStatus('本地 AI 已就绪。模型在本机运行，不会调用付费 API。');
      return generator;
    })().catch(e => {
      loadingPromise = null; downloadState.status='error';
      setStatus('暂时无法启动：' + (e && e.message ? e.message : '未知错误') + '。请检查网络、浏览器和可用存储空间后重试。');
      throw e;
    });
    return loadingPromise;
  }

  async function sendMessage() {
    const text = (inputEl().value || '').trim();
    if (!text || busy) return;
    busy = true;
    sendEl().disabled = true;
    inputEl().value = '';
    addMessage('user', text);
    chat.push({role:'user',content:text});
    persistChat();
    const pending = addMessage('assistant','正在启动本地模型…');
    try {
      const pipe = await loadModel();
      setStatus('极速回答中 · '+runtimeDevice+' · 正在本机生成');
      pending.textContent = '正在快速整理答案…';
      const messages = [
        {role:'system',content:'你是 BOXÉ WORLD 的中文游戏助手。使用简体中文，回答非常简洁，通常不超过80字，最多3点。只解释平台一般规则和操作流程；不得声称已执行充值、扣款、抽奖、发货、修改余额或订单。不要索取密码、验证码、API密钥或完整支付资料。遇到余额、中奖概率、订单状态、物流、账号权限等具体账户数据问题，说明需要以 BOXÉ WORLD 页面实时显示为准，不要编造。小模型可能出错，遇到不确定内容要明确说不确定。'},
        ...chat.slice(-2)
      ];
      const output = await pipe(messages, { max_new_tokens: 48, do_sample: false, repetition_penalty: 1.02 });
      const generated = output && output[0] && output[0].generated_text;
      let answer = '';
      if (Array.isArray(generated)) {
        const last = generated[generated.length - 1];
        answer = last && typeof last.content === 'string' ? last.content : '';
      } else if (typeof generated === 'string') {
        answer = generated.slice(generated.lastIndexOf(text) + text.length).trim();
      }
      answer = String(answer || '').trim() || '抱歉，我暂时无法整理出答案，请换一种问法。';
      pending.textContent = answer;
      chat.push({role:'assistant',content:answer});
      persistChat();
      setStatus('本地 AI 已就绪 · 回答由你的设备生成');
    } catch (e) {
      pending.textContent = '本次没有生成成功。请检查网络是否可用于首次下载、设备内存和浏览器兼容性，然后再试。';
    } finally {
      busy = false;
      sendEl().disabled = false;
      logEl().scrollTop = logEl().scrollHeight;
    }
  }

  fab.addEventListener('click', () => panel.classList.toggle('open'));
  window.boxeLocalAI = { start: () => loadModel(), ask: (prompt) => { panel.classList.add('open'); inputEl().value=String(prompt||'').slice(0,800); sendMessage(); }, getState: () => ({...downloadState,ready:!!generator,loading:!!loadingPromise,device:runtimeDevice}) };
  document.addEventListener('click', e => { const b=e.target.closest('[data-act="downloadLocalAI"]'); if(!b)return; e.preventDefault(); b.disabled=true; setStatus('正在启动本地模型下载…'); loadModel().catch(()=>{}).finally(()=>{b.disabled=false;}); });
  panel.querySelector('.bl-close').addEventListener('click', () => panel.classList.remove('open'));
  sendEl().addEventListener('click', sendMessage);
  inputEl().addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  });
  window.addEventListener('online', () => {
    if (!generator) setStatus('网络已恢复。首次下载模型时请保持联网。');
  });
  window.addEventListener('offline', () => {
    if (!generator) setStatus('目前离线；若尚未下载模型，请联网后再启动。');
  });
  fab.hidden = true;
  const updateVisibility = () => {
    const app = document.getElementById('app');
    const auth = document.getElementById('auth');
    const appVisible = app && getComputedStyle(app).display !== 'none' && app.offsetWidth > 0;
    const authVisible = auth && auth.classList.contains('show');
    fab.hidden = !(appVisible && !authVisible);
    if (!appVisible || authVisible) panel.classList.remove('open');
  };
  new MutationObserver(updateVisibility).observe(document.body, {subtree:true,attributes:true,attributeFilter:['style','class']});
  updateVisibility();
})();
