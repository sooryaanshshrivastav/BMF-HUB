import React,{useState,useEffect,useLayoutEffect,useRef,useMemo} from 'react';
import {I} from './Icon.jsx';
import {api,furl,URL_RE,colorOf,hm,dt,dayLabel,sz,fmtDur,seenText,QUICK,preview} from './lib.js';
import {Avatar,ChatAvatar,Ticks,Modal,Dropdown,DItem,Linkified,LinkCard,EmojiPicker,ibtn,inp,btn} from './ui.jsx';

/* ---------- message pieces ---------- */
function Poll({m}){const o=m.meta.options,tot=m.voters||0;
  return <div className="min-w-[240px] py-1 px-1">
    <div className="font-medium text-[15px] mb-0.5">{m.body}</div><div className="text-xs opacity-60 mb-2">{m.meta.multi?'Select one or more':'Select one'}</div>
    {o.map((x,i)=>{const sel=m.myVotes.includes(i),n=m.votes[i],pct=tot?Math.round(n/tot*100):0;
      return <button key={i} onClick={()=>api(`/messages/${m.id}/vote`,'POST',{opt:i})} className="w-full text-left flex items-start gap-2.5 mb-2.5">
        <span className={`mt-0.5 h-[18px] w-[18px] shrink-0 rounded-full border-2 flex items-center justify-center ${sel?'bg-wa border-wa text-white':'border-[#8696a0]'}`}>{sel&&<I n="check" className="h-3 w-3"/>}</span>
        <span className="flex-1 min-w-0"><span className="flex justify-between gap-3 text-[14.5px]"><span className="break-words">{x}</span><span className="opacity-70">{n}</span></span>
          <span className="block h-1 rounded bg-black/10 dark:bg-white/15 mt-1"><span className="block h-full rounded bg-wa transition-all" style={{width:pct+'%'}}/></span></span></button>})}
    <div className="text-xs opacity-60 border-t border-black/10 dark:border-white/10 pt-1.5">{tot} vote{tot===1?'':'s'}</div></div>}

function Voice({m}){const a=useRef(),[on,setOn]=useState(false),[cur,setCur]=useState(0),dur=(m.meta&&m.meta.dur)||0;
  const toggle=()=>{if(on)a.current.pause();else a.current.play()};
  return <div className="flex items-center gap-2 min-w-[240px] py-1.5 pr-1">
    <audio ref={a} src={furl(m)} preload="metadata" onPlay={()=>setOn(true)} onPause={()=>setOn(false)} onEnded={()=>{setOn(false);setCur(0)}} onTimeUpdate={e=>setCur(e.target.currentTime)}/>
    <button onClick={toggle} className="h-9 w-9 rounded-full text-[#54656f] dark:text-wa-d-sub flex items-center justify-center shrink-0"><I n={on?'pause':'play'} className="h-8 w-8"/></button>
    <div className="flex-1 flex flex-col gap-0.5"><input type="range" className="vn" min="0" max={dur||1} step="0.1" value={Math.min(cur,dur||1)} onChange={e=>{a.current.currentTime=+e.target.value;setCur(+e.target.value)}}/>
      <span className="text-[11px] opacity-60">{fmtDur(on||cur?cur:dur)}</span></div>
    <Avatar name={m.author} size={34}/></div>}

