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
  style.textContent = `.boxe-chat-entry{display:flex!important;align-items:center;justify-content:center;gap:7px;min-height:48px;padding:10px 14px;border:1px solid #ead9c9!important;border-radius:15px!important;background:linear-gradient(120deg,#fff4e7,#f7eaff)!important;color:#72503c!important;font-weight:850;box-shadow:0 4px 13px #a64b2c10;font-size:13px;}
#boxeLocalAiPanel{position:fixed;z-index:9999;right:max(14px,calc((100vw - 760px)/2));bottom:calc(18px + env(safe-area-inset-bottom));width:min(440px,calc(100vw - 28px));height:min(690px,calc(100dvh - 36px));background:#fffdfb;border:1px solid #eadfd6;border-radius:24px;box-shadow:0 22px 70px #35251e30;display:none;overflow:hidden;color:#382d29;font-family:inherit;}
#boxeLocalAiPanel.open{display:flex;flex-direction:column;}
#boxeLocalAiPanel .bl-head{flex:0 0 auto;padding:16px 18px;background:linear-gradient(115deg,#fff3e5,#f4eaff);display:flex;align-items:center;justify-content:space-between;gap:10px;border-bottom:1px solid #eee2d9;}
#boxeLocalAiPanel .bl-head b{font-size:16px;line-height:1.35;font-weight:850;letter-spacing:.1px}.bl-sub{font-size:11px;color:#907d70;margin-top:4px;line-height:1.4}
#boxeLocalAiPanel .bl-close{width:36px;height:36px;border-radius:12px;background:#ffffffb8;font-size:24px;color:#765e50;display:grid;place-items:center;flex:0 0 auto}
#boxeLocalAiPanel .bl-status{flex:0 0 auto;padding:9px 15px;background:#fffaf5;border-bottom:1px solid #f0e7df;font-size:11px;line-height:1.5;color:#8b6e5d;min-height:34px;}
#boxeLocalAiPanel>.bl-tabs{display:flex;gap:8px;padding:10px 12px;background:#fff;flex:0 0 auto;border-bottom:1px solid #f2e9e2}
#boxeLocalAiPanel .bl-tabs button{flex:1;min-height:42px;padding:9px 10px;border-radius:12px;font-size:13px;font-weight:800}
#boxeLocalAiPanel .boxe-ai-progress{flex:0 0 auto;padding:9px 14px;background:#fffaf6;border-bottom:1px solid #f3e9e1}.boxe-ai-track{height:6px;border-radius:20px;background:#f0e6df;overflow:hidden}.boxe-ai-fill{height:100%;width:0;background:linear-gradient(90deg,#d8b16f,#a98bd2);border-radius:20px;transition:width .2s}.boxe-ai-progress-line{display:flex;justify-content:space-between;gap:8px;margin-top:6px;font-size:10px;color:#927d70}
#boxeLocalAiPanel .bl-log{flex:1;min-height:0;overflow:auto;padding:16px 13px;display:flex;flex-direction:column;gap:11px;overscroll-behavior:contain}
#boxeLocalAiPanel .bl-msg{max-width:88%;padding:11px 14px;border-radius:16px;font-size:13px;line-height:1.7;white-space:pre-wrap;overflow-wrap:anywhere;}
#boxeLocalAiPanel .bl-msg.user{align-self:flex-end;background:#f8e8dc;color:#65432f;border-bottom-right-radius:5px}#boxeLocalAiPanel .bl-msg.bot{align-self:flex-start;background:#fff;border:1px solid #eee5de;color:#493a32;border-bottom-left-radius:5px}
#boxeLocalAiPanel .bl-compose{display:flex;gap:9px;padding:12px;border-top:1px solid #eee5de;background:#fff;flex:0 0 auto;align-items:flex-end}
#boxeLocalAiInput{min-width:0;flex:1;resize:none;border:1px solid #e8ddd4;border-radius:14px;padding:12px 13px;font:inherit;font-size:14px;line-height:1.5;min-height:46px;max-height:110px;outline:none;background:#fffdfa;color:#3d3029}#boxeLocalAiInput:focus{border-color:#c7a77f;box-shadow:0 0 0 3px #c7a77f20}
#boxeLocalAiSend{min-width:66px;min-height:46px;border:0;border-radius:13px;padding:0 15px;background:linear-gradient(135deg,#bd9663,#9875b9);color:#fff;font-size:13px;font-weight:850}#boxeLocalAiSend:disabled{opacity:.45}
#boxeSupportView{display:none;flex:1;min-height:0;overflow:hidden;flex-direction:column;padding:12px;gap:9px;background:#fffdfa}
#boxeSupportView>div:first-child{display:flex;gap:8px;flex:0 0 auto}#boxeSupportView>div:first-child button{min-height:40px;border-radius:12px;font-size:12px;font-weight:800}
#boxeSupportList{max-height:104px;min-height:0;overflow:auto;display:flex;flex-direction:row!important;gap:7px!important;padding:2px 1px 7px;border-bottom:1px solid #f0e7df;flex:0 0 auto}
#boxeSupportList button{flex:0 0 auto;max-width:78%;min-width:150px;text-align:left!important;padding:10px 12px!important;border:1px solid #eadfd6!important;border-radius:12px!important;background:#fff!important;color:#59483d!important;font-size:11px!important;line-height:1.45;white-space:normal}
#boxeSupportList button:focus,#boxeSupportList button:active{background:#fff2e7!important;border-color:#d9b58c!important}
#boxeSupportTitle{flex:0 0 auto;font-weight:850;font-size:13px;line-height:1.5;padding:4px 2px;color:#594437}
#boxeSupportMessages{flex:1;min-height:100px;overflow:auto;display:flex;flex-direction:column;gap:9px;padding:8px 4px;overscroll-behavior:contain}
#boxeSupportMessages>div{max-width:86%;padding:10px 13px!important;border-radius:15px!important;font-size:13px!important;line-height:1.65!important;box-shadow:0 2px 7px #5b403408}
#boxeSupportMessages>div b{font-size:10px!important;margin-bottom:4px;color:#9a785d!important}
#boxeSupportView>div:last-child{display:flex;gap:8px;align-items:flex-end;flex:0 0 auto;padding-top:9px;border-top:1px solid #f0e7df;background:#fffdfa}
#boxeSupportInput{display:block!important;width:100%;min-height:48px;max-height:104px;resize:none;background:#fff!important;color:#34251f!important;font-size:14px!important;line-height:1.5;outline:none!important;pointer-events:auto!important;user-select:text!important;-webkit-user-select:text!important;touch-action:pan-y;border:1px solid #e8ddd4!important;border-radius:13px!important;padding:11px 12px!important}
#boxeSupportInput:focus{border-color:#c7a77f!important;box-shadow:0 0 0 3px #c7a77f20}#boxeSupportSend{min-width:68px;min-height:48px;flex:0 0 auto;touch-action:manipulation;border-radius:13px!important;font-size:13px;font-weight:850}
#boxeLocalAiPanel .bl-note{flex:0 0 auto;font-size:10px;line-height:1.5;color:#99877b;padding:0 13px 10px;background:#fff}
@media(max-width:600px){#boxeLocalAiPanel{inset:0!important;right:0!important;bottom:0!important;width:100vw!important;height:100dvh!important;max-height:100dvh!important;border:0!important;border-radius:0!important;padding-bottom:env(safe-area-inset-bottom);box-shadow:none!important}#boxeLocalAiPanel .bl-head{padding:calc(13px + env(safe-area-inset-top)) 16px 13px}#boxeLocalAiPanel .bl-head b{font-size:16px}#boxeLocalAiPanel .bl-msg{font-size:14px;max-width:90%}#boxeSupportView{padding:10px}#boxeSupportList{max-height:88px}#boxeSupportMessages>div{max-width:91%;font-size:14px!important}#boxeSupportInput{font-size:16px!important}#boxeLocalAiInput{font-size:16px;min-height:48px}#boxeLocalAiPanel .bl-compose{padding:10px 12px 12px}}
@media(min-width:601px){#boxeLocalAiPanel{height:min(720px,calc(100dvh - 48px))}}`;
  document.head.appendChild(style);
  const fab=document.createElement('button');fab.id='boxeLocalAiFab';fab.type='button';fab.className='boxe-chat-entry';fab.innerHTML='<span style="font-size:20px">💬</span><span>聊天中心</span>';fab.setAttribute('aria-label','打开 BOXÉ WORLD 聊天中心');
  const panel=document.createElement('section');panel.id='boxeLocalAiPanel';panel.setAttribute('aria-label','BOXÉ WORLD 聊天中心');
  panel.innerHTML=`
    <div class="bl-head"><div><b>BOXÉ WORLD 聊天中心</b><div class="bl-sub">AI 助手 · Admin 客服</div></div><button class="bl-close" type="button" aria-label="关闭">×</button></div>
    <div class="bl-status" id="boxeLocalAiStatus">正在检查聊天服务…</div><div class="bl-tabs"><button type="button" id="boxeChatTabAI" class="primary" style="flex:1;padding:10px;border-radius:11px">✨ AI 助手</button><button type="button" id="boxeChatTabSupport" class="outline">👨‍💼 联系 Admin</button></div>
    <div class="boxe-ai-progress"><div class="boxe-ai-track"><div class="boxe-ai-fill" id="boxeLocalAiProgressFill"></div></div><div class="boxe-ai-progress-line"><span id="boxeLocalAiProgressText">连接服务器</span><b id="boxeLocalAiProgressPct">0%</b></div></div>
    <div id="boxeSupportView" style="display:none;flex:1;min-height:0;overflow:hidden;flex-direction:column;padding:10px;gap:8px;background:#fffaf6"><div style="display:flex;gap:7px"><button id="boxeSupportRefresh" type="button" class="outline" style="flex:1;padding:9px">刷新会话</button><button id="boxeSupportNew" type="button" class="primary" style="flex:1;padding:9px">＋ 新建咨询</button></div><div id="boxeSupportList" style="max-height:110px;overflow:auto;display:flex;flex-direction:column;gap:6px"></div><div id="boxeSupportTitle" style="font-weight:800;font-size:12px;padding:5px 2px">选择会话或新建咨询</div><div id="boxeSupportMessages" style="flex:1;min-height:100px;overflow:auto;display:flex;flex-direction:column;gap:7px;padding:5px"></div><div style="display:flex;gap:7px"><textarea id="boxeSupportInput" rows="2" maxlength="2000" placeholder="输入消息给 Admin…" style="flex:1;min-width:0;border:1px solid #ead8cd;border-radius:12px;padding:10px;font:inherit"></textarea><button id="boxeSupportSend" type="button" class="primary" style="padding:0 15px">发送</button></div></div><div class="bl-log" id="boxeLocalAiLog"><div class="bl-msg bot">你好！我是 BOXÉ WORLD AI 助手。可以问我游戏规则、积分、盲盒和发货流程。</div></div>
    <div class="bl-compose"><textarea id="boxeLocalAiInput" rows="1" maxlength="1200" placeholder="输入你想问的问题…"></textarea><button id="boxeLocalAiSend" type="button">发送</button></div>
    <div class="bl-note">AI 回答仅供参考；余额、抽奖、订单和物流以系统实时数据为准。达到免费额度时会暂停，不会自动升级付费。</div>`;
  const homeGrid=document.querySelector('#page-home .section .panel > div[style*="grid-template-columns"]');if(homeGrid)homeGrid.appendChild(fab);else{const homeHero=document.querySelector('#page-home .home-brand-hero');if(homeHero)homeHero.appendChild(fab);else document.body.appendChild(fab);}document.body.appendChild(panel);
  const $=id=>document.getElementById(id);
  const setStatus=s=>{if($('boxeLocalAiStatus'))$('boxeLocalAiStatus').textContent=s;const x=$('boxeAiSettingsStatus');if(x)x.textContent=s;};
  const progress=(pct,label)=>{const f=$('boxeLocalAiProgressFill'),p=$('boxeLocalAiProgressPct'),t=$('boxeLocalAiProgressText');if(f)f.style.width=pct+'%';if(p)p.textContent=pct+'%';if(t)t.textContent=label;const sf=$('boxeAiSettingsProgressFill'),sp=$('boxeAiSettingsProgressPct'),st=$('boxeAiSettingsProgressText');if(sf)sf.style.width=pct+'%';if(sp)sp.textContent=pct+'%';if(st)st.textContent=label;};
  const addMessage=(role,content)=>{const n=document.createElement('div');n.className='bl-msg '+(role==='user'?'user':'bot');n.textContent=content;$('boxeLocalAiLog').appendChild(n);$('boxeLocalAiLog').scrollTop=$('boxeLocalAiLog').scrollHeight;return n;};
  const persist=()=>{try{localStorage.setItem(STORE_KEY,JSON.stringify(chat.slice(-12)));}catch(_){}};
  try{const saved=JSON.parse(localStorage.getItem(STORE_KEY)||'[]');if(Array.isArray(saved)){chat=saved.filter(x=>x&&['user','assistant'].includes(x.role)&&typeof x.content==='string').slice(-12);chat.forEach(x=>addMessage(x.role==='assistant'?'bot':'user',x.content));}}catch(_){}
  async function getSession(){const client=window.boxeSupabase;if(!client?.auth)return null;const {data,error}=await client.auth.getSession();if(error)throw error;return data?.session||null;}
  async function checkService(){try{progress(35,'检查云端 AI');const r=await fetch(ENDPOINT,{headers:{apikey:PUBLIC_KEY}});const d=await r.json();if(!r.ok||!d.configured)throw new Error(d.configured===false?'服务器还未读取到 GROQ_API_KEY，请检查 Supabase Secret。':'AI 服务暂时不可用。');progress(100,'Groq AI 已就绪');setStatus('Groq AI 已连接 · 免费额度优先');return true;}catch(e){progress(0,'连接失败');setStatus(e.message||'AI 服务连接失败，请稍后重试。');return false;}}
  let supportAdmin=false,supportCurrent=null,supportConversations=[];
  let supportRequestSeq=0,supportLoadSeq=0,supportBusy=false,supportPollTimer=null;
  async function supportCall(action,extra={}){
    const session=await getSession();
    if(!session?.access_token)throw new Error('请先登录 BOXÉ WORLD 账号。');
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
    try{
      const r=await fetch(ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json','apikey':PUBLIC_KEY,'Authorization':'Bearer '+session.access_token},body:JSON.stringify({action,...extra}),signal:controller.signal});
      const d=await r.json().catch(()=>({}));
      if(!r.ok)throw new Error(d.error||('客服请求失败（'+r.status+'），请稍后重试。'));
      if(d&&d.error)throw new Error(d.error);
      return d;
    }catch(e){
      if(e?.name==='AbortError')throw new Error('客服连接等待超时，请检查网络后点「刷新会话」重试。');
      throw e;
    }finally{clearTimeout(timer);}
  }
  function supportBubble(m){const n=document.createElement('div');const mine=m.sender_role===(supportAdmin?'admin':'player');n.style.cssText='max-width:88%;align-self:'+(mine?'flex-end':'flex-start')+';background:'+(mine?'#ffe6d7':'#fff')+';border:1px solid #f0e5dd;border-radius:12px;padding:9px 11px;font-size:12px;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere';const who=document.createElement('b');who.textContent=m.sender_role==='admin'?'Admin':'玩家';who.style.display='block';who.style.fontSize='10px';who.style.color='#9b6b55';const body=document.createElement('span');body.textContent=m.body;n.append(who,body);return n;}
  async function loadSupport(){
    const seq=++supportLoadSeq,list=$('boxeSupportList'),refresh=$('boxeSupportRefresh');
    if(refresh)refresh.disabled=true;
    try{
      const d=await supportCall('support_list');
      if(seq!==supportLoadSeq)return;
      supportAdmin=!!d.admin;
      supportConversations=Array.isArray(d.conversations)?d.conversations:[];
      list.innerHTML='';
      if(!supportConversations.length){const empty=document.createElement('div');empty.textContent=supportAdmin?'目前没有待处理的玩家会话。':'还没有咨询记录，点击「新建咨询」联系 Admin。';empty.style.cssText='padding:12px;color:#9a8173;font-size:12px';list.appendChild(empty);}
      supportConversations.forEach(x=>{
        const b=document.createElement('button');b.type='button';
        b.textContent=(x.subject||'玩家咨询')+' · '+(x.status==='open'?'处理中':'已关闭');
        b.style.cssText='text-align:left;padding:9px 10px;border:1px solid #efdfd5;border-radius:10px;background:'+(supportCurrent===x.id?'#fff0e5':'#fff')+';color:#5b4034;font-size:11px';
        b.addEventListener('click',()=>openSupportConversation(x.id));list.appendChild(b);
      });
      $('boxeSupportNew').style.display=supportAdmin?'none':'block';
      if(!supportCurrent)$('boxeSupportTitle').textContent=supportAdmin?'Admin 客服收件箱 · 选择玩家会话':'我的客服会话';
      return true;
    }finally{if(refresh)refresh.disabled=false;}
  }
  async function openSupportConversation(id){
    if(!id)return;
    supportCurrent=id;const seq=++supportRequestSeq,conv=supportConversations.find(x=>x.id===id);
    $('boxeSupportTitle').textContent=(conv?.subject||'客服会话')+(supportAdmin?' · Admin 回复':'')+' · 正在载入…';
    const box=$('boxeSupportMessages');box.innerHTML='<div style="padding:12px;color:#9a8173;font-size:12px">正在载入聊天记录…</div>';
    try{
      const d=await supportCall('support_messages',{conversation_id:id});
      if(seq!==supportRequestSeq||supportCurrent!==id)return;
      box.innerHTML='';
      (Array.isArray(d.messages)?d.messages:[]).forEach(m=>box.appendChild(supportBubble(m)));
      if(!d.messages?.length){const empty=document.createElement('div');empty.textContent='还没有消息，可以在下方输入内容。';empty.style.cssText='padding:10px;color:#9a8173;font-size:12px';box.appendChild(empty);}
      box.scrollTop=box.scrollHeight;
      $('boxeSupportTitle').textContent=(conv?.subject||'客服会话')+(supportAdmin?' · Admin 回复':'');
    }catch(e){if(seq===supportRequestSeq){box.innerHTML='<div style="padding:12px;color:#b04a2c;font-size:12px"></div>';box.firstChild.textContent=e.message;}}
  }
  async function createSupport(){
    if(supportBusy)return false;
    supportBusy=true;const b=$('boxeSupportNew');if(b)b.disabled=true;
    try{
      const d=await supportCall('support_create',{subject:'玩家咨询'});
      const id=d?.conversation?.id||d?.conversation_id||d?.id;
      await loadSupport();
      if(id){await openSupportConversation(id);setStatus('客服会话已建立，可以发送消息。');return true;}
      const latest=supportConversations[0]?.id;
      if(latest){await openSupportConversation(latest);setStatus('已打开客服会话。');return true;}
      throw new Error('服务器没有返回会话编号，请刷新会话后重试。');
    }catch(e){setStatus(e.message||'建立客服会话失败。');return false;}
    finally{supportBusy=false;if(b)b.disabled=false;}
  }
  async function sendSupport(){
    const input=$('boxeSupportInput'),message=(input.value||'').trim(),b=$('boxeSupportSend');
    if(supportBusy)return;
    if(!message){setStatus('请先输入要发送给 Admin 的内容。');input.focus();return;}
    if(!supportCurrent){
      const created=await createSupport();
      if(!created||!supportCurrent){setStatus('客服会话尚未建立，请点「新建咨询」后重试。');return;}
    }
    supportBusy=true;b.disabled=true;input.disabled=true;
    const original=message,id=supportCurrent;
    try{
      setStatus('正在发送消息…');
      await supportCall('support_send',{conversation_id:id,message:original});
      if(input.value.trim()===original)input.value='';
      setStatus('消息已发送。');
      await openSupportConversation(id);
      await loadSupport();
    }catch(e){setStatus(e.message||'发送失败，请重试。');}
    finally{supportBusy=false;b.disabled=false;input.disabled=false;}
  }
  function startSupportPolling(){
    if(supportPollTimer)clearInterval(supportPollTimer);
    supportPollTimer=setInterval(()=>{
      if(!$('boxeLocalAiPanel')?.classList.contains('open')||$('boxeSupportView')?.style.display==='none')return;
      loadSupport().then(()=>{if(supportCurrent)openSupportConversation(supportCurrent);}).catch(()=>{});
    },12000);
  }
  function switchChatTab(which){const ai=which==='ai';$('boxeLocalAiLog').style.display=ai?'flex':'none';$('boxeLocalAiInput').parentElement.style.display=ai?'flex':'none';$('boxeLocalAiPanel').querySelector('.boxe-ai-progress').style.display=ai?'block':'none';$('boxeSupportView').style.display=ai?'none':'flex';$('boxeChatTabAI').className=ai?'primary':'outline';$('boxeChatTabSupport').className=ai?'outline':'primary';if(!ai){loadSupport().catch(e=>setStatus(e.message));startSupportPolling();}else if(supportPollTimer){clearInterval(supportPollTimer);supportPollTimer=null;}}
  async function sendMessage(){const input=$('boxeLocalAiInput'),send=$('boxeLocalAiSend');const text=(input.value||'').trim();if(!text||busy)return;busy=true;send.disabled=true;input.value='';addMessage('user',text);chat.push({role:'user',content:text});persist();const pending=addMessage('assistant','正在连接 Groq AI…');try{const session=await getSession();if(!session?.access_token)throw new Error('请先登录 BOXÉ WORLD 云端账号，再使用 AI 助手。');setStatus('正在请求 Groq AI…');progress(65,'AI 正在生成回答');const response=await fetch(ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json','apikey':PUBLIC_KEY,'Authorization':'Bearer '+session.access_token},body:JSON.stringify({messages:chat.slice(-8)})});const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||'AI 请求失败，请稍后再试。');const answer=String(data.answer||'').trim();if(!answer)throw new Error('AI 没有返回内容，请重新提问。');pending.textContent=answer;chat.push({role:'assistant',content:answer});persist();progress(100,'Groq AI 已就绪');setStatus('Groq AI 已就绪 · '+(data.model||'云端模型'));}catch(e){pending.textContent=e.message||'本次请求失败，请稍后重试。';setStatus(e.message||'AI 请求失败');progress(0,'等待重试');}finally{busy=false;send.disabled=false;$('boxeLocalAiLog').scrollTop=$('boxeLocalAiLog').scrollHeight;}}
  fab.addEventListener('click',()=>{panel.classList.toggle('open');if(panel.classList.contains('open'))switchChatTab('ai');});$('boxeChatTabAI').addEventListener('click',()=>switchChatTab('ai'));$('boxeChatTabSupport').addEventListener('click',()=>switchChatTab('support'));$('boxeSupportRefresh').addEventListener('click',()=>loadSupport().then(()=>setStatus('会话已刷新。')).catch(e=>setStatus(e.message)));$('boxeSupportNew').addEventListener('click',createSupport);$('boxeSupportSend').addEventListener('click',sendSupport);$('boxeSupportInput').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendSupport();}});panel.querySelector('.bl-close').addEventListener('click',()=>panel.classList.remove('open'));$('boxeLocalAiSend').addEventListener('click',sendMessage);$('boxeLocalAiInput').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendMessage();}});
  window.boxeLocalAI={start:()=>checkService(),ask:prompt=>{panel.classList.add('open');$('boxeLocalAiInput').value=String(prompt||'').slice(0,1200);sendMessage();},getState:()=>({status:'remote',ready:true,provider:'Groq'})};
  window.boxeOpenChatCenter=()=>{panel.classList.add('open');switchChatTab('support');};
  document.addEventListener('click',e=>{const b=e.target.closest('[data-act="openChatCenter"]');if(!b)return;e.preventDefault();window.boxeOpenChatCenter();});
  document.addEventListener('click',e=>{const b=e.target.closest('[data-act="downloadLocalAI"]');if(!b)return;e.preventDefault();b.disabled=true;setStatus('正在连接 Groq AI…');checkService().finally(()=>{b.disabled=false;});});
  const updateVisibility=()=>{const app=document.getElementById('app'),auth=document.getElementById('auth');const appVisible=app&&getComputedStyle(app).display!=='none'&&app.offsetWidth>0;const authVisible=auth&&auth.classList.contains('show');fab.style.display=appVisible&&!authVisible&&document.getElementById('page-home')?.classList.contains('active')?'flex':'none';if(!appVisible||authVisible)panel.classList.remove('open');};
  new MutationObserver(updateVisibility).observe(document.body,{subtree:true,attributes:true,attributeFilter:['style','class']});updateVisibility();checkService();
})();