import React,{useState,useEffect,useMemo} from 'react';
import {I} from './Icon.jsx';
import {api,furl,dt,hm,dayLabel,listTime,sz,urlInfo,preview,chatName,seenText} from './lib.js';
import {Avatar,ChatAvatar,Ticks,Modal,Dropdown,DItem,Badge,Empty,ibtn,inp,btn} from './ui.jsx';
import {PersonalFolderRow} from './Personal.jsx';
import {FinanceToolRow} from './InvoiceGenerator.jsx';
import {EMAIL_BRANDS,TemplateEmailerRow} from './BharatConnectEmailer.jsx';

const hdr='bg-[#f0f2f5] dark:bg-wa-d-head';
const Switch=({on,onClick})=><button onClick={onClick} className={`h-5 w-9 rounded-full relative transition ${on?'bg-wa':'bg-[#8696a0]/60'}`}><span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${on?'left-[18px]':'left-0.5'}`}/></button>;

/* ---------- chat list ---------- */
function Row({c,chats,active,onClick,user,typing,onPref}){
  const [m,setM]=useState(false),l=c.last,mineLast=l&&l.user_id===user.id;
  const pre=l?(c.kind!=='dm'&&!l.deleted?`${mineLast?'You':(l.author||'').split(' ')[0]}: `:''):'';
  return <div className={`group relative flex items-center gap-3 px-3 cursor-pointer hover:bg-[#f5f6f6] dark:hover:bg-wa-d-head ${active?'bg-[#f0f2f5] dark:bg-wa-d-hover':''}`} onClick={onClick} onContextMenu={e=>{e.preventDefault();setM(true)}}>
    <div className="py-[10px]"><ChatAvatar c={c} size={49}/></div>
    <div className="flex-1 min-w-0 border-b border-[#e9edef] dark:border-wa-d-line py-[11px]">
      <div className="flex items-center justify-between gap-2"><div className="font-normal text-[16.5px] truncate text-[#111b21] dark:text-wa-d-text">{chatName(c,chats)}{c.dept&&<I n="lock" className="inline h-3 w-3 ml-1 opacity-40 -mt-0.5"/>}</div>
        {l&&<div className={`text-xs shrink-0 ${c.unread?'text-[#1fa855] font-medium':'text-[#667781] dark:text-wa-d-sub'}`}>{listTime(l.created)}</div>}</div>
      <div className="flex items-center justify-between gap-2 mt-0.5"><div className="flex items-center gap-1 min-w-0 text-[14px] text-[#667781] dark:text-wa-d-sub">
        {typing?<span className="text-[#1fa855] truncate">{typing.kind==='recording'?'recording audio…':c.kind==='dm'?'typing…':`${typing.name.split(' ')[0]} is typing…`}</span>:<>
          {mineLast&&!l.deleted&&l.status&&<Ticks s={l.status}/>}<span className="truncate">{l?pre+preview(l):c.kind==='community'?'Announcements':c.descr||'No messages yet'}</span></>}</div>
        <div className="flex items-center gap-1.5 shrink-0">{c.muted&&<I n="mute" className="h-4 w-4 text-[#8696a0]"/>}{c.pinned&&!c.unread&&<I n="pin" className="h-4 w-4 text-[#8696a0] rotate-45"/>}<Badge n={c.unread} muted={c.muted}/>
          <button onClick={e=>{e.stopPropagation();setM(true)}} className="hidden md:block opacity-0 group-hover:opacity-100 text-[#8696a0] -mr-1"><I n="chev" className="h-5 w-5"/></button></div></div></div>
    {m&&<div onClick={e=>e.stopPropagation()}><Dropdown onClose={()=>setM(false)} className="right-3 top-10">
      <DItem onClick={()=>{setM(false);onPref(c,{archived:!c.archived})}}>{c.archived?'Unarchive chat':'Archive chat'}</DItem>
      <DItem onClick={()=>{setM(false);onPref(c,{muted:!c.muted})}}>{c.muted?'Unmute notifications':'Mute notifications'}</DItem>
      <DItem onClick={()=>{setM(false);onPref(c,{pinned:!c.pinned})}}>{c.pinned?'Unpin chat':'Pin chat'}</DItem></Dropdown></div>}
  </div>}

const TOP=['finance-team','website-team','general-announcement'];
function Folder({c,kids,onClick}){const un=kids.reduce((a,k)=>a+k.unread,0),last=kids.filter(k=>k.last).sort((a,b)=>dt(b.last.created)-dt(a.last.created))[0];
  return <div onClick={onClick} className="flex items-center gap-3 px-3 cursor-pointer hover:bg-[#f5f6f6] dark:hover:bg-wa-d-head"><div className="py-[10px]"><ChatAvatar c={c} size={49}/></div>
    <div className="flex-1 min-w-0 border-b border-[#e9edef] dark:border-wa-d-line py-[11px]"><div className="flex items-center justify-between gap-2"><div className="text-[16.5px] truncate">{c.name}</div>{last&&<div className={`text-xs shrink-0 ${un?'text-[#1fa855] font-medium':'text-[#667781] dark:text-wa-d-sub'}`}>{listTime(last.last.created)}</div>}</div>
      <div className="flex items-center justify-between gap-2 mt-0.5"><div className="text-[14px] truncate text-[#667781] dark:text-wa-d-sub">{last?`${last.name}: ${preview(last.last)}`:kids.map(k=>k.name.replace(c.name+' ','')).join(' · ')}</div><div className="flex items-center gap-1 shrink-0"><Badge n={un}/><I n="chev" className="h-5 w-5 -rotate-90 text-[#8696a0]"/></div></div></div></div>}