function Bubble({m,prev,mine,group,status,names,ctx}){
  const first=!prev||prev.user_id!==m.user_id||dayLabel(prev.created)!==dayLabel(m.created)||prev.deleted&&false;
  const urls=(m.body.match(URL_RE)||[]).slice(0,1),media=m.file_kind==='image'||m.file_kind==='video',overlay=media&&!m.body;
  const ref=useRef(),t=useRef({});
  const ts=e=>{const p=e.touches[0];t.current={x:p.clientX,y:p.clientY,dx:0,lp:setTimeout(()=>{t.current.lp=null;navigator.vibrate&&navigator.vibrate(12);ctx.openMenu(m)},480)}};
  const tm=e=>{const p=e.touches[0],c=t.current,dx=p.clientX-c.x,dy=Math.abs(p.clientY-c.y);if(dy>10||Math.abs(dx)>10){clearTimeout(c.lp);c.lp=null}
    if(dy<10&&dx>0&&!m.deleted){c.dx=Math.min(dx,64);ref.current.style.transform=`translateX(${c.dx}px)`}};
  const te=()=>{const c=t.current;clearTimeout(c.lp);if(ref.current)ref.current.style.transform='';if(c.dx>=52&&!m.deleted)ctx.reply(m);t.current={}};
  const meta=<span className={`inline-flex items-center gap-1 text-[11px] leading-none ${overlay?'text-white drop-shadow':'text-[#667781] dark:text-wa-d-sub'}`}>
    {m.starred&&<I n="star" className="h-3 w-3"/>}{m.pinned&&<I n="pin" className="h-3 w-3"/>}{m.edited?<span>Edited</span>:null}<span>{hm(m.created)}</span>{mine&&!m.deleted&&<Ticks s={status}/>}</span>;
  return <div id={'m-'+m.id} className={`flex ${mine?'justify-end':'justify-start'} ${first?'mt-2':'mt-[2px]'}`}>
    <div ref={ref} onTouchStart={ts} onTouchMove={tm} onTouchEnd={te} onTouchCancel={te} onContextMenu={e=>{e.preventDefault();ctx.openMenu(m)}} style={{WebkitTouchCallout:'none'}}
      className={`bubble group ${mine?'out bg-wa-bubble dark:bg-wa-d-bubble':'in bg-white dark:bg-wa-d-in'} ${first?'tail '+(mine?'rounded-tr-none':'rounded-tl-none'):''} max-w-[86%] md:max-w-[65%] rounded-lg px-[7px] pt-[3px] pb-[3px] text-[#111b21] dark:text-wa-d-text ${m.reactions.length?'mb-3.5':''}`}>
      {m.deleted?<div className="flex items-center gap-2 italic opacity-70 text-[14px] py-1 pr-16"><I n="lock" className="h-4 w-4 opacity-60"/>{mine?'You deleted this message':'This message was deleted'}<span className="absolute bottom-1 right-2">{meta}</span></div>:<>
      {!mine&&group&&first&&<div className="text-[13px] font-medium px-1 pt-0.5" style={{color:colorOf(m.author)}}>{m.author}</div>}
      {m.forwarded?<div className="flex items-center gap-1 text-[12px] italic opacity-60 px-1 pt-0.5"><I n="forward" className="h-3.5 w-3.5"/>Forwarded</div>:null}
      {m.reply_to&&<button onClick={()=>ctx.scrollTo(m.reply_to)} className={`block w-full text-left rounded-md ${mine?'bg-[#cfe9ba] dark:bg-[#025144]':'bg-[#f5f6f6] dark:bg-[#1d282f]'} border-l-4 px-2 py-1 mb-1 mt-0.5 text-xs`} style={{borderColor:colorOf(m.rauthor)}}>
        <div className="font-medium" style={{color:colorOf(m.rauthor)}}>{m.rauthor}</div><div className="truncate opacity-75">{m.rbody||(m.rfile?'📄 '+m.rfile:'Attachment')}</div></button>}
      {m.kind==='poll'&&m.meta&&<Poll m={m}/>}
      {m.file_kind==='image'&&<div className="relative"><img src={furl(m)} loading="lazy" onClick={()=>ctx.setLightbox(m)} className="rounded-md max-h-80 min-w-[200px] w-full object-cover cursor-zoom-in mt-0.5"/>{overlay&&<span className="absolute bottom-1 right-2 bg-gradient-to-t from-black/40 rounded px-1">{meta}</span>}</div>}
      {m.file_kind==='video'&&<div className="relative"><video src={furl(m)} controls preload="metadata" className="rounded-md max-h-80 w-full mt-0.5 bg-black"/>{overlay&&<span className="absolute bottom-8 right-2 bg-black/30 rounded px-1">{meta}</span>}</div>}
      {m.file_kind==='audio'&&<Voice m={m}/>}
      {m.file_kind&&!['image','video','audio'].includes(m.file_kind)&&<div className="flex items-center gap-3 rounded-md bg-black/5 dark:bg-black/20 p-2 mb-1 mt-0.5 min-w-[240px]">
        <div className="h-10 w-9 rounded bg-[#e9edef] dark:bg-[#2a3942] flex items-center justify-center text-[10px] font-bold uppercase text-[#54656f] dark:text-wa-d-sub">{(m.file_name.split('.').pop()||'file').slice(0,4)}</div>
        <div className="flex-1 min-w-0"><div className="text-sm font-medium truncate">{m.file_name}</div><div className="text-xs opacity-60">{sz(m.file_size)}</div></div>
        {m.file_kind==='pdf'&&<button className="text-xs px-2 py-1 rounded bg-wa/15 text-wa-dark dark:text-wa font-medium" onClick={()=>ctx.setPdf(m)}>View</button>}
        <a className="opacity-70 hover:opacity-100" href={furl(m)} download={m.file_name}><I n="down" className="h-6 w-6"/></a></div>}
      {m.body&&m.kind!=='poll'&&<div className="text-[14.2px] leading-[19px] whitespace-pre-wrap break-words px-1 pt-0.5"><Linkified text={m.body} names={names}/>
        <span className="float-right ml-2 mt-[5px] -mb-0.5">{meta}</span></div>}
      {m.kind==='poll'?<div className="flex justify-end px-1">{meta}</div>:!m.body&&!overlay?<div className="flex justify-end px-1 pb-0.5">{meta}</div>:null}
      {urls.map(u=><LinkCard key={u} url={u}/>)}
      <button onClick={()=>ctx.openMenu(m)} className="absolute top-0.5 right-0.5 h-6 w-6 rounded-full hidden md:flex items-center justify-center opacity-0 group-hover:opacity-100 bg-inherit text-[#667781] dark:text-wa-d-sub"><I n="chev" className="h-5 w-5"/></button></>}
      {m.reactions.length>0&&<div className={`absolute -bottom-3.5 ${mine?'right-2':'left-2'} flex gap-0.5 z-10`}>{m.reactions.map(r=><button key={r.emoji} onClick={()=>ctx.react(m,r.emoji)} className={`flex items-center gap-0.5 rounded-full bg-white dark:bg-[#233138] shadow border text-[13px] px-1.5 py-px ${r.mine?'border-wa':'border-black/5 dark:border-white/10'}`}>{r.emoji}{r.n>1&&<span className="text-[11px] opacity-70">{r.n}</span>}</button>)}</div>}
    </div></div>}

