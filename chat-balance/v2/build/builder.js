// Builds one Release train frame (DEV = desk|mob, MODE = today|proposed) from room.json.
const page = await figma.getNodeByIdAsync('2463:2'); await figma.setCurrentPageAsync(page);
const src = await figma.getNodeByIdAsync(DEV==='desk'?'2367:9657':'2372:527');
const deskSrc = await figma.getNodeByIdAsync('2367:9657');
const K = {show:'2463:7', ex:'2463:13', asks:'2463:53', evg:'2463:60', intro:'2463:94', catchup:'2463:118', jump:'2463:126', newl:'2463:132'};
const comp = {}; for (const [k,id] of Object.entries(K)) comp[k]=await figma.getNodeByIdAsync(id);
const evC = await figma.importComponentByKeyAsync('ca581fd0d315e5b195d570a4e10048fe7fe924b3');
const userPlusC = await figma.importComponentByKeyAsync('c2326f24f1c945664b228b9ed5cadcd7d57a3915');
const V={}; for (const [k,key] of Object.entries({sec:'fe2a81b8d045cdc6568b342fbdca39bba384a40d',nFill:'7febbd9956f832314f0a32847f7d1e1cbbc62b5b',nInd:'b877b4bee0b698e0ee03f5e637ef48fb4ffb2c64',link:'dfa251b971ea4496e4c170cfe16b6b364df569a0'})) V[k]=await figma.variables.importVariableByKeyAsync(key);
const P=(k,op=1)=>figma.variables.setBoundVariableForPaint({type:'SOLID',color:{r:0,g:0,b:0},opacity:op},'color',V[k]);
async function loadAll(root){ const ts = root.type==='TEXT'?[root]:root.findAll(n=>n.type==='TEXT'); for(const t of ts){ if(!t.characters.length){ if(t.fontName!==figma.mixed) await figma.loadFontAsync(t.fontName); continue;} for(const s of t.getStyledTextSegments(['fontName'])) await figma.loadFontAsync(s.fontName);} }
for (const s of ['Regular','Medium','Semi Bold']) await figma.loadFontAsync({family:'Inter',style:s});

// photos
const photo={};
const grab=(root,re,name)=>{ const g=root.findAll(n=>n.type==='FRAME'&&re.test(n.name))[0]; if(!g) return; const a=g.findOne(n=>n.type==='INSTANCE'&&n.name==='Avatar'); const s=a&&a.findOne(n=>n.name==='Shape'); if(s&&s.fills.length&&s.fills[0].type==='IMAGE') photo[name]=s.fills; };
grab(deskSrc,/^Message group · Igor Komolov · 9:20/,'Igor Komolov'); grab(deskSrc,/^Message group · Yixuan Zhai · 9:12/,'Yixuan Zhai'); grab(deskSrc,/^Message group · Matt Morgan/,'Matt Morgan'); grab(deskSrc,/^Message group · qingyun/,'qingyun');
{ const nav=deskSrc.findOne(n=>n.name==='Navigation'); const t=nav&&nav.findOne(n=>n.type==='TEXT'&&n.characters==='Vidhu Tanwar'); if(t){ let p=t.parent; for(let i=0;i<4&&p;i++){ const s=p.findOne&&p.findOne(n=>n.name==='Shape'&&n.fills&&n.fills.length&&n.fills[0].type==='IMAGE'); if(s){photo['Vidhu Tanwar']=s.fills;break;} p=p.parent; } } }