export function ChatList({chats,active,open,user,typingMap,onPref,goto,openComm,personalCounts,openPersonalFolder,financeTool,openFinanceTool,emailerBrand,openEmailer}){
  const [q,setQ]=useState(''),[f,setF]=useState('all'),[arch,setArch]=useState(false),[res,setRes]=useState([]);
  useEffect(()=>{if(q.trim().length<2){setRes([]);return}const t=setTimeout(()=>api('/search?q='+encodeURIComponent(q)).then(setRes).catch(()=>{}),250);return()=>clearTimeout(t)},[q]);
  const byRecent=(a,b)=>(b.pinned-a.pinned)||((b.last?dt(b.last.created).getTime():0)-(a.last?dt(a.last.created).getTime():0))||a.name.localeCompare(b.name);
  const vis=chats.filter(c=>c.kind!=='dm'||c.last||c.id===active);
  const nArch=chats.filter(c=>c.archived).length,plain=!q.trim()&&f==='all'&&!arch;
  const tops=TOP.map(s=>chats.find(c=>c.slug===s)).filter(Boolean),comms=chats.filter(c=>c.kind==='community').sort((a,b)=>a.id-b.id);
  const rest=vis.filter(c=>c.kind!=='community'&&!c.parent_id&&!TOP.includes(c.slug)&&!c.archived).sort(byRecent);
  const flat=vis.filter(c=>c.kind!=='community'&&!!c.archived===arch).filter(c=>!q.trim()||chatName(c,chats).toLowerCase().includes(q.toLowerCase())).filter(c=>f==='all'||(f==='unread'&&c.unread>0)||(f==='groups'&&c.kind!=='dm')||(f==='direct'&&c.kind==='dm')).sort(byRecent);
  const row=c=><Row key={c.id} c={c} chats={chats} user={user} active={c.id===active} typing={typingMap[c.id]} onClick={()=>open(c.id)} onPref={onPref}/>;
  const ql=q.trim().toLowerCase(),inFinFilter=!!openFinanceTool&&(f==='all'||f==='groups')&&!arch;
  const showInvoiceInFlat=inFinFilter&&(!ql||'invoice generator finance team gst billing'.includes(ql));
  const showExpenseInFlat=inFinFilter&&(!ql||'expense tracker cash flow finance team ledger'.includes(ql));
  const matchedEmailBrands=openEmailer&&!arch&&(f==='all'||f==='groups')&&ql?Object.values(EMAIL_BRANDS).filter(b=>`${b.name} template emailer ${b.from_email} ${b.website}`.toLowerCase().includes(ql)):[];
  return <div className="flex-1 flex flex-col min-h-0">
    <div className="px-3 pt-2 pb-1.5"><div className="flex items-center gap-3 bg-[#f0f2f5] dark:bg-wa-d-head rounded-lg px-3 h-9"><I n="search" className="h-[18px] w-[18px] text-[#54656f] dark:text-wa-d-sub"/>
      <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search or start a new chat" className="flex-1 bg-transparent outline-none text-sm placeholder:text-[#667781] dark:placeholder:text-wa-d-sub"/>{q&&<button onClick={()=>setQ('')}><I n="close" className="h-4 w-4 opacity-60"/></button>}</div>
      {!arch&&<div className="flex gap-2 mt-2 overflow-x-auto no-sb">{[['all','All'],['unread','Unread'],['groups','Groups'],['direct','Direct']].map(([k,l])=><button key={k} onClick={()=>setF(k)} className={`px-3 py-1 rounded-full text-[14px] whitespace-nowrap ${f===k?'bg-[#d9fdd3] dark:bg-[#103529] text-[#008069] dark:text-wa':'bg-[#f0f2f5] dark:bg-wa-d-head text-[#54656f] dark:text-wa-d-sub hover:bg-[#e9edef]'}`}>{l}</button>)}</div>}</div>
    <div className="flex-1 overflow-y-auto">
      {arch&&<button onClick={()=>setArch(false)} className="w-full flex items-center gap-4 px-4 py-3 text-wa-dark dark:text-wa font-medium"><I n="back" className="h-5 w-5"/>Archived</button>}
      {!arch&&nArch>0&&!q&&<button onClick={()=>setArch(true)} className="w-full flex items-center gap-4 px-5 py-3 hover:bg-[#f5f6f6] dark:hover:bg-wa-d-head"><I n="archive" className="h-5 w-5 text-wa"/><span className="flex-1 text-left">Archived</span><span className="text-xs text-wa">{nArch}</span></button>}
      {plain?<>{openPersonalFolder&&<PersonalFolderRow counts={personalCounts} onClick={openPersonalFolder}/>}{tops.map(c=><React.Fragment key={c.id}>{row(c)}{c.slug==='finance-team'&&openFinanceTool&&<><FinanceToolRow tool="invoice" active={financeTool==='invoice'} onClick={()=>openFinanceTool('invoice')}/><FinanceToolRow tool="expense" active={financeTool==='expense'} onClick={()=>openFinanceTool('expense')}/></>}</React.Fragment>)}{comms.map(c=><Folder key={c.id} c={c} kids={chats.filter(k=>k.parent_id===c.id)} onClick={()=>openComm(c.id)}/>)}{rest.map(row)}</>:<>{showInvoiceInFlat&&<FinanceToolRow tool="invoice" active={financeTool==='invoice'} onClick={()=>openFinanceTool('invoice')}/>}{showExpenseInFlat&&<FinanceToolRow tool="expense" active={financeTool==='expense'} onClick={()=>openFinanceTool('expense')}/>}{matchedEmailBrands.map(b=><TemplateEmailerRow key={b.id} brand={b.id} active={emailerBrand===b.id} onClick={()=>openEmailer(b.id)}/>)}{flat.map(row)}</>}
      {!plain&&!flat.length&&!showInvoiceInFlat&&!showExpenseInFlat&&!matchedEmailBrands.length&&!res.length&&<Empty>{q?'No chats found':f==='unread'?'No unread chats':'No chats yet'}</Empty>}
      {res.length>0&&<><div className="px-4 pt-4 pb-1 text-sm text-wa font-medium">Messages</div>{res.map(r=><button key={r.id} onClick={()=>goto(r.section_id,r.id)} className="w-full text-left px-4 py-2.5 hover:bg-[#f5f6f6] dark:hover:bg-wa-d-head">
        <div className="flex justify-between text-xs text-[#667781] dark:text-wa-d-sub"><span className="truncate">{r.community?r.community+' · ':''}{r.section}</span><span>{dayLabel(r.created)}</span></div><div className="text-sm truncate"><span className="opacity-70">{r.author}: </span>{r.body||r.file_name}</div></button>)}</>}
    </div></div>}

/* ---------- communities ---------- */
export function CommunityPage({c,chats,user,active,open,onBack,onNewGroup,emailerBrand,openEmailer}){
  const kids=chats.filter(k=>k.parent_id===c.id).sort((a,b)=>a.id-b.id),mgr=user.role==='admin'||user.role==='manager';
  return <div className="flex-1 overflow-y-auto slide"><button onClick={onBack} className="flex items-center gap-4 px-4 h-12 w-full text-left text-wa-dark dark:text-wa font-medium"><I n="back" className="h-5 w-5"/>All chats</button>
    <div className="flex flex-col items-center px-6 pb-5 text-center"><ChatAvatar c={c} size={88}/><div className="text-xl mt-3 font-medium">{c.name}</div><div className="text-sm opacity-60 mt-1">{kids.length} groups</div></div>
    <div className="h-2 bg-[#f0f2f5] dark:bg-wa-d-bg"/>
    {EMAIL_BRANDS[c.slug]&&openEmailer&&<TemplateEmailerRow brand={c.slug} active={emailerBrand===c.slug} onClick={()=>openEmailer(c.slug)}/>}
    {kids.map(k=><button key={k.id} onClick={()=>open(k.id)} className={`w-full flex items-center gap-3 px-4 py-3 hover:bg-[#f5f6f6] dark:hover:bg-wa-d-head ${k.id===active?'bg-[#f0f2f5] dark:bg-wa-d-hover':''}`}><ChatAvatar c={k} size={49}/>
      <div className="flex-1 min-w-0 text-left"><div className="text-[16.5px] truncate">{k.name}{k.dept&&<I n="lock" className="inline h-3 w-3 ml-1 opacity-40"/>}</div><div className="text-sm opacity-60 truncate">{k.last?(k.last.user_id===user.id?'You':k.last.author.split(' ')[0])+': '+preview(k.last):k.announce?'Admins post here':'No messages yet'}</div></div>
      <div className="flex flex-col items-end gap-1 shrink-0">{k.last&&<span className="text-xs opacity-60">{listTime(k.last.created)}</span>}<Badge n={k.unread} muted={k.muted}/></div></button>)}
    {mgr&&<button onClick={()=>onNewGroup(c.id)} className="w-full flex items-center gap-3 px-4 py-3 text-wa-dark dark:text-wa hover:bg-[#f5f6f6] dark:hover:bg-wa-d-head"><span className="h-[49px] w-[49px] rounded-full bg-wa text-white flex items-center justify-center"><I n="add"/></span>Add group</button>}</div>}

/* ---------- starred / tasks ---------- */
export function Starred({secId,goto,setView}){const [l,setL]=useState(null);useEffect(()=>{api('/starred').then(d=>setL(secId?d.filter(m=>m.section_id===secId):d))},[secId]);
  return <div className="flex-1 overflow-y-auto">{l===null?null:!l.length?<Empty icon="star">No starred messages. Tap and hold a message, then choose Star to find it here later.</Empty>:l.map(m=><button key={m.id} onClick={()=>goto(m.section_id,m.id)} className="w-full text-left px-4 py-3 border-b border-[#e9edef] dark:border-wa-d-line hover:bg-[#f5f6f6] dark:hover:bg-wa-d-head">
    <div className="flex justify-between text-xs text-[#667781] dark:text-wa-d-sub mb-1"><span className="truncate">{m.author} › {m.community?m.community+' · ':''}{m.section}</span><span>{dayLabel(m.created)}</span></div>
    <div className="bg-wa-bubble dark:bg-wa-d-bubble rounded-lg px-2.5 py-1.5 text-sm break-words">{preview(m)}</div></button>)}</div>}

const NEXT={todo:'progress',progress:'done',done:'todo'},LAB={todo:'To Do',progress:'In Progress',done:'Done'};
const CHIP={todo:'bg-gray-200 text-gray-700 dark:bg-gray-600 dark:text-gray-100',progress:'bg-amber-200 text-amber-900',done:'bg-green-200 text-green-900'};
export function Tasks({sec,users,user,tick}){const [list,setList]=useState([]),[f,setF]=useState(sec?'all':'mine'),[t,setT]=useState({title:'',assignee_id:'',due:''});
  const load=()=>api(sec?`/sections/${sec.id}/tasks`:'/tasks').then(setList);useEffect(()=>{load()},[sec&&sec.id,tick]);
  const add=async e=>{e.preventDefault();if(!t.title.trim())return;await api(`/sections/${sec.id}/tasks`,'POST',t);setT({title:'',assignee_id:'',due:''});load()};
  const shown=list.filter(x=>f==='all'||(f==='mine'?x.assignee_id===user.id&&x.status!=='done':x.status===f)),today=new Date().toISOString().slice(0,10);
  return <div className="flex-1 overflow-y-auto p-4">
    {sec&&<form onSubmit={add} className="grid grid-cols-2 gap-2 mb-4 p-3 rounded-xl bg-[#f0f2f5] dark:bg-wa-d-head"><input className={inp+' col-span-2'} placeholder="New task…" value={t.title} onChange={e=>setT({...t,title:e.target.value})}/>
      <select className={inp} value={t.assignee_id} onChange={e=>setT({...t,assignee_id:e.target.value})}><option value="">Unassigned</option>{users.map(u=><option key={u.id} value={u.id}>{u.name}</option>)}</select>
      <input className={inp} type="date" value={t.due} onChange={e=>setT({...t,due:e.target.value})}/><button className={btn+' col-span-2'}>Add task</button></form>}
    <div className="flex gap-2 mb-3 overflow-x-auto no-sb">{[...(sec?[]:[['mine','My tasks']]),['all','All'],...Object.entries(LAB)].map(([k,l])=><button key={k} onClick={()=>setF(k)} className={`px-3 py-1 rounded-full text-sm whitespace-nowrap ${f===k?'bg-[#d9fdd3] dark:bg-[#103529] text-[#008069] dark:text-wa':'bg-[#f0f2f5] dark:bg-wa-d-head text-[#54656f] dark:text-wa-d-sub'}`}>{l}</button>)}</div>
    {!shown.length&&<Empty icon="task">No tasks here.</Empty>}
    <div className="space-y-2">{shown.map(x=><div key={x.id} className="flex items-center gap-3 p-3 rounded-xl bg-[#f0f2f5] dark:bg-wa-d-head">
      <button onClick={()=>api('/tasks/'+x.id,'PATCH',{status:NEXT[x.status]}).then(load)} className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap ${CHIP[x.status]}`} title="Tap to change status">{LAB[x.status]}</button>
      <div className="flex-1 min-w-0"><div className={`font-medium ${x.status==='done'?'line-through opacity-50':''}`}>{x.title}</div>
        <div className="text-xs opacity-60 flex gap-3 flex-wrap">{!sec&&<span>{x.community?x.community+' · ':''}{x.section}</span>}{x.assignee&&<span>👤 {x.assignee}</span>}{x.due&&<span className={x.due<today&&x.status!=='done'?'text-red-500 font-medium':''}>📅 {x.due}</span>}</div></div>
      <button className="h-8 w-8 rounded-full hover:bg-black/10 opacity-60 flex items-center justify-center" onClick={()=>confirm('Delete task?')&&api('/tasks/'+x.id,'DELETE').then(load)}><I n="trash" className="h-5 w-5"/></button></div>)}</div></div>}

/* ---------- media / docs / links ---------- */
function Media({chat,setLightbox,setPdf,goto}){const [tab,setTab]=useState('media'),[files,setFiles]=useState([]),[links,setLinks]=useState([]);
  useEffect(()=>{api(`/sections/${chat.id}/files`).then(setFiles);api(`/sections/${chat.id}/links`).then(setLinks)},[chat.id]);
  const media=files.filter(m=>m.file_kind==='image'),docs=files.filter(m=>!['image','video'].includes(m.file_kind));
  return <div className="flex-1 overflow-y-auto"><div className="flex border-b border-[#e9edef] dark:border-wa-d-line sticky top-0 bg-white dark:bg-wa-d-panel z-10">{[['media','Media',media.length],['docs','Docs',docs.length],['links','Links',links.length]].map(([k,l,n])=><button key={k} onClick={()=>setTab(k)} className={`flex-1 py-3 text-sm font-medium border-b-2 ${tab===k?'border-wa text-wa':'border-transparent opacity-60'}`}>{l} <span className="opacity-70">{n}</span></button>)}</div>
    {tab==='media'&&(media.length?<div className="grid grid-cols-3 gap-0.5 p-0.5">{media.map(m=><img key={m.id} src={furl(m)} loading="lazy" onClick={()=>setLightbox(m)} className="aspect-square w-full object-cover cursor-zoom-in"/>)}</div>:<Empty icon="image">No media shared yet</Empty>)}
    {tab==='docs'&&(docs.length?<div className="p-3 space-y-2">{docs.map(m=><div key={m.id} className="flex items-center gap-3 p-3 rounded-xl bg-[#f0f2f5] dark:bg-wa-d-head"><I n="doc" className="h-8 w-8 text-[#54656f]"/><div className="flex-1 min-w-0"><div className="font-medium truncate text-sm">{m.file_name}</div><div className="text-xs opacity-60">{sz(m.file_size)} · {m.author} · {dayLabel(m.created)}</div></div>
      {m.file_kind==='pdf'&&<button className="text-xs px-2 py-1 rounded bg-wa/15 text-wa-dark dark:text-wa font-medium" onClick={()=>setPdf(m)}>View</button>}<a href={furl(m)} download={m.file_name} className="opacity-70"><I n="down"/></a></div>)}</div>:<Empty icon="doc">No documents shared yet</Empty>)}
    {tab==='links'&&(links.length?<div className="p-3 space-y-2">{links.map((l,i)=>{const x=urlInfo(l.url);return <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-[#f0f2f5] dark:bg-wa-d-head"><div className="h-10 w-10 rounded-lg bg-wa/15 text-wa flex items-center justify-center font-bold uppercase">{x.host[0]}</div>
      <a href={l.url} target="_blank" rel="noreferrer" className="flex-1 min-w-0"><div className="font-medium truncate text-sm">{x.host}</div><div className="text-xs text-[#027eb5] dark:text-[#53bdeb] truncate">{l.url}</div><div className="text-xs opacity-60">{l.author} · {dayLabel(l.created)}</div></a>
      <button onClick={()=>goto(chat.id,l.message_id)} className="opacity-60"><I n="chat" className="h-5 w-5"/></button></div>})}</div>:<Empty icon="link">No links shared yet</Empty>)}</div>}

/* ---------- group / contact / community info ---------- */
export function ChatInfo({chat,chats,user,users,onClose,open,setPref,clearChat,toast,setLightbox,setPdf,goto,openTasks,onNewGroup,reload}){
  const [info,setInfo]=useState(null),[page,setPage]=useState('main'),[edit,setEdit]=useState(false);
  useEffect(()=>{setPage('main');api(`/sections/${chat.id}/info`).then(setInfo)},[chat.id,chats.length]);
  const mgr=user.role==='admin'||user.role==='manager',isDm=chat.kind==='dm',peer=isDm&&users.find(u=>u.id===chat.peer.id);
  const title=page==='media'?'Media, links and docs':page==='starred'?'Starred messages':isDm?'Contact info':chat.kind==='community'?'Community info':'Group info';
  const del=async()=>{if(confirm(`Delete "${chat.name}"${chat.kind==='community'?' and all its groups':''} with everything in it? This cannot be undone.`)){await api('/sections/'+chat.id,'DELETE');onClose();reload()}};
  const Row=({icon,children,onClick,right,danger})=><button onClick={onClick} className={`w-full flex items-center gap-5 px-6 py-3.5 text-left hover:bg-[#f5f6f6] dark:hover:bg-wa-d-head ${danger?'text-red-500':''}`}><I n={icon} className="h-5 w-5 opacity-70 shrink-0"/><span className="flex-1">{children}</span>{right}</button>;
  return <aside className="fixed inset-0 z-40 md:static md:inset-auto md:w-[400px] md:min-w-[340px] md:border-l border-[#e9edef] dark:border-wa-d-line bg-white dark:bg-wa-d-panel flex flex-col slide text-[#111b21] dark:text-wa-d-text">
    <div className={`safe-t ${hdr}`}><div className="h-[59px] px-3 flex items-center gap-3"><button className={ibtn} onClick={page==='main'?onClose:()=>setPage('main')}><I n={page==='main'?'close':'back'}/></button><div className="font-medium text-[16px]">{title}</div></div></div>
    {page==='media'?<Media chat={chat} setLightbox={setLightbox} setPdf={setPdf} goto={(s,m)=>{onClose();goto(s,m)}}/>:page==='starred'?<Starred secId={chat.id} goto={(s,m)=>{onClose();goto(s,m)}}/>:
    <div className="flex-1 overflow-y-auto bg-[#f0f2f5] dark:bg-wa-d-bg">
      <div className="bg-white dark:bg-wa-d-panel flex flex-col items-center px-6 pt-7 pb-5 text-center"><ChatAvatar c={chat} size={150}/>
        <div className="text-[22px] mt-3 break-words">{chat.name}</div>
        <div className="text-[#667781] dark:text-wa-d-sub mt-0.5">{isDm?seenText(peer):chat.parent_id?`Group · ${chats.find(c=>c.id===chat.parent_id)?.name||''}`:chat.kind==='community'?`Community · ${info?.kids.length||0} groups`:`Group · ${info?.members.length||0} members`}</div></div>
      {(chat.descr||isDm)&&<div className="bg-white dark:bg-wa-d-panel mt-2 px-6 py-4"><div className="text-sm text-[#667781] dark:text-wa-d-sub mb-1">{isDm?'About':'Description'}</div><div className="whitespace-pre-wrap break-words">{isDm?chat.peer.about:chat.descr}</div></div>}
      {isDm&&peer&&<div className="bg-white dark:bg-wa-d-panel mt-2 px-6 py-4"><div className="text-sm text-[#667781] dark:text-wa-d-sub mb-1">Email</div><div className="break-all">{peer.email}</div><div className="text-sm text-[#667781] dark:text-wa-d-sub mt-3 mb-1">Role</div><div className="capitalize">{peer.role}{peer.dept?` · ${peer.dept}`:''}</div></div>}
      <div className="bg-white dark:bg-wa-d-panel mt-2 py-1">
        <Row icon="image" onClick={()=>setPage('media')}>Media, links and docs</Row>
        <Row icon="star" onClick={()=>setPage('starred')} right={info&&<span className="text-sm opacity-60">{info.stars}</span>}>Starred messages</Row>
        <Row icon="task" onClick={()=>{onClose();openTasks()}}>Tasks</Row>
        <div className="w-full flex items-center gap-5 px-6 py-3.5"><I n="bell" className="h-5 w-5 opacity-70"/><span className="flex-1">Mute notifications</span><Switch on={chat.muted} onClick={()=>setPref({muted:!chat.muted})}/></div></div>
      {chat.kind==='community'&&info&&<div className="bg-white dark:bg-wa-d-panel mt-2 py-2"><div className="px-6 py-2 text-sm text-[#667781] dark:text-wa-d-sub">{info.kids.length} groups</div>
        {info.kids.map(k=>{const c=chats.find(x=>x.id===k.id)||k;return <button key={k.id} onClick={()=>{onClose();open(k.id)}} className="w-full flex items-center gap-4 px-6 py-2.5 hover:bg-[#f5f6f6] dark:hover:bg-wa-d-head"><ChatAvatar c={{...k,...c}} size={44}/><span className="flex-1 text-left">{k.name}</span></button>})}
        {mgr&&<button onClick={()=>{onClose();onNewGroup(chat.id)}} className="w-full flex items-center gap-4 px-6 py-2.5 text-wa-dark dark:text-wa hover:bg-[#f5f6f6] dark:hover:bg-wa-d-head"><span className="h-11 w-11 rounded-full bg-wa text-white flex items-center justify-center"><I n="add"/></span>Add group</button>}</div>}
      {!isDm&&info&&<div className="bg-white dark:bg-wa-d-panel mt-2 py-2"><div className="px-6 py-2 text-sm text-[#667781] dark:text-wa-d-sub">{info.members.length} members</div>
        {info.members.map(m=><div key={m.id} className="flex items-center gap-4 px-6 py-2"><div className="relative"><Avatar name={m.name} size={44}/>{(users.find(u=>u.id===m.id)||m).online&&<span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-[#25d366] border-2 border-white dark:border-wa-d-panel"/>}</div>
          <div className="flex-1 min-w-0"><div className="truncate">{m.id===user.id?'You':m.name}</div><div className="text-sm text-[#667781] dark:text-wa-d-sub truncate">{m.about}</div></div>
          {(m.role==='admin'||m.role==='manager')&&<span className="text-xs px-2 py-0.5 rounded border border-wa/50 text-wa capitalize">{m.role==='admin'?'Admin':'Manager'}</span>}</div>)}</div>}
      <div className="bg-white dark:bg-wa-d-panel mt-2 py-1 mb-4">
        {!isDm&&mgr&&<Row icon="edit" onClick={()=>setEdit(true)}>Edit name & description</Row>}
        <Row icon="trash" danger onClick={()=>{if(confirm('Clear all messages in this chat for you?'))clearChat()}}>Clear chat</Row>
        {!isDm&&user.role==='admin'&&<Row icon="trash" danger onClick={del}>Delete {chat.kind==='community'?'community':'group'}</Row>}</div>
    </div>}
    {edit&&<EditSection s={chat} onClose={()=>setEdit(false)} done={()=>{setEdit(false);reload()}}/>}
  </aside>}

function EditSection({s,onClose,done}){const [name,setName]=useState(s.name),[d,setD]=useState(s.descr||'');
  return <Modal title="Edit details" onClose={onClose}><form onSubmit={async e=>{e.preventDefault();await api('/sections/'+s.id,'PATCH',{name,descr:d});done()}} className="space-y-3">
    <input className={inp} value={name} onChange={e=>setName(e.target.value)} required autoFocus/><textarea className={inp} rows={3} placeholder="Description" value={d} onChange={e=>setD(e.target.value)}/><button className={btn+' w-full'}>Save</button></form></Modal>}

/* ---------- new chat / group / community ---------- */
export function NewChat({users,user,chats,onClose,onDm,onGroup,onCommunity}){const [q,setQ]=useState(''),mgr=user.role==='admin'||user.role==='manager';
  const list=users.filter(u=>u.id!==user.id&&u.name.toLowerCase().includes(q.toLowerCase()));
  return <Modal title="New chat" onClose={onClose}><div className="flex items-center gap-3 bg-[#f0f2f5] dark:bg-wa-d-in rounded-lg px-3 h-9 mb-2"><I n="search" className="h-[18px] w-[18px] opacity-60"/><input autoFocus value={q} onChange={e=>setQ(e.target.value)} placeholder="Search name" className="flex-1 bg-transparent outline-none text-sm"/></div>
    {!q&&mgr&&<button onClick={onGroup} className="w-full flex items-center gap-3 py-2.5 hover:bg-black/5 dark:hover:bg-white/5 rounded-lg px-1"><span className="h-11 w-11 rounded-full bg-wa text-white flex items-center justify-center"><I n="groupadd"/></span>New group</button>}
    {!q&&user.role==='admin'&&<button onClick={onCommunity} className="w-full flex items-center gap-3 py-2.5 hover:bg-black/5 dark:hover:bg-white/5 rounded-lg px-1"><span className="h-11 w-11 rounded-[28%] bg-wa text-white flex items-center justify-center"><I n="people"/></span>New community</button>}
    <div className="text-xs text-wa font-medium uppercase tracking-wide mt-3 mb-1 px-1">Contacts on BMF HUB</div>
    {list.map(u=><button key={u.id} onClick={()=>onDm(u.id)} className="w-full flex items-center gap-3 py-2 hover:bg-black/5 dark:hover:bg-white/5 rounded-lg px-1 text-left"><div className="relative"><Avatar name={u.name} size={44}/>{u.online&&<span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-[#25d366] border-2 border-white dark:border-wa-d-head"/>}</div>
      <div className="min-w-0"><div className="truncate">{u.name}</div><div className="text-sm opacity-60 truncate">{u.about}</div></div></button>)}
    {!list.length&&<p className="text-sm opacity-60 py-4 text-center">No contacts found</p>}</Modal>}

export function NewGroup({chats,user,parent,community,onClose,done}){const [name,setName]=useState(''),[pid,setPid]=useState(parent||''),[d,setD]=useState(''),[dept,setDept]=useState(''),[err,setErr]=useState('');
  const go=async e=>{e.preventDefault();try{const r=await api('/sections','POST',{name,descr:d,parent_id:community?undefined:pid||undefined,kind:community?'community':'group',dept});done(r.id)}catch(x){setErr(x.message)}};
  return <Modal title={community?'New community':'New group'} onClose={onClose}><form onSubmit={go} className="space-y-3">
    <input className={inp} placeholder={community?'Community name':'Group name'} value={name} onChange={e=>setName(e.target.value)} required autoFocus/>
    <textarea className={inp} rows={2} placeholder="Description (optional)" value={d} onChange={e=>setD(e.target.value)}/>
    {!community&&<select className={inp} value={pid} onChange={e=>setPid(e.target.value)}><option value="">Not in a community</option>{chats.filter(c=>c.kind==='community').map(c=><option key={c.id} value={c.id}>Inside {c.name}</option>)}</select>}
    {!community&&user.role==='admin'&&<select className={inp} value={dept} onChange={e=>setDept(e.target.value)}><option value="">Visible to everyone</option><option value="hr">Private — HR only</option><option value="finance">Private — Finance only</option></select>}
    {community&&<p className="text-xs opacity-60">A General Chat group is added automatically. You can add Content & Social Media, Finance, Website Updates and more afterwards.</p>}
    {err&&<p className="text-sm text-red-500">{err}</p>}<button className={btn+' w-full'}>Create</button></form></Modal>}

/* ---------- forward ---------- */
export function Forward({m,chats,user,onClose,toast}){const [sel,setSel]=useState([]),[q,setQ]=useState('');
  const mgr=user.role==='admin'||user.role==='manager',list=chats.filter(c=>(!c.announce||mgr)&&chatName(c,chats).toLowerCase().includes(q.toLowerCase()));
  const go=async()=>{try{await api(`/messages/${m.id}/forward`,'POST',{section_ids:sel});toast('Message forwarded');onClose()}catch(e){toast(e.message)}};
  return <Modal title="Forward message to" onClose={onClose}><input className={inp+' mb-2'} placeholder="Search" value={q} onChange={e=>setQ(e.target.value)}/>
    <div className="max-h-[50vh] overflow-auto">{list.map(c=><label key={c.id} className="flex items-center gap-3 py-2 px-1 hover:bg-black/5 dark:hover:bg-white/5 rounded cursor-pointer"><input type="checkbox" className="h-4 w-4 accent-[#00a884]" checked={sel.includes(c.id)} onChange={e=>setSel(e.target.checked?[...sel,c.id]:sel.filter(x=>x!==c.id))}/><ChatAvatar c={c} size={40}/><span className="truncate">{chatName(c,chats)}</span></label>)}</div>
    <button disabled={!sel.length} className={btn+' w-full mt-3'} onClick={go}>Send{sel.length?` to ${sel.length} chat${sel.length>1?'s':''}`:''}</button></Modal>}

/* ---------- settings & admin ---------- */
export function Settings({user,setUser,dark,setDark,sound,setSound,onClose,logout,toast}){
  const [name,setName]=useState(user.name),[about,setAbout]=useState(user.about||''),[old,setOld]=useState(''),[pw,setPw]=useState(''),[perm,setPerm]=useState(typeof Notification!=='undefined'?Notification.permission:'denied');
  const save=async()=>{try{setUser(await api('/me','PATCH',{name,about}));toast('Profile updated')}catch(e){toast(e.message)}};
  const chpw=async()=>{try{await api('/me/password','POST',{old,password:pw});setOld('');setPw('');toast('Password changed')}catch(e){toast(e.message)}};
  return <Modal title="Settings" onClose={onClose}>
    <div className="flex flex-col items-center mb-4"><Avatar name={user.name} size={90}/><div className="text-xs opacity-60 mt-2 capitalize">{user.role}{user.dept?` · ${user.dept}`:''} · {user.email}</div></div>
    <label className="text-xs text-wa font-medium">Your name</label><input className={inp+' mb-3'} value={name} onChange={e=>setName(e.target.value)}/>
    <label className="text-xs text-wa font-medium">About</label><input className={inp+' mb-3'} value={about} maxLength={140} onChange={e=>setAbout(e.target.value)}/><button className={btn+' w-full mb-5'} onClick={save}>Save profile</button>
    <div className="space-y-1 mb-5">
      <div className="flex items-center justify-between py-2"><span className="flex items-center gap-3"><I n={dark?'sun':'moon'} className="h-5 w-5 opacity-70"/>Dark theme</span><Switch on={dark} onClick={()=>setDark(!dark)}/></div>
      <div className="flex items-center justify-between py-2"><span className="flex items-center gap-3"><I n="bell" className="h-5 w-5 opacity-70"/>Notification sound</span><Switch on={sound} onClick={()=>setSound(!sound)}/></div>
      {perm!=='granted'&&typeof Notification!=='undefined'&&<button className="text-sm text-wa font-medium py-2" onClick={()=>Notification.requestPermission().then(setPerm)}>Enable desktop notifications</button>}</div>
    <div className="text-xs text-wa font-medium mb-1">Change password</div><div className="grid grid-cols-2 gap-2 mb-2"><input className={inp} type="password" placeholder="Current" value={old} onChange={e=>setOld(e.target.value)}/><input className={inp} type="password" placeholder="New (6+)" value={pw} onChange={e=>setPw(e.target.value)}/></div>
    <button className="text-sm text-wa font-medium mb-4" onClick={chpw} disabled={!old||!pw}>Update password</button>
    <button className="w-full flex items-center gap-3 py-2.5 text-red-500" onClick={logout}><I n="logout" className="h-5 w-5"/>Log out</button></Modal>}

export function Users({onClose,users,reload}){const [f,setF]=useState({name:'',email:'',password:'',role:'member',dept:''}),[err,setErr]=useState('');const set=k=>e=>setF({...f,[k]:e.target.value});
  const add=async e=>{e.preventDefault();try{await api('/users','POST',f);setF({name:'',email:'',password:'',role:'member',dept:''});setErr('');reload()}catch(x){setErr(x.message)}};
  return <Modal title="Team members" onClose={onClose} wide>
    <div className="space-y-1 mb-5 max-h-52 overflow-auto">{users.map(u=><div key={u.id} className="flex items-center gap-3 py-1.5"><Avatar name={u.name} size={36}/><div className="flex-1 min-w-0"><div className="text-sm font-medium truncate">{u.name}</div><div className="text-xs opacity-60 truncate">{u.email}</div></div>
      <span className="text-xs px-2 py-0.5 rounded-full bg-wa/15 text-wa-dark dark:text-wa">{u.role}{u.dept?` · ${u.dept}`:''}</span></div>)}</div>
    <form onSubmit={add} className="grid grid-cols-2 gap-2 border-t border-black/10 dark:border-wa-d-line pt-4">
      <input className={inp} placeholder="Full name" value={f.name} onChange={set('name')} required/><input className={inp} type="email" placeholder="Email" value={f.email} onChange={set('email')} required/>
      <input className={inp} type="password" placeholder="Password" value={f.password} onChange={set('password')} required minLength={6}/>
      <select className={inp} value={f.role} onChange={set('role')}><option value="member">Member</option><option value="manager">Manager</option><option value="admin">Admin</option></select>
      <select className={inp+' col-span-2'} value={f.dept} onChange={set('dept')}><option value="">No department</option><option value="hr">HR (can see HR groups)</option><option value="finance">Finance (can see every Finance group)</option></select>
      {err&&<p className="col-span-2 text-sm text-red-500">{err}</p>}<button className={btn+' col-span-2'}>Add teammate</button></form></Modal>}