function MsgMenu({m,mine,user,ctx,onClose}){const [more,setMore]=useState(false),age=Date.now()-dt(m.created);
  const canEdit=mine&&m.kind==='text'&&!m.file_path&&!m.forwarded&&!m.deleted&&age<15*60e3,canAll=m.deleted?false:(mine&&age<48*36e5)||user.role==='admin';
  const go=f=>()=>{onClose();f()};
  return <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onClose}><div onClick={e=>e.stopPropagation()} className="pop w-full max-w-xs">
    {!m.deleted&&<div className="bg-white dark:bg-wa-d-head rounded-full shadow-xl px-2 py-1.5 flex items-center justify-between mb-2 relative">
      {QUICK.map(e=><button key={e} onClick={go(()=>ctx.react(m,e))} className="h-10 w-10 text-2xl rounded-full hover:bg-black/5 dark:hover:bg-white/10 hover:scale-110 transition">{e}</button>)}
      <button onClick={()=>setMore(!more)} className="h-9 w-9 rounded-full bg-black/5 dark:bg-white/10 flex items-center justify-center"><I n="add" className="h-5 w-5"/></button></div>}
    {more&&<EmojiPicker className="mb-2 mx-auto" onPick={e=>{onClose();ctx.react(m,e)}}/>}
    <div className="bg-white dark:bg-wa-d-head text-gray-900 dark:text-wa-d-text rounded-xl shadow-xl py-1.5 text-[15px]">
      {!m.deleted&&<DItem icon="reply" onClick={go(()=>ctx.reply(m))}>Reply</DItem>}
      {!m.deleted&&m.body&&<DItem icon="copy" onClick={go(()=>ctx.copy(m))}>Copy</DItem>}
      {!m.deleted&&m.kind!=='poll'&&<DItem icon="forward" onClick={go(()=>ctx.forward(m))}>Forward</DItem>}
      {!m.deleted&&<DItem icon="star" onClick={go(()=>ctx.star(m))}>{m.starred?'Unstar':'Star'}</DItem>}
      {!m.deleted&&<DItem icon="pin" onClick={go(()=>ctx.pin(m))}>{m.pinned?'Unpin':'Pin'}</DItem>}
      {canEdit&&<DItem icon="edit" onClick={go(()=>ctx.edit(m))}>Edit</DItem>}
      {mine&&!m.deleted&&<DItem icon="info" onClick={go(()=>ctx.info(m))}>Message info</DItem>}
      {!m.deleted&&<DItem icon="task" onClick={go(()=>ctx.task(m))}>Convert to task</DItem>}
      <DItem icon="trash" danger onClick={go(()=>ctx.del(m,canAll))}>Delete</DItem></div></div></div>}

function MsgInfo({m,onClose}){const [d,setD]=useState(null);useEffect(()=>{api(`/messages/${m.id}/info`).then(setD)},[m.id]);
  const grp=(t,f)=>{const l=d?.people.filter(f)||[];return l.length?<div className="mb-3"><div className="text-xs font-medium text-wa uppercase mb-1">{t}</div>{l.map(p=><div key={p.id} className="flex items-center gap-3 py-1.5"><Avatar name={p.name} size={34}/><span>{p.name}</span></div>)}</div>:null};
  return <Modal title="Message info" onClose={onClose}>{!d?<p className="opacity-60 text-sm">Loading…</p>:<>
    <div className="rounded-lg bg-wa-bubble dark:bg-wa-d-bubble p-2.5 text-sm mb-4 break-words">{preview(m)}</div>
    {grp('Read by',p=>p.read)}{grp('Delivered to',p=>p.delivered&&!p.read)}{grp('Not delivered yet',p=>!p.delivered)}{!d.people.length&&<p className="text-sm opacity-60">No one else is in this chat.</p>}</>}</Modal>}

function PollModal({chat,onClose,toast}){const [q,setQ]=useState(''),[o,setO]=useState(['','']),[multi,setMulti]=useState(false);
  const go=async()=>{try{await api(`/sections/${chat.id}/polls`,'POST',{question:q,options:o,multi});onClose()}catch(e){toast(e.message)}};
  return <Modal title="Create poll" onClose={onClose}><div className="space-y-3">
    <input className={inp} placeholder="Question" value={q} onChange={e=>setQ(e.target.value)} autoFocus/>
    {o.map((x,i)=><input key={i} className={inp} placeholder={`Option ${i+1}`} value={x} onChange={e=>setO(o.map((y,j)=>j===i?e.target.value:y))}/>)}
    {o.length<10&&<button className="text-sm text-wa font-medium" onClick={()=>setO([...o,''])}>+ Add option</button>}
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={multi} onChange={e=>setMulti(e.target.checked)}/> Allow multiple answers</label>
    <button className={btn+' w-full'} onClick={go}>Send poll</button></div></Modal>}