const f = src.clone(); page.appendChild(f);
const X = {desk:{today:0,proposed:1560,bubbles:3120},mob:{today:4700,proposed:5200,bubbles:5700}};
f.x = X[DEV][MODE]; f.y = 0;
f.name = (DEV==='desk'?'Desktop':'Phone')+' · Release train · '+(MODE==='today'?'as today':MODE==='bubbles'?'proposed + bubbles':'proposed');
f.findAll(n=>n.name.startsWith('Tooltip · who reacted')).forEach(n=>n.remove());
const msgs = f.findOne(n=>n.type==='FRAME'&&(n.name==='Messages'||n.name==='Timeline')&&n.children.some(c=>c.name.startsWith('Message group')));
// templates
const groups = msgs.children.filter(c=>c.name.startsWith('Message group ·'));
const G = re=>groups.find(g=>re.test(g.name));
const park = figma.createFrame(); park.name='park'; page.appendChild(park); park.x=-5000;
const keep = n=>{ const c=n.clone(); park.appendChild(c); return c; };
const tAgent = keep(G(/Susan’s QA · 9:14/).children[0]);
const tHuman = keep(G(/Igor Komolov · 9:20/).children[0]);
const tReply = keep(G(/Susan’s Dev3 · 9:41/).children[0]);
const tAtt = keep(G(/Igor Komolov · 9:20/).children.find(c=>c.name==='Attachments'));
const tGroup = keep(G(/Igor Komolov · 9:20/)); for (const k of [...tGroup.children]) k.remove();
const day = msgs.children.find(c=>c.name==='Day divider'); const tDay = day? keep(day):null;
await loadAll(park);
for (const c of [...msgs.children]) c.remove();
const indentL = tAtt.paddingLeft;
// header and placeholders
for (const t of f.findAll(n=>n.type==='TEXT')) { const nav=f.findOne(n=>n.name==='Navigation'); if(nav && (nav===t||nav.findOne(x=>x===t))) continue;
  if (t.characters.includes('UI bugs')) { await loadAll(t); t.characters=t.characters.replace('UI bugs','Release train'); }
  else if (/Susan, Yixuan, Igor/.test(t.characters)) { await loadAll(t); t.characters='Vidhu Tanwar, Mark, Matt Morgan and 13 others · 14 agents'; }
  else if (t.characters==='8 members') { await loadAll(t); t.characters='17 members'; } }

