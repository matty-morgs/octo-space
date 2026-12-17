// Live chat timeline for the stress test. Renders room.json as real HTML with the s.space library's
// tokens and specs (see chat.css), so every tweak reflows instead of swapping a picture.
(()=>{
'use strict';
const R = window.ROOM;
const $ = id => document.getElementById(id);
const byId = Object.fromEntries(R.messages.map(m=>[m.id,m]));
const PHOTO = {'Igor Komolov':'Igor','Yixuan Zhai':'Yixuan','qingyun':'qingyun','Vidhu Tanwar':'Vidhu','Adina Egami':'Adina'};
const ART = {}; for (const m of R.messages) if (m.art) ART[m.who]=m.art;
const ACKS = ['m17','m20','m26'];
const U = R.unreadFrom, NEWN = R.messages.length - R.messages.findIndex(m=>m.id===U), NEWAT = (byId[U]||{}).time || '';   // where you left off                       // one-line acknowledgements
const FONTS = {inter:'Inter',lato:'Lato',atkinson:'Atkinson Hyperlegible Next',plex:'IBM Plex Sans',figtree:'Figtree'};
const SIZE = {s:14,m:15,l:16}, LH = {s:22,m:23,l:24}, LEAD = {tight:-2,std:0,rel:2};
const VIEW = {desk:854, mob:722};
// the team defaults (Matt's calls, Dec 16)
const DEFAULTS = {space:'grouped',font:'inter',size:'s',lead:'tight',pgap:'std',width:'720',icons:'off',group:'on',hover:'all',
  avsq:'square',names:'grey',people:'off',quotes:'tint',qabove:'show',acks:'msg',order:'written',replies:'card'};
const BASE = {mode:'proposed',glass:'liquid',theme:'light',sidebar:'open',show:'both'};
const S = Object.assign({}, BASE, DEFAULTS);
const q = new URLSearchParams(location.search); for (const k of Object.keys(S)) if (q.get(k)) S[k]=q.get(k);
if (!q.get('show') && matchMedia('(max-width: 760px)').matches) S.show='mobile';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const done = {};                 // ask message id -> 'Approved' | 'Replied'
let catchHidden = false;
const blankUI = () => ({more:new Set(), runs:new Set(), joins:false, step:-1, panel:null});
const UI = {desk:blankUI(), mob:blankUI()};
const SC = dev => $(dev==='desk'?'dscroll':'mscroll'), HOST = dev => $(dev==='desk'?'dtl':'mtl');

// ---------- helpers
const esc = s => String(s).replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ic = n => `<i class="ph ph-${n}" aria-hidden="true"></i>`;
const MENT = /@(Igor Komolov|Yixuan Zhai|Susan’s Dev3|Matt Morgan|Susan’s QA)/g;
const inl = s => esc(s).replace(MENT, '<span class="at">$&</span>');
const line = l => l.startsWith('# ') ? `<p class="h">${inl(l.slice(2))}</p>` : l.startsWith('- ') ? `<p class="li">${inl(l.slice(2))}</p>` : `<p>${inl(l)}</p>`;
const plain = m => m.body.map(l=>l.replace(/^# |^- /,'')).join(' · ');
const mins = t => { const [h,mm]=t.split(/[: ]/); return (+h%12)*60 + +mm + (/PM/.test(t)?720:0); };
const short = t => t.replace(/ [AP]M$/,'');
function av(who, size, dot){
  const st = size ? ` style="--s:${size}px"` : '';
  if (ART[who]) return `<span class="av ag"${st}><img src="v3/av/art_${ART[who]}.png" alt="">${dot?'<span class="own"></span>':''}</span>`;
  const p = PHOTO[who];
  return `<span class="av"${st}>${p?`<img src="v3/av/${p}.png" alt="">`:`<i>${esc(who[0].toUpperCase())}</i>`}</span>`;
}
const youAsked = m => !!(m.asks && m.asks.who.includes('You'));
const forYou = m => (youAsked(m) && !done[m.id]) || (m.mentionsMe && !m.asks);
// "what you need to do first": title, then the section that waits on people, then the closing call to action
function needsFirst(body){
  const rest=[...body], out=[];
  if (rest[0].startsWith('# ')) out.push(rest.shift());
  const w = rest.findIndex(l=>/^# Waiting on/.test(l));
  if (w>=0){ let j=w+1; while (j<rest.length && rest[j].startsWith('- ')) j++; out.push(...rest.splice(w, j-w)); }
  const last = rest.length-1; if (last>=0 && !/^(# |- )/.test(rest[last])) out.push(...rest.splice(last,1));
  return out.concat(rest);
}
function offY(el, sc){ let y=0, e=el; while (e && e!==sc){ y+=e.offsetTop; e=e.offsetParent; } return y; }

// ---------- pieces
function quoteHTML(m, c){
  const p = byId[m.replyTo]; const snip = (c.mode==='today' && p.today_lead ? p.today_lead+' ' : '') + plain(p);
  return `<div class="quote" data-act="quote" data-to="${p.id}" role="button" tabindex="0" title="Go to the original message"><div class="qh">${ic('arrow-bend-up-left')}${c.mode!=='today'?'<span class="rto">Replying to</span>':''}${av(p.who,20)}<b>${esc(p.who)}</b><span class="time">${p.time}</span></div><div class="snip">${inl(snip)}</div></div>`;
}
function asksHTML(m){
  const a=m.asks, you=youAsked(m), d=done[m.id], names=a.who.filter(w=>w!=='You').join(', '), appr=/^Approve/.test(a.what);
  let acts='';
  if (you) acts = d
    ? `<div class="acts"><span class="ok">${ic('check-circle')}${d} · just now</span><button class="linkbtn" data-act="ask" data-mid="${m.id}" data-v="undo">Undo</button></div>`
    : `<div class="acts">${appr?`<button class="btn pri" data-act="ask" data-mid="${m.id}" data-v="Approved">${ic('check')}Approve</button>`:''}<button class="btn${appr?'':' pri'}" data-act="ask" data-mid="${m.id}" data-v="Replied">${ic('arrow-bend-up-left')}Reply</button></div>`;
  return `<div class="asks${d?' done':''}"><div class="for"><span class="lbl">Asks</span>${you?'<span class="chip-you">You</span>':''}<span>${esc(names)}</span></div><div class="req">${esc(a.what)}</div>${acts}</div>`;
}
const reactsHTML = m => !(m.reactions&&m.reactions.length) ? '' : `<div class="reacts">${m.reactions.map(([e,w],i)=>
  `<button class="react${w.includes('You')?' mine':''}" data-act="react" data-mid="${m.id}" data-i="${i}" data-tip="${esc(w.join(', '))}" aria-label="${e} ${w.length}: ${esc(w.join(', '))}"><span class="e">${e}</span><span class="n">${w.length}</span></button>`).join('')}</div>`;
const threadChip = m => { const [n,...r]=m.thread.split(' · '); return `<span class="tchip">${ic('chat-circle')}<b>${esc(n)}</b><span>${esc(r.join(' · '))}</span></span>`; };
const ackHTML = a => `<span class="ack" title="${esc(a.who+': '+a.body.join(' '))}">${av(a.who,18)}<b>${esc(a.who)}</b><span>${esc(a.body.join(' '))}</span><span class="time">${short(a.time)}</span></span>`;
const toolsHTML = id => `<div class="tools" role="toolbar" aria-label="Message actions"><button data-act="tool" title="Add reaction" aria-label="Add reaction">${ic('smiley')}</button><button data-act="tool" title="Reply" aria-label="Reply">${ic('arrow-bend-up-left')}</button><button data-act="copy" data-mid="${id}" title="Copy text" aria-label="Copy text">${ic('copy')}</button><button data-act="tool" title="More" aria-label="More">${ic('dots-three-vertical')}</button></div>`;

function msgHTML(m, c){
  const P = c.mode!=='today', ag = m.kind!=='human', fy = P && forYou(m);
  const showQ = !!m.replyTo && !(P && (c.thread || S.qabove==='hide') && c.prev && c.prev.id===m.replyTo);
  const cont = P && S.group==='on' && !showQ && !m.asks && c.prev && c.prev.who===m.who && mins(m.time)-mins(c.prev.time)<=15;
  let lines = m.body;
  if (!P && m.today_lead) lines = [m.today_lead, ...lines];
  if (P && S.order==='needs' && youAsked(m)) lines = needsFirst(lines);
  const clamp = ag ? (P ? (c.dev==='desk'?12:8) : (c.dev==='mob'?5:0)) : 0;
  const body = `<div class="body"${clamp?` data-clamp="${clamp}" data-cid="${m.id}"`:''}>${lines.map(line).join('')}</div>`;
  const tools = c.dev==='desk' ? toolsHTML(m.id) : '';
  const row = cont
    ? `<div class="row cont">${tools}<span class="gut"><span class="ctime">${short(m.time)}</span></span><div class="mc">${body}</div></div>`
    : `<div class="row">${tools}${av(m.who,0,true)}<div class="mc"><div class="mh">${P&&ag?'<span class="tag">Agent</span>':''}<span class="name">${esc(m.who)}</span>${!P&&ag?'<span class="tag">Agent</span>':''}<span class="time">${m.time}</span></div>${P&&m.asks?asksHTML(m):''}${P ? body+(showQ?quoteHTML(m,c):'') : (showQ?quoteHTML(m,c):'')+body}</div></div>`;
  const att = (clamp?`<button class="more${P?'':' today'}" data-act="more" data-mid="${m.id}" hidden></button>`:'') + reactsHTML(m)
    + (m.thread && !P ? threadChip(m) : '') + (c.chips||[]).map(ackHTML).join('') + (c.runAtt||'');
  return `<div class="grp ${ag?'agent':'human'}${fy?' foryou':''}${cont?' contg':''}" data-id="${m.id}">${row}${att?`<div class="att">${att}</div>`:''}</div>`;
}
// messages of a folded run, acknowledgements folded into chips when that tweak is on
function runList(fd){
  const ids = fd.keepFirst ? fd.ids.slice(1) : fd.ids, list=[];
  for (const id of ids){ const m=byId[id];
    if (S.acks==='chip' && ACKS.includes(id)){ const h=list.find(x=>x.m.id===m.replyTo); if (h){ h.chips.push(m); continue; } }
    list.push({m, chips:[]}); }
  return list;
}
function threadMsgs(fd, c, thread){
  let prev = fd.keepFirst ? byId[fd.ids[0]] : byId[byId[fd.ids[0]].replyTo] || null;
  return runList(fd).map(({m,chips})=>{ const h=msgHTML(m,{...c,prev,thread,chips}); prev=m; return h; }).join('');
}
function runHTML(fd, fi, c, stacked){
  const ids = fd.keepFirst ? fd.ids.slice(1) : fd.ids, n=ids.length, noun = fd.keepFirst?'replies':'messages';
  const panel = S.replies==='panel', open = panel ? c.ui.panel===fi : c.ui.runs.has(fi), inCard = open && S.replies==='card';
  const faces = stacked ? '' : `<span class="faces">${[...new Set(ids.map(id=>byId[id].who))].slice(0,4).map(w=>av(w)).join('')}</span>`;
  const tog = panel
    ? `<button class="tog" data-act="run" data-run="${fi}" aria-expanded="${open}">${ic(open?'sidebar-simple':'caret-right')}${open?'Open in the thread panel':`Show ${n} ${noun}`}</button>`
    : `<button class="tog" data-act="run" data-run="${fi}" aria-expanded="${open}">${ic(open?'caret-up':'caret-down')}${open?'Hide':'Show'} ${n} ${noun}</button>`;
  const hideTop = inCard ? `<button class="hidetop" data-act="run" data-run="${fi}">Hide</button>` : '';
  const head = c.dev==='mob'
    ? `<div class="who">${faces}<span>${esc(fd.meta)}</span>${hideTop}</div><div class="whot">${esc(fd.who)}</div><div class="ended"><em>Ended</em>${esc(fd.ended)}</div>`
    : `<div class="who">${faces}<b>${esc(fd.who)}</b><span>${esc(fd.meta)}</span>${hideTop}</div><div class="ended"><em>Ended:</em>${esc(fd.ended)}</div>`;
  return `<div class="run${inCard?' open-in':''}${open&&panel?' active':''}" data-run="${fi}">${head}${inCard?`<div class="thread">${threadMsgs(fd,c,true)}</div>`:''}${tog}</div>`;
}
// a run gets an avatar like any message: three faces in a tight triangle (two on a diagonal when only two took part)
function runStack(fd){
  const who=[...new Set((fd.keepFirst?fd.ids.slice(1):fd.ids).map(id=>byId[id].who))];
  const n = Math.min(3, who.length), sz = n===3 ? 22 : 24;
  return `<span class="avstack n${n}" title="${esc(who.join(', '))}">${who.slice(0,n).map(w=>av(w,sz)).join('')}</span>`;
}
function introHTML(c){
  const inv = (c.mode==='today' || c.dev==='mob') ? `<div class="inv"><button class="invite">${ic('user-plus')}Invite people</button></div>` : '';
  return `<div class="intro" data-id="intro"><div class="mark"><img src="v3/av/room.png" alt=""></div><h2>${esc(R.room)}</h2><div class="meta">${esc(R.created)}. This is the start of the room.</div>${inv}</div>`;
}
const eventsHTML = () => `<div class="events" data-id="events">${R.events.map(([w,what,t])=>`<div class="event">${ic('user-plus')}<span>${esc(w)} ${esc(what)}</span><span class="when">16 Oct, ${t}</span></div>`).join('')}</div>`;
function joinsHTML(c){
  const open=c.ui.joins, faces=`<span class="faces">${['qingyun','Vidhu Tanwar','Mark','Vidhu’s release manager'].map(w=>av(w)).join('')}</span>`;
  return `<div class="joins" data-id="joins"><button class="jbtn" data-act="joins" aria-expanded="${open}" title="${open?'Hide':'See'} each join and invite">${faces}<span class="txt">${esc(R.eventsSummary)}</span><span class="when">16 Oct, 05:34–06:02</span>${ic(open?'caret-up':'caret-down')}</button>${c.dev==='desk'?`<button class="invite">${ic('user-plus')}Invite people</button>`:''}</div>${open?eventsHTML():''}`;
}
const catchHTML = () => `<div class="catch"><div class="hd">${ic('sparkle')}<b>Catch up</b><span>${NEWN} new since ${NEWAT}</span></div><div class="sum">${R.catchup.lines.map(l=>`<p>${esc(l)}</p>`).join('')}</div><div class="ft"><button data-act="first">Jump to first unread</button><span>·</span><button data-act="hidecatch">Hide</button></div></div>`;

function tlHTML(c){
  const P = c.mode!=='today', out=[introHTML(c), P?joinsHTML(c):eventsHTML(), '<div class="day">Today</div>'];
  const NEWL = `<div class="newl" data-id="new"><div class="line">New</div>${P&&!catchHidden?catchHTML():''}</div>`; let newDone = false;
  const foldOf={}, keepFold={};
  if (P) R.folds.forEach((fd,i)=>{ if (fd.keepFirst) keepFold[fd.ids[0]]={fd,i};
    fd.ids.forEach((id,j)=>{ if (fd.keepFirst && j===0) return; foldOf[id]={fd,i,first: fd.keepFirst? j===1 : j===0}; }); });
  const list=[];
  for (const m of R.messages){
    const fo=foldOf[m.id]; if (fo){ if (fo.first && !fo.fd.keepFirst) list.push({run:fo}); continue; }
    if (P && S.acks==='chip' && ACKS.includes(m.id)){ const h=list.find(x=>x.m && x.m.id===m.replyTo); if (h){ h.chips.push(m); continue; } }
    list.push({m, chips:[]});
  }
  let prev=null;
  const below = (fd,i) => { if (S.replies==='below' && c.ui.runs.has(i)){ out.push(threadMsgs(fd,c,false)); prev=byId[fd.ids[fd.ids.length-1]]; return true; } return false; };
  for (const it of list){
    if (!newDone && ((it.m && it.m.id===U) || (it.run && it.run.fd.ids.includes(U)))){ out.push(NEWL); newDone = true; prev = null; }
    if (it.run){ out.push(`<div class="grp runwrap" data-id="run${it.run.i}"><div class="row runrow">${runStack(it.run.fd)}<div class="mc">${runHTML(it.run.fd,it.run.i,c,true)}</div></div></div>`);
      if (!below(it.run.fd,it.run.i)) prev=null; continue; }
    const kf = keepFold[it.m.id];
    out.push(msgHTML(it.m, {...c, prev, chips:it.chips, runAtt: kf ? runHTML(kf.fd,kf.i,c) : ''})); prev=it.m;
    if (kf) below(kf.fd,kf.i);
  }
  if (!newDone) out.splice(3,0,NEWL);
  return out.join('');
}
function tlClass(dev, mode){
  const P = mode!=='today';
  return ['tl', dev==='mob'?'mob':'dk', P&&'prop', mode==='bubbles'&&'bub', P&&S.avsq==='square'&&'sq', P&&S.names==='ink'&&'inkn',
    P&&S.people==='card'&&'ppl', P&&S.quotes==='tint'&&'qtint', P&&S.space==='grouped'&&'sg', S.pgap==='slack'&&'pgap', 'hv-'+S.hover].filter(Boolean).join(' ');
}
function tlStyle(dev, mode){
  const type = `--font:'${FONTS[S.font]||'Inter'}';--fs:${SIZE[S.size]+(dev==='mob'?1:0)}px;--lh:${LH[S.size]+LEAD[S.lead]}px`;
  if (mode==='today') return type+';--cap:9999px';
  return `--font:'${FONTS[S.font]||'Inter'}';--fs:${SIZE[S.size]+(dev==='mob'?1:0)}px;--lh:${LH[S.size]+LEAD[S.lead]}px;--cap:${S.width==='720'?'720px':'9999px'}`;
}

// ---------- clamping, measured from the real layout
function clampOne(b, ui){
  if (!b || !b.offsetParent) return;
  const g=b.closest('.grp'), btn=g.querySelector(':scope > .att > .more'), n=+b.dataset.clamp; if (!btn) return;
  b.style.maxHeight=''; b.classList.remove('cut');
  const lh=parseFloat(getComputedStyle(b).lineHeight), kids=[...b.children], top0=kids[0].offsetTop;
  let total=0; const info=kids.map(k=>{ const L=Math.max(1,Math.round(k.offsetHeight/lh)); const r={k,t:k.offsetTop-top0,L,before:total}; total+=L; return r; });
  if (total <= n+2){ btn.hidden=true; return; }
  const P=b.closest('.tl').classList.contains('prop'); btn.hidden=false;
  if (ui.more.has(b.dataset.cid)){ btn.innerHTML = P ? `${ic('caret-up')}<b>Show less</b>` : 'Show less'; btn.setAttribute('aria-expanded','true'); return; }
  let cut=0; for (const r of info) if (r.before+r.L >= n){ cut = r.t + (n-r.before)*lh; break; }
  b.style.maxHeight=cut+'px'; b.classList.add('cut'); btn.setAttribute('aria-expanded','false');
  const hid=info.filter(r=>r.t >= cut-1), heads=hid.filter(r=>r.k.classList.contains('h')).map(r=>r.k.textContent), items=hid.filter(r=>r.k.classList.contains('li')).length;
  const inside = heads.length ? heads.slice(0,4).join(', ') : items ? `${items} more items` : '';
  btn.innerHTML = P ? `${ic('caret-down')}<b>Show ${total-n} more lines</b>${inside?`<span>·</span><span>${esc(inside)}</span>`:''}` : 'Show more';
}
const clampAll = (root, ui) => root.querySelectorAll('.body[data-clamp]').forEach(b=>clampOne(b,ui));

// ---------- render with the reading position kept
function anchorOf(dev, el){
  const sc=SC(dev), host=HOST(dev); if (!host.firstElementChild || !sc.clientHeight) return null;
  if (el){ const g=el.closest('#'+host.id+' > .grp, #'+host.id+' > [data-id]'); if (g){ const y=offY(g,sc)-sc.scrollTop; return {id:g.dataset.id, d: Math.max(y, dev==='desk'?124:132)}; } }
  if (sc.scrollTop+sc.clientHeight >= sc.scrollHeight-4) return {bottom:true};
  for (const g of host.children){ if (!g.dataset.id) continue; const y=offY(g,sc); if (y+g.offsetHeight > sc.scrollTop+40) return {id:g.dataset.id, d:y-sc.scrollTop}; }
  return {bottom:true};
}
function restore(dev, a){
  const sc=SC(dev);
  if (!a){ const n=HOST(dev).querySelector(':scope > [data-id="new"]'); sc.scrollTop = n ? offY(n,sc) - (dev==='desk'?118:126) : sc.scrollHeight; return; }
  if (a.bottom){ sc.scrollTop=sc.scrollHeight; return; }
  const g=HOST(dev).querySelector(`:scope > [data-id="${a.id}"]`); if (g) sc.scrollTop=offY(g,sc)-a.d; else sc.scrollTop=sc.scrollHeight;
}
function render(dev, keep=true, el){
  const host=HOST(dev), a = keep ? anchorOf(dev, el) : null, c={dev, mode:S.mode, ui:UI[dev]};
  host.className = tlClass(dev, S.mode); host.style.cssText = tlStyle(dev, S.mode);
  host.innerHTML = tlHTML(c); clampAll(host, UI[dev]); restore(dev, a); pill(dev); panel(dev);
}
function renderAll(keep=true){ render('desk',keep); render('mob',keep); stats(); }

// ---------- jump pill / Activity bar, with a stepper through what's for you
function forYouList(){ return ['m1','m12','m23'].map(id=>byId[id]).filter(forYou).map(m=>({id:m.id, why: m.asks?'Asks you':`${m.who.split(' ')[0]} mentioned you`, time:m.time})); }
function jumpTo(dev, id){
  const sc=SC(dev), g=HOST(dev).querySelector(`[data-id="${id}"]`); if (!g) return false;
  sc.scrollTo({top: offY(g,sc)-(dev==='desk'?124:132), behavior: reduce?'auto':'smooth'});
  g.classList.remove('flash'); void g.offsetWidth; g.classList.add('flash'); return true;
}
function pill(dev){
  const el=$(dev==='desk'?'djp':'mjp'), ui=UI[dev];
  if (S.mode==='today'){ el.className='jp'; el.innerHTML=`<b>${NEWN} new messages</b><span class="rest">· Jump</span>`; el.setAttribute('role','button'); el.onclick=()=>jumpTo(dev,'new'); return; }
  const L=forYouList(), asks=L.filter(x=>x.why==='Asks you').length;
  if (ui.step>=0 && L.length){
    ui.step=Math.min(ui.step, L.length-1); const it=L[ui.step];
    el.className='jp step'+(asks?' needs':''); el.removeAttribute('role');
    el.innerHTML=`<button data-s="-1" aria-label="Previous">${ic('caret-up')}</button><span class="lab"><b>${ui.step+1} of ${L.length}</b><span class="rest">${esc(it.why)} · ${short(it.time)}</span></span><button data-s="1" aria-label="Next">${ic('caret-down')}</button><button data-s="x" aria-label="Close">${ic('x')}</button>`;
    el.onclick=e=>{ const b=e.target.closest('button'); if (!b) return; if (b.dataset.s==='x'){ ui.step=-1; pill(dev); return; }
      ui.step=(ui.step + +b.dataset.s + L.length) % L.length; pill(dev); jumpTo(dev, L[ui.step].id); };
    return;
  }
  ui.step=-1;
  const ment=L.find(x=>x.why!=='Asks you'), parts=[];
  if (ment) parts.push(ment.why); if (asks) parts.push(`${asks} ask${asks>1?'s':''} for you`); parts.push(NEWN+' new');
  el.className='jp'+(asks?' needs':''); el.setAttribute('role','button');
  el.innerHTML=`<span class="dot"></span><b>${esc(parts[0])}</b><span class="rest">· ${esc(parts.length>1?parts.slice(1).join(' · '):'Jump')}</span>`;
  el.onclick=()=>{ if (L.length){ ui.step=0; pill(dev); jumpTo(dev, L[0].id); } else jumpTo(dev,'new'); };
}

// ---------- thread side panel (desktop) / thread screen (phone)
function panel(dev){
  const p=$(dev==='desk'?'dthp':'mthp'), ui=UI[dev], on = S.replies==='panel' && ui.panel!=null && S.mode!=='today';
  p.classList.toggle('on', on); if (dev==='desk') $('desk').classList.toggle('thopen', on);
  if (!on){ p.innerHTML=''; return; }
  const fd=R.folds[ui.panel], c={dev, mode:S.mode, ui}, root=byId[fd.keepFirst ? fd.ids[0] : byId[fd.ids[0]].replyTo];
  const n = fd.ids.length - (fd.keepFirst?1:0), sb = dev==='mob' ? `<div class="th-sb" style="background-image:url(v3/img/${S.theme}/mob_ovl_${S.glass==='liquid'?'liquid':'std'}.png)"></div>` : '';
  p.innerHTML = `${sb}<div class="th-h">${dev==='mob'?`<button data-act="thclose" aria-label="Back to the room">${ic('caret-left')}</button>`:''}<div class="t"><b>Thread</b><span>${esc(fd.who)}</span></div>${dev==='desk'?`<button data-act="thclose" aria-label="Close thread">${ic('x')}</button>`:''}</div>`
    + `<div class="th-b"><div class="${tlClass(dev,S.mode)}" style="${tlStyle(dev,S.mode)}">${msgHTML(root,{...c,prev:null,thread:true})}<div class="day">${n} ${fd.keepFirst?'replies':'messages'} · ${esc(fd.meta.split(' · ')[1]||'')}</div>${threadMsgs(fd,c,true)}</div></div>`;
  clampAll(p, ui);
}

// ---------- clicks inside the chats
document.addEventListener('click', e=>{
  const b=e.target.closest('[data-act]'); if (!b) return; const scope=b.closest('#desk, #room'); if (!scope) return;
  const dev = scope.id==='room' ? 'mob' : 'desk', ui=UI[dev], a=b.dataset.act, sc=SC(dev);
  if (a==='more'){ const id=b.dataset.mid; ui.more.has(id) ? ui.more.delete(id) : ui.more.add(id); const g=b.closest('.grp'); clampOne(g.querySelector('.body[data-clamp]'), ui);
    if (!ui.more.has(id) && g.closest('.scroll')===sc){ const y=offY(g,sc); if (y < sc.scrollTop) sc.scrollTop = y-(dev==='desk'?124:132); } }
  else if (a==='run'){ const fi=+b.dataset.run;
    if (S.replies==='panel'){ ui.panel = ui.panel===fi ? null : fi; render(dev,true,b); }
    else { ui.runs.has(fi) ? ui.runs.delete(fi) : ui.runs.add(fi); render(dev,true,b); } }
  else if (a==='joins'){ ui.joins=!ui.joins; render(dev,true,b); }
  else if (a==='first'){ jumpTo(dev,U); }
  else if (a==='hidecatch'){ catchHidden=true; renderAll(); }
  else if (a==='quote'){ const to=b.dataset.to; if (!jumpTo(dev,to)){ const fi=R.folds.findIndex(f=>f.ids.includes(to));
      if (fi>=0){ if (S.replies==='panel'){ ui.panel=fi; render(dev); } else { ui.runs.add(fi); render(dev); jumpTo(dev,to); } } } }
  else if (a==='ask'){ const id=b.dataset.mid; if (b.dataset.v==='undo') delete done[id]; else done[id]=b.dataset.v; renderAll(); }
  else if (a==='react'){ const r=byId[b.dataset.mid].reactions[+b.dataset.i], w=r[1], k=w.indexOf('You'); k>=0 ? w.splice(k,1) : w.push('You');
    if (!w.length) byId[b.dataset.mid].reactions.splice(+b.dataset.i,1); renderAll(); }
  else if (a==='copy'){ const m=byId[b.dataset.mid]; navigator.clipboard && navigator.clipboard.writeText(m.body.map(l=>l.replace(/^# /,'').replace(/^- /,'• ')).join('\n')).catch(()=>{});
    b.innerHTML=ic('check'); setTimeout(()=>{ b.innerHTML=ic('copy'); },1200); }
  else if (a==='thclose'){ ui.panel=null; render(dev); }
});
// hover follows a real pointer (mouse or trackpad, iPad included), so it never sticks after a tap
let hvG = null, hvR = null;
function setHv(e){
  const t = e.target; let g = t.closest && t.closest('.tl .grp:not(.runwrap)');
  const run = t.closest && t.closest('.run'); if (g && run && g.contains(run) && !run.contains(g)) g = null;   // over a folded run card: no message hover
  if (g!==hvG){ hvG && hvG.classList.remove('hv'); hvG=g; g && g.classList.add('hv'); }
  const r = t.closest && t.closest('.react'); if (r!==hvR){ hvR && hvR.classList.remove('hv'); hvR=r; r && r.classList.add('hv'); }
}
document.addEventListener('pointerover', e=>{ if (e.pointerType==='mouse' || e.pointerType==='pen') setHv(e); });
document.addEventListener('pointerdown', e=>{ if (e.pointerType==='touch'){ hvG && hvG.classList.remove('hv'); hvR && hvR.classList.remove('hv'); hvG=hvR=null; } }, true);
// touch: press and hold a message for its actions, the touch version of hover (phone and iPad)
let lpT = 0, lpAt = null;
const clearLP = () => { document.querySelectorAll('.grp.lp').forEach(g=>{ g.classList.remove('lp'); const t=g.querySelector(':scope>.row>.tools.lpbar'); if (t) t.remove(); }); };
const LPROOTS = [$('room'), $('desk')];
LPROOTS.forEach(root=>root.addEventListener('pointerdown', e=>{
  if (e.pointerType!=='touch' || e.target.closest('button,.quote,.jp,[data-act],a')) return;
  const g = e.target.closest('.tl .grp:not(.runwrap)'); if (!g) { clearLP(); return; }
  lpAt = {x:e.clientX, y:e.clientY}; clearTimeout(lpT);
  lpT = setTimeout(()=>{ if (S.hover==='off') return; clearLP(); g.classList.add('lp'); const row=g.querySelector(':scope>.row');
    const old=row.querySelector(':scope>.tools'); if (old) old.remove();
    row.insertAdjacentHTML('afterbegin', toolsHTML(g.dataset.id).replace('class="tools"','class="tools lpbar"')); navigator.vibrate && navigator.vibrate(8); }, 450);
}));
LPROOTS.forEach(root=>{ root.addEventListener('pointermove', e=>{ if (lpAt && Math.hypot(e.clientX-lpAt.x, e.clientY-lpAt.y) > 8){ clearTimeout(lpT); lpAt=null; } });
  ['pointerup','pointercancel'].forEach(t=>root.addEventListener(t, ()=>{ clearTimeout(lpT); lpAt=null; }));
  root.addEventListener('contextmenu', e=>{ if (e.target.closest('.tl')) e.preventDefault(); }); });
document.addEventListener('pointerdown', e=>{ if (!e.target.closest('.grp.lp')) clearLP(); }, true);
document.addEventListener('keydown', e=>{ if ((e.key==='Enter'||e.key===' ') && e.target.matches('.quote[data-act]')){ e.preventDefault(); e.target.click(); } });

// ---------- stats: screens of scrolling, measured off-screen with the current tweaks
function stats(){
  clearTimeout(stats.t); stats.t=setTimeout(()=>{
    const box=$('measure'), res={};
    for (const dev of ['desk','mob']) for (const mode of ['today','proposed','bubbles']){
      box.style.width = (dev==='desk' ? (HOST('desk').clientWidth||1039) : 400)+'px';
      box.innerHTML = `<div class="${tlClass(dev,mode)}" style="${tlStyle(dev,mode)}">${tlHTML({dev,mode,ui:blankUI()})}</div>`;
      clampAll(box, blankUI()); res[dev+mode] = ((box.firstElementChild.offsetHeight + (dev==='desk'?88:115)) / VIEW[dev]).toFixed(1);
    }
    box.innerHTML='';
    $('stats').innerHTML = `<span>Screens of scrolling, desktop: <b>${res.desktoday}</b> as today · <b>${res.deskproposed}</b> proposed · <b>${res.deskbubbles}</b> with bubbles</span><span>Phone: <b>${res.mobtoday}</b> as today · <b>${res.mobproposed}</b> proposed · <b>${res.mobbubbles}</b> with bubbles</span>`;
  }, 120);
}

// ---------- chrome: glass, theme, images
const img = k => `v3/img/${S.theme}/${k}.png`;
function chrome(){
  const lq = S.glass==='liquid';
  document.body.dataset.theme = S.theme;
  $('stage').classList.toggle('liquid', lq);
  document.querySelectorAll('img[data-k]').forEach(i=>{ i.src = img(i.dataset.k.replace('{icons}', S.icons==='off'?'off':'on')); });
  $('movl').src = img(lq ? 'mob_ovl_liquid' : 'mob_ovl_std');
  $('room').style.backgroundImage = lq ? 'none' : `url(${img('mob_base')})`;
  const lab = S.sidebar==='closed' ? 'Expand sidebar' : 'Collapse sidebar'; $('sideToggle').setAttribute('aria-label', lab); $('sideToggle').title = lab;
  $('stage').dataset.show = S.show; sidebarType();
  $('tweaks').classList.toggle('today', S.mode==='today');
}
// ---------- sidebar: live HTML from the Figma "Navigation" frame (rows 40, avatars 32, library tokens),
// so room names follow the font and size tweaks and rows have a real hover
const LOGO = `<svg class="logo" width="80" height="20" viewBox="0 0 80 20" fill="#B7B2AD" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="s.space"><path d="M18.4817 14.4507H21.9445V17.7953H18.4817V14.4507Z"/><path d="M22.8397 12.2069L26.0129 11.8022C26.1017 14.046 26.9064 15.3265 28.4038 15.3265C29.4545 15.3265 30.1686 14.6304 30.1686 13.5975C30.1686 10.2529 23.2639 12.3186 23.2865 6.45981C23.2865 3.83395 25.4088 1.85889 28.1579 1.85889C30.9067 1.85889 33.2071 3.76595 33.3188 7.02155L30.034 7.38095C29.9888 5.47388 29.0952 4.59807 28.1579 4.59807C27.2205 4.59807 26.6829 5.31686 26.6829 6.12467C26.6829 9.424 33.5421 7.15755 33.5421 13.4421C33.5421 16.136 31.4198 18.0657 28.4038 18.0657C25.119 18.0657 23.0194 15.7312 22.8397 12.2069Z"/><path d="M44.6236 7.582C44.6236 10.836 42.7471 13.0361 39.3945 13.0361H37.9424V17.794H34.635V2.12793H39.3945C42.7457 2.12793 44.6236 4.328 44.6236 7.582ZM41.2498 7.582C41.2498 5.78664 40.2898 4.82178 38.8359 4.82178H37.9424V10.3438H38.8359C40.2881 10.3438 41.2498 9.35631 41.2498 7.58362V7.582Z"/><path d="M52.7343 14.0689H48.3552L47.4388 17.794H44.065L47.9974 2.12793H53.1357L57.1133 17.794H53.6505L52.7343 14.0689ZM52.085 11.3767L50.5438 5.13745L49.0026 11.3767H52.0867H52.085Z"/><path d="M56.7557 9.96148C56.7557 5.15822 59.3476 1.85889 63.2345 1.85889C66.4076 1.85889 68.7307 3.81129 69.3345 8.07545L65.9833 8.41219C65.7826 5.67462 64.6657 4.55112 63.2345 4.55112C61.3583 4.55112 60.1295 6.72855 60.1295 9.95986C60.1295 13.1912 61.3583 15.3686 63.2571 15.3686C64.7321 15.3686 65.8717 13.91 65.9833 11.7552L69.291 11.9349C69.0448 15.639 66.7443 18.0624 63.2588 18.0624C59.3493 18.0624 56.7574 14.7631 56.7574 9.95986L56.7557 9.96148Z"/><path d="M70.5405 2.12939H79.4995V4.82325H73.8464V8.37022H78.695V11.0641H73.8464V15.1049H79.566V17.7987H70.539V2.13263L70.5405 2.12939Z"/><path d="M17.5395 1.79111C14.1932 -1.36088 8.022 -0.243858 3.75783 4.28581C-0.507973 8.81388 -1.25267 15.0402 2.0936 18.1922C5.43986 21.3441 11.6111 20.2271 15.8753 15.6974C20.1411 11.1694 20.8858 4.9431 17.5395 1.79111ZM13.3546 9.25262C14.4846 10.3178 13.6201 13.0716 11.4233 15.4044C9.22645 17.7373 6.52938 18.7652 5.39776 17.7016C4.26778 16.6364 5.13226 13.8826 7.32912 11.5498C7.46348 11.4074 7.59786 11.2714 7.73545 11.1386C7.13971 11.1904 6.63459 11.0625 6.28169 10.729C5.15169 9.66381 6.01619 6.91007 8.21302 4.57724C10.4099 2.2444 13.107 1.21639 14.2386 2.28C15.3686 3.34524 14.5041 6.09898 12.3072 8.43181C12.1729 8.57429 12.0385 8.71026 11.9009 8.84303C12.4966 8.79122 13.0017 8.91912 13.3546 9.25262Z"/></svg>`;
const SB = [
  ['Starred', [['UI bugs','room','03',{med:1}], ['Susan-dev','room','01',{bold:1,count:3}], ['Igor Komolov','human',null,{bold:1,count:1}]]],
  ['Your agents', [['Susan’s product manager','agent','01'], ['Susan’s QA','agent','03',{bold:1,dot:1}], ['Susan’s Dev3','agent','02']]],
  ['Rooms', [['Community Support','room','06',{bold:1,count:24}], ['Release train','room','02',{sel:1}], ['Invoke x AG2 – Product Design','room','01'], ['Design reviews','room','05']]],
  ['Direct messages', [['qingyun','human',null,{bold:1,dot:1}], ['Vidhu Tanwar','human'], ['Adina Egami','human']]],
];
function navHTML(liq){
  const avs = (name,kind,art) => kind==='room' ? `<span class="sav room"><img src="v3/av/room_${art}.png" alt=""></span>`
    : kind==='agent' ? `<span class="sav ag"><img src="v3/av/art_${art}.png" alt=""></span>` : `<span class="sav"><img src="v3/av/${PHOTO[name]}.png" alt=""></span>`;
  const row = ([name,kind,art,o={}]) => `<a class="srow${o.sel?' sel':''}${o.bold?' unread':''}${o.med?' med':''}${kind==='room'?' isroom':''}" href="#" ${o.sel?'aria-current="page"':''} onclick="return false">${avs(name,kind,art)}<span class="sn">${esc(name)}</span>${o.count?`<span class="sbadge">${o.count}</span>`:''}${o.dot?'<span class="sdot" aria-label="unread"></span>':''}</a>`;
  return `<div class="sws">${LOGO}<span class="ssp"></span><button class="sib" title="Notifications" aria-label="Notifications">${ic('bell')}</button><button class="sib" title="New" aria-label="New">${ic('plus')}</button>${liq?'':`<button class="sib" id="sideClose" title="Collapse sidebar" aria-label="Collapse sidebar">${ic('sidebar-simple')}</button>`}</div>`
    + `<div class="ssearch">${ic('magnifying-glass')}<span>Find anything</span><kbd>⌘ K</kbd></div>`
    + SB.map(([sec,rows])=>`<div class="ssec" data-sec="${sec}"><div class="sl">${sec}</div>${rows.map(row).join('')}</div>`).join('')
    + `<div class="sfoot"><a class="srow" href="#" onclick="return false"><span class="sav ic">${ic('arrow-square-out')}</span><span class="sn">Download desktop app</span></a><a class="srow" href="#" onclick="return false"><span class="sav ic"><i class="me">M</i></span><span class="sn">Matt Morgan</span></a></div>`;
}
$('sbStd').innerHTML = navHTML(false); $('sbLiq').innerHTML = navHTML(true);
function sidebarType(){
  const sb=$('sidebar'); sb.style.setProperty('--sb-font', `'${FONTS[S.font]||'Inter'}'`); sb.style.setProperty('--sb-fs', SIZE[S.size]+'px'); sb.style.setProperty('--sb-lh', ({s:20,m:22,l:24})[S.size]+'px');
  sb.classList.toggle('noic', S.icons==='off');
}
function setSidebar(open){ S.sidebar = open?'open':'closed'; $('desk').classList.toggle('collapsed', !open); chrome(); sync(); }
$('sideClose').addEventListener('click', ()=>setSidebar(false));
$('sideOpen').addEventListener('click', ()=>setSidebar(true));
$('sideToggle').addEventListener('click', ()=>setSidebar(S.sidebar==='closed'));

// ---------- Tweaks preview: a live sample of what the option you're on changes, drawn by the same renderer
const PHONE = () => matchMedia('(max-width: 760px)').matches;
let twKey = null, PUI = blankUI(), puiKey;   // the preview keeps its own open / closed state per option
// one sample for every option that can show on it, so you compare on the same messages:
// qingyun's release notes (headings, bullets, a folded agent run), Yixuan, a product manager post with a quote, and the "Noted." ack right under it
const SHARED_FOCUS = {space:0, font:0, size:0, lead:0, pgap:0, mode:0, theme:0, width:0, avsq:['[data-id="m25"]',16], names:['[data-id="m25"]',16],
  people:['[data-id="m24"]',16], hover:['[data-id="m24"]',24], quotes:['[data-id="m25"]',16], qabove:['[data-id="m26"]',150], acks:['[data-id="m26"], .ack',150], replies:['.run',40]};
const isShared = k => k==null || k in SHARED_FOCUS;
function previewHTML(k){
  const everyVersion = ['mode','theme','font','size','lead','pgap','hover'].includes(k);
  const mode = (S.mode==='today' && !everyVersion) ? 'proposed' : S.mode, ui = PUI;
  let dev = PHONE() ? 'mob' : 'desk', note = '', wide = false;
  if (k==='width' || k==='hover') dev = 'desk';
  const c = {dev, mode, ui}, M = id => byId[id], cl = (h,n) => h.replace(/data-clamp="\d+"/g, `data-clamp="${n}"`);
  const fh = h => h.replace(/class="grp /, 'class="grp fh ');
  let html;
  switch (k){
    case 'glass':
      return {raw:`<div class="tw-chrome" style="background-image:url(${img(S.glass==='liquid'?'mob_ovl_liquid':'mob_ovl_std')})"></div>`, note:'The room header on the phone. Desktop gets glass pills too.'};
    case 'icons':
      return {raw:`<div class="sidebar tw-sb${S.icons==='off'?' noic':''}" style="--sb-font:'${FONTS[S.font]||'Inter'}';--sb-fs:${SIZE[S.size]}px;--sb-lh:${({s:20,m:22,l:24})[S.size]}px"><nav class="sb">${navHTML(true)}</nav></div>`, note:'The sidebar. Room names follow your font and text size.', focus:['[data-sec="Rooms"]',8]};
    case 'group': {
      const who = M('m2').who, a = {id:'px1',who,kind:'agent',time:'9:02 AM',body:['#6841 is up for review. It keeps the composer draft when you switch rooms.']},
            b = {id:'px2',who,kind:'agent',time:'9:04 AM',body:['Also pushed the iPad split view fix to the same branch.']};
      html = msgHTML(a,{...c,prev:null}) + msgHTML(b,{...c,prev:a}); note = 'A made-up pair: one sender, two minutes apart.'; break; }
    case 'order':
      html = cl(msgHTML(M('m1'),{...c,prev:null}),7); break;
    default: {
      const fi = R.folds.findIndex(f=>f.keepFirst), fd = R.folds[fi];
      if (k==='replies' && ui.init!==S.replies){ ui.init=S.replies; ui.runs=new Set([fi]); ui.panel = S.replies==='panel' ? fi : null; }
      const P = mode!=='today', below = P && S.replies==='below' && ui.runs.has(fi);
      html = cl(msgHTML(M(fd.ids[0]),{...c,prev:null,runAtt: P ? runHTML(fd,fi,c) : ''}),6);
      if (below) html += cl(threadMsgs(fd,c,false),2);
      if (P && S.replies==='panel' && ui.panel===fi) html += `<div class="tw-mini"><div class="tw-mini-h"><b>Thread</b><span>${esc(fd.who)}</span></div>${cl(threadMsgs(fd,c,true),2)}</div>`;
      const chip = P && S.acks==='chip';
      let tail = msgHTML(M('m24'),{...c,prev:below?M(fd.ids[fd.ids.length-1]):M(fd.ids[0])}) + cl(msgHTML(M('m25'),{...c,prev:M('m24'),chips: chip?[M('m26')]:[]}),3) + (chip ? '' : msgHTML(M('m26'),{...c,prev:M('m25')}));
      if (k==='hover') tail = tail.replace(/class="grp (human|agent)/g, 'class="grp fh $1');
      html += tail;
      if (k==='hover') note = S.hover==='off' ? 'No hover state at all.' : 'Shown as if the pointer were on each message. Desktop only.';
      if (k==='width'){ wide = true; note = 'The desktop chat, scaled down.'; }
      if (k==='replies') note = {below:'Opened: the replies drop into the timeline under the card.', card:'Opened: the replies stay inside the card.', panel: dev==='mob'?'Opened: the thread takes over the screen.':'Opened: the thread sits beside the chat.'}[S.replies];
      if (k==='qabove') note = '“Noted.” replies to the message right above it.';
    }
  }
  return {html, note, dev, mode, wide, focus: SHARED_FOCUS[k] || null, shared: isShared(k)};
}
function renderPreview(k = twKey, ov, keep){
  const box = $('twPrevB'); if (!box || !box.offsetParent) return;   // desktop shows the real chat instead
  const sk = isShared(k) ? 'shared' : k, same = sk===puiKey; if (!same){ PUI = blankUI(); puiKey = sk; }
  const y = box.scrollTop;
  const was = ov ? S[ov[0]] : null; if (ov) S[ov[0]] = ov[1];
  try {
    const row = TWEAKS.flatMap(x=>x[1]).find(r=>r[0]===k), opt = row && row[2].find(o=>o[0]===S[k]);
    $('twPrevLab').textContent = row ? `${row[1]} · ${opt?opt[1]:''}` : 'Your settings';
    $('twPrev').classList.toggle('trying', !!ov);
    const p = previewHTML(k);
    if (p.raw){ box.innerHTML = p.raw; if (p.focus) p.focus = p.focus; }
    else {
      box.innerHTML = `<div class="tw-sc"><div class="${tlClass(p.dev,p.mode)}" style="${tlStyle(p.dev,p.mode)}">${p.html}</div></div>`;
      const sc = box.firstElementChild;
      if (p.wide){ const w = box.clientWidth - 8, s = w/1039; sc.style.width='1039px'; clampAll(box, PUI); const h=sc.offsetHeight; sc.style.transform=`scale(${s})`; sc.style.transformOrigin='0 0'; sc.style.marginBottom=(h*s-h)+'px'; }
      else clampAll(box, PUI);
    }
    box.scrollTop = y;
    if (keep) return;
    const f = p.focus && box.querySelector(p.focus[0]), to = f ? Math.max(0, offY(f, box) - p.focus[1]) : 0;
    if (same && p.shared && !reduce) box.scrollTo({top:to, behavior:'smooth'}); else box.scrollTop = to;
    $('twPrevN').textContent = (p.note || '') + (p.mode!==S.mode ? (p.note?' ':'') + 'Shown as Proposed.' : '');
    if (!same){ box.classList.remove('swap'); void box.offsetWidth; box.classList.add('swap'); }
  } finally { if (ov) S[ov[0]] = was; }
}

// ---------- switches: the main bar and the Tweaks panel
const TWEAKS = [
  ['View', [
    ['mode','Version',[['today','As today'],['proposed','Proposed'],['bubbles','Bubbles']],'',1],
    ['theme','Theme',[['light','Light'],['dark','Dark']],'Press D.',1],
  ]],
  ['Type', [
    ['font','Font',[['inter','Inter'],['lato','Lato'],['atkinson','Atkinson Hyperlegible Next'],['plex','IBM Plex Sans'],['figtree','Figtree']],'The chat timeline only. Sidebar, header and composer stay Inter.',1],
    ['size','Text size',[['s','14'],['m','15'],['l','16']],'Message text and sidebar room names, in every version. The phone runs one step up: 15 / 16 / 17. Names, times and labels in messages keep their size.',1],
    ['lead','Line spacing',[['tight','Tight'],['std','Standard'],['rel','Relaxed']],'2px less or more than Standard (14/22, 15/23, 16/24).',1],
    ['pgap','Paragraph gap',[['std','Standard'],['slack','Slack-like']],'Slack-like opens up the space between paragraphs and keeps list items close together.',1],
  ]],
  ['Messages', [
    ['hover','Hover',[['all','Every message'],['people','People only'],['off','Off']],'On desktop, pointing at a message tints it and shows an action bar (react, reply, copy, more). Phones have no hover, so press and hold a message instead. With People only, agents still get the action bar.',1],
    ['avsq','Agent avatars',[['circle','Circle + owner dot'],['square','Rounded square']]],
    ['names','Agent names',[['grey','Grey'],['ink','Ink']]],
    ['people','People’s messages',[['off','Plain'],['card','Faint card']]],
    ['quotes','Reply quotes',[['outline','Outline'],['tint','Tinted']]],
    ['qabove','Quote of the message right above',[['show','Show'],['hide','Hide']]],
    ['acks','Acknowledgements',[['msg','As messages'],['chip','As chips']],'“Approved.”, “Noted…” and “Thanks, I’ll hold…” become a small chip under the message they answer.'],
  ]],
  ['Replies', [
    ['replies','Agent runs open',[['below','Below'],['card','Inside the card'],['panel','Side panel']],'How a folded agent conversation opens. Inside the card adds a thread rail and Hide at the top and bottom. Side panel is a separate screen on the phone.'],
  ]],
  ['Layout', [
    ['space','Spacing',[['grouped','Grouped · 3 : 1'],['even','Even (before)']],'Grouped keeps a message’s parts close (the name sits on its text, 8px to reactions and between blocks) and puts at least 3× that, 24px or more, between messages, so each entry reads as one unit. Measured as visible ink, not boxes. Inside a post: list items 2px, paragraphs 6px, a heading sits 2px from its text with 12px above it. Even is the earlier spacing.'],
    ['width','Line length',[['720','Capped at 720'],['full','Full width']],'Message text stops at 720px so lines stay around 80–90 characters. Full lets it run the width of the chat. Desktop only: the phone is narrower than 720.'],
  ]],
  ['With their own preview', [
    ['glass','Style',[['strip','Standard'],['liquid','Liquid glass']],'The chrome around the chat: sidebar, header, composer and pill.',1],
    ['icons','Room icons',[['on','On'],['off','Off']],'Sidebar room marks. Press I.',1],
    ['group','Group messages',[['off','Off'],['on','On']],'Back-to-back messages from one sender within 15 minutes drop the repeated face and name. Rare in this room: agents take turns.'],
    ['order','Agent posts that ask you',[['written','As written'],['needs','What you need to do first']]],
  ]],
];
function buildTweaks(){
  $('twBody').innerHTML = TWEAKS.map(([sec,rows])=>`<section class="tw-sec"><h3>${sec}</h3>${rows.map(([k,label,opts,hint,always])=>
    `<div class="tw-row${always?' always':''}" data-k="${k}"><span class="tw-l" id="tw-${k}">${label}</span><div class="sw${opts.length>3||k==='order'||k==='avsq'?' wrap':''}${k==='font'?' fonts':''}" role="group" aria-labelledby="tw-${k}">${opts.map(([v,t])=>
      `<button data-k="${k}" data-v="${v}"${k==='font'?` style="font-family:'${FONTS[v]}',Inter,sans-serif"`:''}>${t}</button>`).join('')}</div>${hint?`<p class="tw-h">${hint}</p>`:''}</div>`).join('')}</section>`).join('');
}
function sync(){
  const u=new URL(location); for (const [k,v] of Object.entries(S)){ if (k in DEFAULTS && DEFAULTS[k]===v) u.searchParams.delete(k); else u.searchParams.set(k,v); }
  history.replaceState(null,'',u);
  document.querySelectorAll('button[data-k]').forEach(b=>b.setAttribute('aria-pressed', S[b.dataset.k]===b.dataset.v));
  const lab=(k)=>TWEAKS.flatMap(x=>x[1]).find(r=>r[0]===k)[2].find(o=>o[0]===S[k])[1]; $('l-tw').innerHTML=`${esc(lab('mode'))}<span class="lx"> · ${esc(lab('glass'))} · ${esc(lab('theme'))}</span>`;
  const n=Object.keys(DEFAULTS).filter(k=>S[k]!==DEFAULTS[k]).length; $('twCount').textContent = n ? n : ''; $('twCount').hidden=!n;
}
function apply(k){
  if (k==='mode'){ for (const d of ['desk','mob']){ UI[d].step=-1; UI[d].panel=null; } chrome(); render('desk',false); render('mob',false); stats(); }
  else if (k==='glass' || k==='icons' || k==='show'){ chrome(); if (k==='glass'){ panel('mob'); } if (k==='show') requestAnimationFrame(()=>{ clampAll(HOST('desk'),UI.desk); clampAll(HOST('mob'),UI.mob); }); }
  else if (k==='theme'){ chrome(); panel('mob'); }
  else { if (k==='size' || k==='font') chrome(); if (k==='replies'){ for (const d of ['desk','mob']){ UI[d].panel=null; } } renderAll(); }
  sync(); renderPreview();
}
document.addEventListener('click', e=>{ const b=e.target.closest('button[data-k]'); if (!b) return; S[b.dataset.k]=b.dataset.v; if (b.closest('#tweaks')){ twKey=b.dataset.k; trying=false; } apply(b.dataset.k); });
// the preview is live: Show more, agent runs, Approve / Reply and reactions all work in it
$('twPrevB').addEventListener('click', e=>{
  const b=e.target.closest('[data-act]'); if (!b) return; const a=b.dataset.act, ui=PUI;
  if (a==='more'){ const id=b.dataset.mid; ui.more.has(id) ? ui.more.delete(id) : ui.more.add(id); renderPreview(twKey,null,true); }
  else if (a==='run'){ const fi=+b.dataset.run; if (S.replies==='panel') ui.panel = ui.panel===fi ? null : fi; else ui.runs.has(fi) ? ui.runs.delete(fi) : ui.runs.add(fi); renderPreview(twKey,null,true); }
  else if (a==='ask'){ const id=b.dataset.mid; if (b.dataset.v==='undo') delete done[id]; else done[id]=b.dataset.v; renderAll(); renderPreview(twKey,null,true); }
  else if (a==='react'){ const m=byId[b.dataset.mid], r=m.reactions[+b.dataset.i], w=r[1], i=w.indexOf('You'); i>=0 ? w.splice(i,1) : w.push('You'); if (!w.length) m.reactions.splice(+b.dataset.i,1); renderAll(); renderPreview(twKey,null,true); }
  else if (a==='copy'){ const m=byId[b.dataset.mid]; navigator.clipboard && navigator.clipboard.writeText(m.body.join('\n')).catch(()=>{}); b.innerHTML=ic('check'); setTimeout(()=>{ b.innerHTML=ic('copy'); },1200); }
});
// trying an option before choosing it: hover (desktop) or keyboard focus shows it in the preview
const twBody = $('twBody');
let trying = false;   // the preview is showing an option that isn't chosen yet
const tryOpt = b => { trying = true; renderPreview(b.dataset.k, S[b.dataset.k]===b.dataset.v ? null : [b.dataset.k, b.dataset.v]); };
const untry = () => { if (trying){ trying = false; renderPreview(); } };
twBody.addEventListener('pointerover', e=>{ if (e.pointerType!=='mouse') return; const b=e.target.closest('button[data-k]'); if (b) tryOpt(b); else untry(); });
twBody.addEventListener('pointerleave', e=>{ if (e.pointerType==='mouse') untry(); });
twBody.addEventListener('focusin', e=>{ const b=e.target.closest('button[data-k]'); if (b && b.matches(':focus-visible')){ twKey=b.dataset.k; tryOpt(b); } });
twBody.addEventListener('focusout', e=>{ if (!twBody.contains(e.relatedTarget)) untry(); });
$('twReset').addEventListener('click', ()=>{ Object.assign(S, DEFAULTS); twKey=null; chrome(); renderAll(); sync(); renderPreview(); });
let lockY = 0;
function lockPage(on){
  const b=document.body;
  if (on && PHONE() && !b.classList.contains('locked')){ lockY=scrollY; b.style.top=(-lockY)+'px'; b.classList.add('locked'); }
  else if (!on && b.classList.contains('locked')){ b.classList.remove('locked'); b.style.top=''; scrollTo(0,lockY); }
}
// phone: half height keeps the page above live (and scrolls the phone into view); full height locks the page
const sheet = $('tweaks'), BODY = document.body;
function setDetent(d){
  const full = d==='full';
  BODY.classList.toggle('tw-full', full && PHONE()); lockPage(full);
  if (d==='closed'){ BODY.classList.remove('tw-open'); $('twBtn').setAttribute('aria-expanded', false); }
  requestAnimationFrame(()=>renderPreview(twKey, null, true));
}
function revealPhone(){
  if (!PHONE() || S.show==='desktop') return;
  const r = $('room').getBoundingClientRect(), top = innerHeight - innerHeight*0.62;
  const sc = r.height/874;   // the phone is drawn scaled; tuck its composer under the sheet so more messages show
  scrollBy({top: r.bottom - top + 118*sc, behavior: reduce ? 'auto' : 'smooth'});
}
const openTweaks = on => {
  if (!on){ setDetent('closed'); return; }
  BODY.classList.add('tw-open'); $('twBtn').setAttribute('aria-expanded', true); renderPreview();
  if (PHONE()){ revealPhone(); } else $('twClose').focus();
};
// drag the grabber or the header: up for full height, down for half, further down to close; a tap toggles half / full
let drag = null;
const grabZone = e => PHONE() && !e.target.closest('button') && (e.target.closest('#twGrab') || e.target.closest('#twHead'));
sheet.addEventListener('pointerdown', e=>{ if (!grabZone(e)) return; drag = {y:e.clientY, h:sheet.offsetHeight, t:performance.now(), moved:false}; try { sheet.setPointerCapture(e.pointerId); } catch(_){} });
sheet.addEventListener('pointermove', e=>{ if (!drag) return; const dy = e.clientY - drag.y;
  if (!drag.moved && Math.abs(dy) < 6) return; drag.moved = true; sheet.style.transition='none';
  sheet.style.height = Math.max(60, Math.min(innerHeight-10, drag.h - dy)) + 'px'; });
const endDrag = e=>{ if (!drag) return; const d = drag; drag = null;
  if (!d.moved){ if (e.type==='pointerup') setDetent(BODY.classList.contains('tw-full') ? 'mid' : 'full'); return; }
  const h = sheet.offsetHeight, v = (e.clientY - d.y) / Math.max(1, performance.now() - d.t), mid = innerHeight*0.62, full = innerHeight-10;
  let to = v > 0.5 ? (h > mid+40 ? 'mid' : 'closed') : v < -0.5 ? 'full' : h < mid*0.65 ? 'closed' : (Math.abs(h-mid) < Math.abs(h-full) ? 'mid' : 'full');
  sheet.style.transition = '';
  if (to==='closed'){ setDetent('closed'); setTimeout(()=>{ sheet.style.height=''; }, 300); }
  else { requestAnimationFrame(()=>{ sheet.style.height=''; }); setDetent(to); }
};
sheet.addEventListener('pointerup', endDrag); sheet.addEventListener('pointercancel', endDrag);
$('twGrab').addEventListener('keydown', e=>{ if (e.key==='Enter'||e.key===' '){ e.preventDefault(); setDetent(BODY.classList.contains('tw-full') ? 'mid' : 'full'); } });
$('twBtn').addEventListener('click', ()=>openTweaks(!document.body.classList.contains('tw-open')));
$('twClose').addEventListener('click', ()=>openTweaks(false));
$('twScrim').addEventListener('click', ()=>openTweaks(false));
document.addEventListener('keydown', e=>{
  if (e.key==='Escape' && document.body.classList.contains('tw-open')){ openTweaks(false); return; }
  if (e.metaKey||e.ctrlKey||e.altKey||e.target.closest('input,textarea,select')) return; const k=e.key.toLowerCase();
  if (k==='i'){ S.icons = S.icons==='on'?'off':'on'; apply('icons'); }
  if (k==='d'){ S.theme = S.theme==='dark'?'light':'dark'; apply('theme'); }
  if (k==='t'){ openTweaks(!document.body.classList.contains('tw-open')); }
  if (k==='['||k==='s'){ setSidebar(S.sidebar==='closed'); }
});

// width changes (sidebar slide, thread panel, resizes, a hidden view coming back) re-measure the clamps
for (const dev of ['desk','mob']){ let w=0, raf=0;
  new ResizeObserver(([en])=>{ const nw=Math.round(en.contentRect.width); if (nw===w) return; w=nw; cancelAnimationFrame(raf);
    raf=requestAnimationFrame(()=>{ const a=anchorOf(dev); clampAll(HOST(dev),UI[dev]); clampAll($(dev==='desk'?'dthp':'mthp'),UI[dev]); restore(dev,a); }); }).observe(SC(dev)); }
// web fonts arriving change line counts
if (document.fonts){ document.fonts.addEventListener('loadingdone', ()=>{ for (const dev of ['desk','mob']){ const a=anchorOf(dev); clampAll(HOST(dev),UI[dev]); restore(dev,a); } stats(); }); }

buildTweaks();
$('desk').classList.toggle('collapsed', S.sidebar==='closed');
chrome(); render('desk',false); render('mob',false); stats(); sync();
// keep the newest messages in view once images settle
addEventListener('load', ()=>{ for (const dev of ['desk','mob']) restore(dev, null); });   // images settled: open where you left off
(function(){
  const fit=$('deskFit'), desk=$('desk');
  const run=()=>{ const w=Math.min(1440, fit.parentElement.clientWidth); const s=w/1440; desk.style.transform=`scale(${s})`; fit.style.width=w+'px'; fit.style.height=(1024*s)+'px'; };
  addEventListener('resize',run); run();
})();
(function(){
  const fits=[...document.querySelectorAll('.phone-fit')];
  const run=()=>{ const avail=fits[0].closest('.phones').clientWidth; const s=Math.min(1,(avail-22)/402);
    fits.forEach(f=>{ f.style.width=(402*s+22)+'px'; f.style.height=(874*s+22)+'px'; f.firstElementChild.style.transform=`scale(${s})`; }); };
  addEventListener('resize',run); run();
})();
})();