function TaskBar({chat,members,tick,toast,openTasks,openFinanceTool,openEmailer}){
  const [open,setOpen]=useState(false),[n,setN]=useState(0),[f,setF]=useState({title:'',assignee_id:'',due:''}),[busy,setBusy]=useState(false);
  useEffect(()=>{api(`/sections/${chat.id}/tasks`).then(t=>setN(t.filter(x=>x.status!=='done').length)).catch(()=>{})},[chat.id,tick]);
  const go=async e=>{e.preventDefault();if(!f.title.trim()||busy)return;setBusy(true);
    try{await api(`/sections/${chat.id}/tasks`,'POST',f);const who=members.find(m=>String(m.id)===String(f.assignee_id));
      const fd=new FormData();fd.append('body',`📋 Task${who?' for '+who.name:''}: ${f.title.trim()}${f.due?'\nDue: '+f.due:''}`);await api(`/sections/${chat.id}/messages`,'POST',fd).catch(()=>{});
      setF({title:'',assignee_id:'',due:''});setOpen(false);toast('Task assigned')}catch(x){toast(x.message)}setBusy(false)};
  return <div className="bg-[#f7f8fa] dark:bg-wa-d-panel border-b border-black/5 dark:border-wa-d-line z-10 relative">
    <div className="flex items-center gap-2 px-3 py-1.5 text-sm flex-wrap"><button onClick={()=>setOpen(!open)} className="flex items-center gap-2 text-wa-dark dark:text-wa font-medium"><I n="task" className="h-5 w-5"/>Assign task</button>
      {openFinanceTool&&<><button type="button" onClick={()=>openFinanceTool('invoice')} className="ml-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300 text-xs font-medium hover:bg-amber-500/25 flex items-center gap-1">🧾 Invoice Generator</button>
        <button type="button" onClick={()=>openFinanceTool('expense')} className="px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300 text-xs font-medium hover:bg-amber-500/25 flex items-center gap-1">📊 Expense Tracker</button></>}
      {openEmailer&&<button type="button" onClick={openEmailer} className="ml-1 px-2.5 py-0.5 rounded-full bg-orange-500/15 text-orange-800 dark:text-orange-300 text-xs font-medium hover:bg-orange-500/25 flex items-center gap-1">✉️ Template Emailer</button>}
      <span className="flex-1"/><button onClick={openTasks} className="text-xs opacity-70 hover:opacity-100 underline-offset-2 hover:underline">{n} open task{n===1?'':'s'} · View</button></div>
    {open&&<form onSubmit={go} className="px-3 pb-3 grid grid-cols-2 gap-2 pop"><input className={inp+' col-span-2'} placeholder="What needs to be done?" value={f.title} onChange={e=>setF({...f,title:e.target.value})} autoFocus/>
      <select className={inp} value={f.assignee_id} onChange={e=>setF({...f,assignee_id:e.target.value})}><option value="">Assign to…</option>{members.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select>
      <input className={inp} type="date" value={f.due} onChange={e=>setF({...f,due:e.target.value})}/><button className={btn+' col-span-2'} disabled={busy}>Assign task</button></form>}</div>}

/* ---------- main chat pane ---------- */
export default function ChatView({chat,chats,user,users,members,msgs,th,hasMore,loadOlder,divider,typing,jump,toast,onInfo,onBack,setLightbox,setPdf,onForward,sock,goto,setPref,clearChat,openTasks,openFinanceTool,openEmailer,removeLocal,tick}){
  const mgr=user.role==='admin'||user.role==='manager',group=chat.kind!=='dm',locked=chat.announce&&!mgr;
  const [text,setText]=useState(''),[files,setFiles]=useState([]),[reply,setReply]=useState(null),[edit,setEdit]=useState(null),[menu,setMenu]=useState(null),[infoMsg,setInfoMsg]=useState(null),[del,setDel]=useState(null);
  const [emoji,setEmoji]=useState(false),[attach,setAttach]=useState(false),[poll,setPoll]=useState(false),[hmenu,setHmenu]=useState(false),[drag,setDrag]=useState(false),[busy,setBusy]=useState(false);
  const [rec,setRec]=useState(null),[sOpen,setSOpen]=useState(false),[sq,setSq]=useState(''),[sr,setSr]=useState([]),[fi,setFi]=useState(0),[mention,setMention]=useState(null);
  const box=useRef(),ta=useRef(),docI=useRef(),medI=useRef(),camI=useRef(),snap=useRef({}),lastT=useRef(0),recR=useRef(null);
  const [atBottom,setAtBottom]=useState(true),[newCount,setNewCount]=useState(0);
  const names=useMemo(()=>members.map(x=>x.name),[members]);
  const peer=chat.kind==='dm'?users.find(u=>u.id===chat.peer?.id):null;
  const pinned=msgs.filter(m=>m.pinned&&!m.deleted).slice(-1)[0];
  const scrollTo=id=>{const el=document.getElementById('m-'+id);if(el){el.scrollIntoView({behavior:'smooth',block:'center'});const b=el.firstChild;b.classList.remove('hl');void b.offsetWidth;b.classList.add('hl')}else goto(id)};
  const scrollEnd=(smooth)=>{const b=box.current;b&&b.scrollTo({top:b.scrollHeight,behavior:smooth?'smooth':'auto'})};

  useLayoutEffect(()=>{const b=box.current;if(!b||!msgs.length)return;const s=snap.current,last=msgs[msgs.length-1];
    if(!s.opened){s.opened=true;s.last=last.id;const d=document.getElementById('unread-div');d?d.scrollIntoView({block:'center'}):(b.scrollTop=b.scrollHeight);return}
    if(s.prepend){b.scrollTop=b.scrollHeight-s.h+s.top;s.prepend=false;return}
    if(last.id!==s.last){const nearEnd=b.scrollHeight-b.scrollTop-b.clientHeight<160;s.last=last.id;
      if(last.user_id===user.id||nearEnd)scrollEnd(true);else setNewCount(n=>n+1)}},[msgs]);
  useEffect(()=>{if(!jump)return;const el=document.getElementById('m-'+jump.id);if(el)scrollTo(jump.id)},[jump,msgs.length>0]);
  const onScroll=()=>{const b=box.current,near=b.scrollHeight-b.scrollTop-b.clientHeight<140;setAtBottom(near);if(near)setNewCount(0);
    if(b.scrollTop<80&&hasMore&&!snap.current.loading){snap.current={...snap.current,loading:true,prepend:true,h:b.scrollHeight,top:b.scrollTop};Promise.resolve(loadOlder()).finally(()=>{snap.current.loading=false})}};
  useEffect(()=>{if(!sOpen||sq.trim().length<2){setSr([]);return}const t=setTimeout(()=>api(`/search?q=${encodeURIComponent(sq)}&section=${chat.id}`).then(setSr),250);return()=>clearTimeout(t)},[sq,sOpen]);

  const typingEmit=kind=>{if(Date.now()-lastT.current>1500){lastT.current=Date.now();sock.emit('typing',{id:chat.id,kind})}};
  const sub=typing?(typing.kind==='recording'?(group?`${typing.name} is recording audio…`:'recording audio…'):group?`${typing.name} is typing…`:'typing…'):
    chat.kind==='dm'?seenText(peer):[...members.filter(x=>x.id!==user.id).map(x=>x.name),'You'].join(', ');
  const ctx={openMenu:m=>setMenu(m),setLightbox,setPdf,scrollTo,removeLocal,
    reply:m=>{setReply(m);setEdit(null);ta.current&&ta.current.focus()},
    react:(m,e)=>api(`/messages/${m.id}/react`,'POST',{emoji:e}).catch(x=>toast(x.message)),
    copy:m=>{navigator.clipboard&&navigator.clipboard.writeText(m.body);toast('Copied')},
    forward:m=>onForward(m),star:m=>api(`/messages/${m.id}/star`,'POST'),pin:m=>api(`/messages/${m.id}/pin`,'POST'),
    edit:m=>{setEdit(m);setReply(null);setText(m.body);setTimeout(()=>ta.current&&ta.current.focus(),50)},info:m=>setInfoMsg(m),del:(m,all)=>setDel({m,all}),
    task:async m=>{await api(`/sections/${chat.id}/tasks`,'POST',{title:(m.body||m.file_name||'Task').slice(0,140),message_id:m.id});toast('Task created')}};

  const resetTa=()=>{if(ta.current)ta.current.style.height='auto'};
  const send=async()=>{if(busy)return;const body=text.trim();if(!body&&!files.length)return;setBusy(true);
    try{if(edit){await api('/messages/'+edit.id,'PATCH',{body});setEdit(null)}
      else{const list=files.length?files:[null];for(let i=0;i<list.length;i++){const fd=new FormData();if(i===0){fd.append('body',body);if(reply)fd.append('reply_to',reply.id)}if(list[i])fd.append('file',list[i]);await api(`/sections/${chat.id}/messages`,'POST',fd)}}
      setText('');setFiles([]);setReply(null);setFi(0);resetTa();setEmoji(false)}catch(e){toast(e.message)}setBusy(false)};
  const addFiles=l=>{const a=Array.from(l);if(a.length){setFiles(f=>[...f,...a]);setAttach(false)}};

  /* voice notes */
  const startRec=async()=>{try{const st=await navigator.mediaDevices.getUserMedia({audio:true});const mt=['audio/webm;codecs=opus','audio/webm','audio/mp4','audio/ogg'].find(t=>window.MediaRecorder&&MediaRecorder.isTypeSupported(t))||'';
      const mr=new MediaRecorder(st,mt?{mimeType:mt}:undefined),ch=[];mr.ondataavailable=e=>e.data.size&&ch.push(e.data);
      const r={mr,st,ch,t0:Date.now(),cancel:false,mt:mr.mimeType||mt||'audio/webm'};mr.onstop=async()=>{st.getTracks().forEach(t=>t.stop());clearInterval(r.iv);setRec(null);recR.current=null;if(r.cancel||!ch.length)return;
        const ext=/mp4/.test(r.mt)?'m4a':/ogg/.test(r.mt)?'ogg':'webm',f=new File([new Blob(ch,{type:r.mt})],`voice-${Date.now()}.${ext}`,{type:r.mt.split(';')[0]}),fd=new FormData();
        fd.append('file',f);fd.append('dur',((Date.now()-r.t0)/1000).toFixed(1));if(reply)fd.append('reply_to',reply.id);try{await api(`/sections/${chat.id}/messages`,'POST',fd);setReply(null)}catch(e){toast(e.message)}};
      r.iv=setInterval(()=>{setRec(x=>x&&{...x,s:Math.floor((Date.now()-r.t0)/1000)});typingEmit('recording')},500);mr.start();recR.current=r;setRec({s:0})}catch{toast('Microphone permission needed')}};
  const stopRec=cancel=>{const r=recR.current;if(!r)return;r.cancel=!!cancel;r.mr.state!=='inactive'&&r.mr.stop()};
  useEffect(()=>()=>{const r=recR.current;if(r){r.cancel=true;try{r.mr.stop()}catch{}}},[]);

  const onText=e=>{const v=e.target.value;setText(v);e.target.style.height='auto';e.target.style.height=Math.min(e.target.scrollHeight,130)+'px';typingEmit('typing');
    const m=group&&v.match(/(?:^|\s)@([^\s@]*)$/);setMention(m?m[1].toLowerCase():null)};
  const mentionList=mention!==null?members.filter(x=>x.id!==user.id&&x.name.toLowerCase().includes(mention)).slice(0,6):[];
  const pickMention=n=>{setText(t=>t.replace(/@([^\s@]*)$/,'@'+n+' '));setMention(null);ta.current&&ta.current.focus()};
  const preUrls=useMemo(()=>files.map(f=>f.type.startsWith('image/')?URL.createObjectURL(f):null),[files]);
  let lastDay='';
  const showSend=text.trim()||files.length;
  const myPref=chat;

  return <div className="flex-1 flex flex-col min-h-0 min-w-0 relative bg-[#efeae2] dark:bg-wa-d-bg" onDragOver={e=>{e.preventDefault();setDrag(true)}} onDragLeave={e=>e.currentTarget.contains(e.relatedTarget)||setDrag(false)} onDrop={e=>{e.preventDefault();setDrag(false);addFiles(e.dataTransfer.files)}}>
    {/* header */}
    <header className="safe-t bg-[#f0f2f5] dark:bg-wa-d-head border-b border-black/5 dark:border-wa-d-line z-20 relative"><div className="h-[59px] px-2 md:px-4 flex items-center gap-1">
      <button className={ibtn+' md:hidden -mr-1'} onClick={onBack}><I n="back"/></button>
      <button onClick={onInfo} className="flex items-center gap-3 flex-1 min-w-0 text-left h-full"><ChatAvatar c={chat} size={40}/>
        <div className="min-w-0"><div className="font-medium text-[16px] leading-tight truncate text-[#111b21] dark:text-wa-d-text">{chat.name}{chat.parent_id&&<span className="font-normal opacity-60 text-[13px]"> · {chats.find(c=>c.id===chat.parent_id)?.name}</span>}{chat.dept&&<I n="lock" className="inline h-3.5 w-3.5 ml-1 opacity-50 -mt-0.5"/>}</div>
          <div className={`text-[13px] truncate ${typing||peer?.online?'text-wa':'text-[#667781] dark:text-wa-d-sub'}`}>{sub}</div></div></button>
      <button className={ibtn} title="Search" onClick={()=>{setSOpen(!sOpen);setSq('')}}><I n="search" className="h-[22px] w-[22px]"/></button>
      <div className="relative"><button className={ibtn} onClick={()=>setHmenu(!hmenu)}><I n="more"/></button>
        {hmenu&&<Dropdown onClose={()=>setHmenu(false)} className="right-0 top-11">
          <DItem onClick={()=>{setHmenu(false);onInfo()}}>{chat.kind==='dm'?'Contact info':chat.kind==='community'?'Community info':'Group info'}</DItem>
          <DItem onClick={()=>{setHmenu(false);openTasks()}}>Tasks</DItem>
          {openFinanceTool&&<><DItem onClick={()=>{setHmenu(false);openFinanceTool('invoice')}}>Invoice Generator</DItem><DItem onClick={()=>{setHmenu(false);openFinanceTool('expense')}}>Expense Tracker</DItem></>}
          {openEmailer&&<DItem onClick={()=>{setHmenu(false);openEmailer()}}>Template Emailer</DItem>}
          <DItem onClick={()=>{setHmenu(false);setPref({muted:!chat.muted})}}>{chat.muted?'Unmute notifications':'Mute notifications'}</DItem>
          <DItem onClick={()=>{setHmenu(false);setPref({archived:!chat.archived});onBack()}}>{chat.archived?'Unarchive chat':'Archive chat'}</DItem>
          <DItem onClick={()=>{setHmenu(false);clearChat()}}>Clear chat</DItem>
          <DItem onClick={()=>{setHmenu(false);onBack()}}>Close chat</DItem></Dropdown>}</div></div>
      {sOpen&&<div className="px-3 pb-2 pop"><div className="flex items-center gap-2 bg-white dark:bg-wa-d-in rounded-lg px-3 py-1.5"><I n="search" className="h-5 w-5 opacity-50"/><input autoFocus value={sq} onChange={e=>setSq(e.target.value)} placeholder="Search in this chat" className="flex-1 bg-transparent outline-none text-sm"/><button onClick={()=>setSOpen(false)}><I n="close" className="h-5 w-5 opacity-60"/></button></div>
        {sr.length>0&&<div className="mt-1 max-h-60 overflow-auto bg-white dark:bg-wa-d-in rounded-lg shadow-lg divide-y divide-black/5 dark:divide-white/5">{sr.map(r=><button key={r.id} onClick={()=>{setSOpen(false);goto(r.id)}} className="w-full text-left px-3 py-2 hover:bg-black/5 dark:hover:bg-white/5"><div className="text-xs opacity-60">{r.author} · {dayLabel(r.created)}</div><div className="truncate text-sm">{r.body||r.file_name}</div></button>)}</div>}</div>}
    </header>
    <TaskBar chat={chat} members={members} tick={tick} toast={toast} openTasks={openTasks} openFinanceTool={openFinanceTool} openEmailer={openEmailer}/>
    {pinned&&<button onClick={()=>scrollTo(pinned.id)} className="flex items-center gap-3 px-4 py-2 text-left bg-[#f7f8fa] dark:bg-wa-d-panel border-b border-black/5 dark:border-wa-d-line z-10 shadow-sm"><I n="pin" className="h-5 w-5 text-wa shrink-0"/><div className="min-w-0 flex-1"><div className="text-xs text-wa font-medium">Pinned message</div><div className="truncate text-sm opacity-80">{preview(pinned)}</div></div></button>}

    {/* messages */}
    <div ref={box} onScroll={onScroll} className="flex-1 overflow-y-auto chat-bg px-3 md:px-[7%] py-3 relative">
      {hasMore&&<div className="text-center py-2 text-xs opacity-60">Loading earlier messages…</div>}
      <div className="mx-auto mb-3 max-w-md text-center text-[12.5px] bg-[#ffeecd] dark:bg-wa-d-head text-[#54656f] dark:text-wa-d-sub rounded-lg px-3 py-1.5 shadow-sm flex items-center gap-1.5 justify-center"><I n="lock" className="h-3.5 w-3.5 shrink-0"/>{chat.announce?'Only admins and managers can post in this announcements group.':chat.kind==='dm'?'Private chat between you and '+chat.name+'.':'Messages here are visible to everyone in this group.'}</div>
      {msgs.map((m,i)=>{const prev=msgs[i-1],d=dayLabel(m.created),showDay=d!==lastDay;lastDay=d;const mine=m.user_id===user.id,t=th[m.user_id]||{d:0,r:0},status=m.id<=t.r?'read':m.id<=t.d?'delivered':'sent';
        return <React.Fragment key={m.id}>
          {showDay&&<div className="flex justify-center my-3"><span className="text-[12.5px] bg-white dark:bg-wa-d-head text-[#54656f] dark:text-wa-d-sub shadow-sm rounded-lg px-3 py-1 uppercase tracking-wide">{d}</span></div>}
          {divider===m.id&&<div id="unread-div" className="flex justify-center my-2"><span className="text-xs bg-[#e1f2fb] dark:bg-wa-d-head text-[#54656f] dark:text-wa-d-sub rounded-lg px-3 py-1 w-full text-center">Unread messages</span></div>}
          <Bubble m={m} prev={showDay?null:prev} mine={mine} group={group} status={status} names={names} ctx={ctx}/></React.Fragment>})}
      {typing&&<div className="flex mt-2"><div className="bubble in tail bg-white dark:bg-wa-d-in rounded-lg rounded-tl-none px-3 py-2.5 flex gap-1">{[0,1,2].map(i=><span key={i} className="h-2 w-2 rounded-full bg-[#8696a0] blink" style={{animationDelay:i*.2+'s'}}/>)}</div></div>}
    </div>
    {!atBottom&&<button onClick={()=>scrollEnd(true)} className="absolute right-4 bottom-20 z-20 h-10 w-10 rounded-full bg-white dark:bg-wa-d-head shadow-lg flex items-center justify-center text-[#54656f] dark:text-wa-d-sub"><I n="chev" className="h-6 w-6"/>{newCount>0&&<span className="absolute -top-2 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-[#25d366] text-[#111b21] text-xs font-medium flex items-center justify-center">{newCount}</span>}</button>}
    {drag&&<div className="absolute inset-0 z-30 bg-wa/20 backdrop-blur-[2px] border-4 border-dashed border-wa flex items-center justify-center text-xl font-medium text-wa-dark dark:text-wa">Drop files to share</div>}

    {/* reply / edit bar */}
    {(reply||edit)&&<div className="bg-[#f0f2f5] dark:bg-wa-d-head px-3 pt-2"><div className="flex items-center gap-2 rounded-lg bg-white dark:bg-wa-d-panel border-l-4 px-3 py-1.5 text-sm" style={{borderColor:edit?'#00a884':colorOf((reply||edit).author)}}>
      <div className="flex-1 min-w-0"><div className="text-xs font-medium" style={{color:edit?'#00a884':colorOf(reply.author)}}>{edit?'Edit message':reply.author}</div><div className="truncate opacity-75">{preview(edit||reply)}</div></div>
      <button onClick={()=>{setReply(null);setEdit(null);edit&&setText('')}}><I n="close" className="h-5 w-5 opacity-60"/></button></div></div>}

    {/* composer */}
    {locked?<div className="safe-b bg-[#f0f2f5] dark:bg-wa-d-head px-4 py-3.5 text-center text-sm text-[#667781] dark:text-wa-d-sub">Only admins and managers can send messages in announcements</div>:
    <div className="safe-b bg-[#f0f2f5] dark:bg-wa-d-head px-2 py-2 flex items-end gap-1 relative">
      <input ref={docI} type="file" multiple hidden onChange={e=>{addFiles(e.target.files);e.target.value=''}}/><input ref={medI} type="file" accept="image/*,video/*" multiple hidden onChange={e=>{addFiles(e.target.files);e.target.value=''}}/><input ref={camI} type="file" accept="image/*" capture="environment" hidden onChange={e=>{addFiles(e.target.files);e.target.value=''}}/>
      {rec?<>
        <button className={ibtn+' !text-red-500'} onClick={()=>stopRec(true)} title="Cancel"><I n="trash"/></button>
        <div className="flex-1 flex items-center gap-3 bg-white dark:bg-wa-d-in rounded-full px-4 h-[42px]"><span className="h-3 w-3 rounded-full bg-red-500 blink"/><span className="tabular-nums">{fmtDur(rec.s)}</span><span className="text-sm opacity-60">Recording…</span></div>
        <button onClick={()=>stopRec(false)} className="h-[42px] w-[42px] shrink-0 rounded-full bg-wa text-white flex items-center justify-center"><I n="send"/></button></>:<>
        <div className="relative"><button className={ibtn} onClick={()=>{setEmoji(!emoji);setAttach(false)}}><I n="smile"/></button>{emoji&&<><div className="fixed inset-0 z-30" onClick={()=>setEmoji(false)}/><div className="absolute bottom-12 left-0 z-40"><EmojiPicker onPick={e=>setText(t=>t+e)}/></div></>}</div>
        <div className="relative"><button className={ibtn} onClick={()=>{setAttach(!attach);setEmoji(false)}}><I n="clip" className="h-[22px] w-[22px] rotate-45"/></button>
          {attach&&<><div className="fixed inset-0 z-30" onClick={()=>setAttach(false)}/><div className="pop absolute bottom-14 left-0 z-40 w-52 bg-white dark:bg-wa-d-head rounded-2xl shadow-xl py-2">
            {[['doc','Document','#7f66ff',()=>docI.current.click()],['image','Photos & videos','#007bfc',()=>medI.current.click()],['camera','Camera','#ff2e74',()=>camI.current.click()],['poll','Poll','#02a698',()=>{setAttach(false);setPoll(true)}]].map(([ic,l,c,f])=>
              <button key={l} onClick={f} className="w-full flex items-center gap-3 px-4 py-2 hover:bg-black/5 dark:hover:bg-white/10 text-[15px]"><span className="h-9 w-9 rounded-full flex items-center justify-center text-white" style={{background:c}}><I n={ic} className="h-5 w-5"/></span>{l}</button>)}</div></>}</div>
        <div className="flex-1 relative min-w-0">
          {mentionList.length>0&&<div className="pop absolute bottom-12 left-0 w-64 bg-white dark:bg-wa-d-head rounded-lg shadow-xl py-1 z-40">{mentionList.map(x=><button key={x.id} onClick={()=>pickMention(x.name)} className="w-full text-left px-3 py-2 flex items-center gap-2 hover:bg-black/5 dark:hover:bg-white/10"><Avatar name={x.name} size={28}/>{x.name}</button>)}</div>}
          <textarea ref={ta} rows={1} value={text} placeholder="Type a message" onChange={onText}
            onPaste={e=>{const f=[...e.clipboardData.files];if(f.length){e.preventDefault();addFiles(f)}}}
            onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&matchMedia('(pointer:fine)').matches){e.preventDefault();send()}if(e.key==='Escape'){setReply(null);setEdit(null)}}}
            className="w-full resize-none rounded-[22px] bg-white dark:bg-wa-d-in px-4 py-[10px] text-[15px] leading-[21px] outline-none max-h-[130px] placeholder:text-[#667781] dark:placeholder:text-wa-d-sub"/></div>
        {showSend?<button onClick={send} disabled={busy} className="h-[42px] w-[42px] shrink-0 rounded-full bg-wa hover:bg-wa-dark text-white flex items-center justify-center disabled:opacity-60"><I n={edit?'check':'send'}/></button>
          :<button onClick={startRec} className={ibtn+' h-[42px] w-[42px]'} title="Voice message"><I n="mic"/></button>}</>}
    </div>}

    {/* file preview (WhatsApp-style, with caption) */}
    {files.length>0&&<div className="absolute inset-0 z-40 bg-[#e9edef] dark:bg-[#0b141a] flex flex-col pop">
      <div className="safe-t h-14 px-3 flex items-center gap-3 bg-[#f0f2f5] dark:bg-wa-d-head"><button className={ibtn} onClick={()=>{setFiles([]);setFi(0)}}><I n="close"/></button><span className="truncate flex-1">{files[fi]?.name}</span></div>
      <div className="flex-1 flex items-center justify-center p-4 min-h-0">{preUrls[fi]?<img src={preUrls[fi]} className="max-h-full max-w-full object-contain rounded"/>:<div className="text-center"><div className="mx-auto h-28 w-24 rounded-lg bg-white dark:bg-wa-d-head flex items-center justify-center text-2xl font-bold uppercase text-[#54656f]">{(files[fi]?.name.split('.').pop()||'').slice(0,4)}</div><div className="mt-3 text-sm opacity-70">{files[fi]&&sz(files[fi].size)}</div><div className="text-xs opacity-50">No preview available</div></div>}</div>
      <div className="px-4 pb-1 flex gap-2 overflow-x-auto no-sb justify-center">{files.map((f,i)=><button key={i} onClick={()=>setFi(i)} className={`relative shrink-0 h-14 w-14 rounded-lg overflow-hidden bg-white dark:bg-wa-d-head flex items-center justify-center text-[10px] ${i===fi?'ring-2 ring-wa':'opacity-70'}`}>{preUrls[i]?<img src={preUrls[i]} className="h-full w-full object-cover"/>:<I n="doc" className="h-6 w-6 opacity-60"/>}
        <span onClick={e=>{e.stopPropagation();const n=files.filter((_,j)=>j!==i);setFiles(n);setFi(Math.max(0,Math.min(fi,n.length-1)))}} className="absolute top-0 right-0 h-4 w-4 bg-black/60 text-white rounded-bl flex items-center justify-center"><I n="close" className="h-3 w-3"/></span></button>)}
        <button onClick={()=>docI.current.click()} className="shrink-0 h-14 w-14 rounded-lg border-2 border-dashed border-[#8696a0] flex items-center justify-center text-[#8696a0]"><I n="add"/></button></div>
      <div className="safe-b p-3 flex items-end gap-2 bg-[#f0f2f5] dark:bg-wa-d-head"><textarea rows={1} value={text} onChange={onText} placeholder="Add a caption" autoFocus className="flex-1 resize-none rounded-[22px] bg-white dark:bg-wa-d-in px-4 py-[10px] text-[15px] outline-none max-h-28"/>
        <button onClick={send} disabled={busy} className="h-[46px] w-[46px] rounded-full bg-wa text-white flex items-center justify-center disabled:opacity-60">{busy?'…':<I n="send"/>}</button></div></div>}

    {menu&&<MsgMenu m={menu} mine={menu.user_id===user.id} user={user} ctx={ctx} onClose={()=>setMenu(null)}/>}
    {infoMsg&&<MsgInfo m={infoMsg} onClose={()=>setInfoMsg(null)}/>}
    {poll&&<PollModal chat={chat} onClose={()=>setPoll(false)} toast={toast}/>}
    {del&&<Modal title="Delete message?" onClose={()=>setDel(null)}><div className="flex flex-col items-end gap-2 -mt-1">
      {del.all&&<button className="text-wa font-medium px-3 py-2" onClick={async()=>{try{await api(`/messages/${del.m.id}?mode=all`,'DELETE')}catch(e){toast(e.message)}setDel(null)}}>Delete for everyone</button>}
      <button className="text-wa font-medium px-3 py-2" onClick={async()=>{await api(`/messages/${del.m.id}?mode=me`,'DELETE');ctx.removeLocal&&ctx.removeLocal(del.m.id);setDel(null)}}>Delete for me</button>
      <button className="text-wa font-medium px-3 py-2" onClick={()=>setDel(null)}>Cancel</button></div></Modal>}
  </div>}