const byId = Object.fromEntries(R.messages.map(m=>[m.id,m]));
const plain = m=>m.body.map(l=>l.replace(/^# |^- /,'')).join(' ');
function setAvatar(av, who, art){
  const human = !art;
  av.setProperties({Kind: human?'Human':'Agent'});
  if(!human){ const a=av.findOne(n=>n.type==='INSTANCE'&&n.name==='Artwork'); if(a) a.setProperties({Variant:art}); }
  else { const s=av.findOne(n=>n.name==='Shape'); const ph=photo[who]; if(s&&ph) s.fills=ph; const ik=Object.keys(av.componentProperties).find(k=>k.startsWith('Initial#')); if(ik) av.setProperties({[ik]:who[0].toUpperCase()}); const it=av.findOne(n=>n.type==='TEXT'); if(it&&ph) it.visible=false; }
}
const ART = {}; R.messages.forEach(m=>{ if(m.art) ART[m.who]=m.art; });
async function bold(t){ const base=t.getRangeFontName(0,1); for(const st of ['Semi Bold','Semibold']){ try{ await figma.loadFontAsync({family:base.family,style:st}); return {family:base.family,style:st}; }catch(e){} } return {family:base.family,style:'Bold'}; }
async function styleBody(t, lines, lead){
  const all = (lead?[lead]:[]).concat(lines);
  const txt = all.map(l=>l.replace(/^# |^- /,'')).join('\n');
  await loadAll(t); const b0=t.getRangeFontName(0,1); const base={family:b0.family,style:b0.style}; await figma.loadFontAsync(base);
  t.characters = txt; t.setRangeFontName(0,txt.length,base); try{ t.setRangeListOptions(0,txt.length,{type:'NONE'}); }catch(e){}
  const B = await bold(t); let pos=0;
  for (const l of all){ const s=l.replace(/^# |^- /,''); const end=pos+s.length;
    if (l.startsWith('# ') && s.length) t.setRangeFontName(pos,end,B);
    if (l.startsWith('- ') && s.length) t.setRangeListOptions(pos,end,{type:'UNORDERED'});
    pos=end+1; }
  const re=/@(Igor Komolov|Yixuan Zhai|Susan’s Dev3|Matt Morgan|Susan’s QA)/g; let mm; while((mm=re.exec(txt))) t.setRangeFontName(mm.index, mm.index+mm[0].length, B);
}
function setRow(node, props){ const p=node.componentProperties, set={}; for(const k of Object.keys(p)){ for(const [name,val] of Object.entries(props)) if(k.startsWith(name+'#')) set[k]=val; } node.setProperties(set); }
function newGroup(name){ const g=tGroup.clone(); msgs.appendChild(g); g.name=name; g.layoutSizingHorizontal='FILL'; return g; }
function indentFrame(name){ const a=tAtt.clone(); for(const k of [...a.children]) k.remove(); a.name=name; return a; }
async function attachments(g, m){
  const a = tAtt.clone(); g.appendChild(a); a.layoutSizingHorizontal='FILL';
  const rx=a.children.find(k=>k.name==='Reactions'); const th=a.children.find(k=>k.type==='INSTANCE'&&k.name.includes('Thread'));
  if (m.reactions && m.reactions.length){ await loadAll(rx); const c0=rx.children[0]; for(const k of rx.children.slice(1)) k.remove();
    m.reactions.forEach(([e,who],i)=>{ const c=i===0?c0:c0.clone(); if(i>0) rx.appendChild(c); setRow(c,{Emoji:e,Count:String(who.length)}); c.setProperties({Mine: who.includes('You')?'true':'false'}); c.name=`Reaction · ${e} · ${who.join('|')}`; }); }
  else rx.remove();
  if (m.thread){ const lt=th.findOne(n=>n.type==='TEXT'); await loadAll(lt); lt.characters=m.thread; } else th.remove();
  return a;
}
const CLAMP = MODE==='today' ? (DEV==='desk'? null : 5) : (DEV==='desk'? 12 : 8);
const foldOf = {}; if (MODE!=='today') (R.folds||[]).forEach((fd,i)=>fd.ids.forEach((id,j)=>{ if(fd.keepFirst && j===0) return; foldOf[id]={fd,i,first: fd.keepFirst? j===1 : j===0}; }));
const LH = DEV==='desk'?22:22;

// --- top of room
{ const g=newGroup('Room intro'); const ind=indentFrame('Intro indent'); g.appendChild(ind); ind.layoutSizingHorizontal='FILL'; ind.paddingTop=24; ind.paddingBottom=8; const intro=comp.intro.createInstance(); ind.appendChild(intro); }
if (MODE==='today'){
  const g=newGroup('Joins and invites · as today'); const ind=indentFrame('Events'); g.appendChild(ind); ind.layoutSizingHorizontal='FILL'; ind.itemSpacing=10;
  for (const [who,what,time] of R.events){ const e=evC.createInstance(); ind.appendChild(e); const p=e.componentProperties; const tk=Object.keys(p).find(k=>k.startsWith('Text#')); const ik=Object.keys(p).find(k=>k.startsWith('Icon#')); e.setProperties({[tk]:`${who} ${what} · 16 Oct, ${time}`,[ik]:userPlusC.id}); }
} else {
  const g=newGroup('Joins and invites · grouped'); const ind=indentFrame('Events'); g.appendChild(ind); ind.layoutSizingHorizontal='FILL'; const e=comp.evg.createInstance(); ind.appendChild(e);
  setRow(e,{Text:R.eventsSummary, Time:'16 Oct, 05:34–06:02'});
  const faces=e.findAll(n=>n.type==='INSTANCE'&&n.name.startsWith('Face ')); const fw=['qingyun','Vidhu Tanwar','Mark',null];
  faces.forEach((fc,i)=>{ if(fw[i]) setAvatar(fc, fw[i], null); else setAvatar(fc,'Vidhu’s release manager','05'); });
  if (DEV==='mob'){ const t=e.findOne(n=>n.name==='Text'); t.textAutoResize='HEIGHT'; e.layoutSizingHorizontal='FILL'; t.layoutSizingHorizontal='FILL'; const tm=e.findOne(n=>n.name==='Time'); tm.visible=false; }
}
if (tDay){ const d=tDay.clone(); msgs.appendChild(d); d.layoutSizingHorizontal='FILL'; }
{ const g=newGroup('New line'); const ind=indentFrame('New'); g.appendChild(ind); ind.layoutSizingHorizontal='FILL'; const n=comp.newl.createInstance(); ind.appendChild(n); n.layoutSizingHorizontal='FILL';
  if (MODE!=='today'){ const c=comp.catchup.createInstance(); ind.appendChild(c); c.layoutSizingHorizontal='FILL'; ind.itemSpacing=12; } }

// --- messages
const exDone = {};
for (const m of R.messages){
  const fo = foldOf[m.id];
  if (fo){ if (!fo.first) continue;
    const fd=fo.fd; let host;
    if (fd.keepFirst){ host = msgs.children.filter(c=>c.name.startsWith('Message group · '+byId[fd.ids[0]].who)).slice(-1)[0].children.find(c=>c.name==='Attachments'); }
    else { const g=newGroup('Agent exchange · '+fd.meta); host=indentFrame('Exchange'); g.appendChild(host); host.layoutSizingHorizontal='FILL'; }
    const ex=comp.ex.createInstance(); host.appendChild(ex); ex.layoutSizingHorizontal = DEV==='mob'?'FILL':'HUG';
    const n = fd.keepFirst? fd.ids.length-1 : fd.ids.length;
    setRow(ex,{Who:fd.who, Meta:fd.meta, Ended:fd.ended, Show:`Show ${n} ${fd.keepFirst?'replies':'messages'}`});
    const parts=[...new Set(fd.ids.slice(fd.keepFirst?1:0).map(id=>byId[id].who))]; const faces=ex.findAll(k=>k.type==='INSTANCE'&&k.name.startsWith('Face '));
    faces.forEach((fc,i)=>{ if(parts[i]) setAvatar(fc,parts[i],ART[parts[i]]); else fc.visible=false; });
    if (DEV==='mob'){ for(const tn of ex.findAll(k=>k.type==='TEXT')){ tn.textAutoResize='HEIGHT'; } const who=ex.findOne(k=>k.name==='Who'); who.layoutWrap='WRAP'; who.counterAxisSpacing=2; who.layoutSizingHorizontal='FILL'; const et=ex.findOne(k=>k.name==='Ended'); et.layoutSizingHorizontal='FILL'; const ett=ex.findOne(k=>k.name==='Ended text'); ett.layoutSizingHorizontal='FILL'; }
    else { const ett=ex.findOne(k=>k.name==='Ended text'); }
    continue;
  }
  const isReply = !!m.replyTo && !(MODE!=='today' && false);
  let node;
  if (m.replyTo){ node=tReply.clone(); } else if (m.kind==='human'){ node=tHuman.clone(); } else { node=tAgent.clone(); }
  const g=newGroup(`Message group · ${m.who} · ${m.time}`); g.appendChild(node); node.layoutSizingHorizontal='FILL'; node.name=`Message · ${m.who} · ${m.time}`;
  const av=node.findOne(n=>n.type==='INSTANCE'&&n.name==='Avatar'); setAvatar(av, m.who, m.art);
  // header + body
  let bodyText;
  if (node.type==='INSTANCE'){ node.setProperties({Kind: m.kind==='human'?'Human':'Agent'}); const av2=node.findOne(n=>n.type==='INSTANCE'&&n.name==='Avatar'); setAvatar(av2,m.who,m.art); setRow(node,{Name:m.who, Time:m.time}); bodyText=node.findOne(n=>n.type==='TEXT'&&n.name==='Message'); }
  else { const h=node.findOne(n=>n.name==='Header'); await loadAll(h); h.findOne(n=>n.name==='Name').characters=m.who; h.findOne(n=>n.name==='Time').characters=m.time; const tag=h.findOne(n=>n.name==='Agent tag'); if(tag) tag.visible = m.kind!=='human';
    const q=node.findOne(n=>n.name==='Message/Quote card'); const qm=byId[m.replyTo]; await loadAll(q); q.setProperties({Context:'Reply'}); await loadAll(q); setRow(q,{Name:qm.who, Time:qm.time, Snippet: (MODE==='today'&&qm.today_lead? qm.today_lead+' ':'')+plain(qm)});
    const qa=q.findOne(n=>n.type==='INSTANCE'&&n.name==='Avatar'); if(qa) setAvatar(qa, qm.who, qm.art);
    bodyText=node.findOne(n=>n.type==='TEXT'&&n.name==='Message'); }
  await styleBody(bodyText, m.body, MODE==='today'? m.today_lead : null);
  // proposed: quieter agent names, asks
  const nameT = node.findOne(n=>n.type==='TEXT'&&n.name==='Name');
  if (MODE!=='today' && m.kind!=='human' && nameT){ await loadAll(nameT); nameT.fills=[P('sec')]; }
  let work=node;
  if (MODE!=='today' && m.asks){ if(node.type==='INSTANCE') work=node.detachInstance(); const content=work.findOne(n=>n.name==='Content'); const hdr=content.findOne(n=>n.name==='Header'); const ak=comp.asks.createInstance(); content.insertChild(content.children.indexOf(hdr)+1, ak); ak.layoutSizingHorizontal = DEV==='mob'?'FILL':'HUG';
    const pk=ak.componentProperties; const fy=Object.keys(pk).find(k=>k.startsWith('For you#')); ak.setProperties({[fy]: m.asks.who.includes('You')}); setRow(ak,{Names: m.asks.who.filter(w=>w!=='You').join(', '), Request: m.asks.what});
    if (DEV==='mob'){ for(const tn of ak.findAll(k=>k.type==='TEXT')) { tn.textAutoResize='HEIGHT'; } const nm=ak.findOne(k=>k.name==='Names'); const r=ak.findOne(k=>k.name==='For'); r.layoutSizingHorizontal='FILL'; nm.layoutSizingHorizontal='FILL'; ak.findOne(k=>k.name==='Request').layoutSizingHorizontal='FILL'; }
    bodyText = work.findOne(n=>n.type==='TEXT'&&n.name==='Message');
    content.itemSpacing = Math.max(content.itemSpacing, 8); }
  // clamp
  let more=null;
  if (CLAMP && m.kind!=='human'){ const lines=Math.round(bodyText.height/ (bodyText.lineHeight.value||LH)); if (lines > CLAMP + 2){ bodyText.maxLines=CLAMP; bodyText.textTruncation='ENDING';
      if (MODE==='today'){ more=figma.createText(); more.fontName={family:'Inter',style:'Medium'}; more.fontSize= DEV==='mob'?15:14; more.lineHeight={unit:'PIXELS',value:22}; more.characters='Show more'; more.fills=[P('link')]; more.name='Show more · as today'; }
      else { const heads=m.body.filter((l,i)=>l.startsWith('# ')&&i>0).map(l=>l.slice(2)); more=comp.show.createInstance(); const hidden=lines-CLAMP; setRow(more,{Label:`Show ${hidden} more lines`, Inside: heads.slice(1,5).join(', ') || `${m.body.filter(l=>l.startsWith('- ')).length} items`}); } } }
  // mention highlight
  if (MODE!=='today' && m.mentionsMe){ g.fills=[P('nFill',0.07)]; g.strokes=[P('nInd')]; g.strokeWeight=0; g.strokeLeftWeight=2; g.strokeAlign='INSIDE'; g.paddingTop=g.paddingTop+8; g.paddingBottom=g.paddingBottom+8; }
  // attachments
  const needAtt = more || (m.reactions&&m.reactions.length) || m.thread;
  if (needAtt){ const a=await attachments(g,m); if(more){ a.insertChild(0,more); if(more.type==='INSTANCE' && DEV==='mob'){ more.layoutSizingHorizontal='FILL'; const ins=more.findOne(k=>k.name==='Inside'); ins.textTruncation='ENDING'; ins.layoutSizingHorizontal='FILL'; ins.maxLines=1; } } }
}
// jump pill / activity bar
{ const j=comp.jump.createInstance(); f.appendChild(j); if(f.layoutMode && f.layoutMode!=='NONE') j.layoutPositioning='ABSOLUTE';
  const pk=j.componentProperties; const dk=Object.keys(pk).find(k=>k.startsWith('Show dot#'));
  if (MODE==='today'){ setRow(j,{Reason:'26 new messages', Rest:'Jump'}); j.setProperties({[dk]:false}); }
  else { setRow(j,{Reason:'Igor mentioned you', Rest:'2 asks for you · 26 new'}); }
  j.name = DEV==='desk'?'Jump to unread':'Activity bar';
  if (DEV==='desk'){ j.x = Math.round(343 + 1089/2 - j.width/2); j.y = 8+64+12; }
  else { j.x = Math.round(402/2 - j.width/2); j.y = 723 - j.height - 10; }
}
park.remove();
return {frame:f.id, name:f.name, msgs:msgs.id, count:msgs.children.length};
