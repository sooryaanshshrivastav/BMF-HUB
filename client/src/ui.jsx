import React,{useState,useEffect,useRef,useMemo} from 'react';
import {I} from './Icon.jsx';
import {colorOf,ini,URL_RE,urlInfo,EMOJI} from './lib.js';

export const inp='w-full rounded-lg border border-gray-300 dark:border-wa-d-line bg-white dark:bg-wa-d-bg px-3 py-2 text-sm outline-none focus:border-wa';
export const btn='rounded-full bg-wa hover:bg-wa-dark text-white px-5 py-2 text-sm font-medium transition disabled:opacity-50';
export const ibtn='h-10 w-10 rounded-full flex items-center justify-center text-[#54656f] dark:text-wa-d-sub hover:bg-black/5 dark:hover:bg-white/10 transition shrink-0';

export const Avatar=({name,size=40,src})=>src?<img src={src} style={{width:size,height:size}} className="rounded-full object-cover shrink-0"/>:
  <div style={{width:size,height:size,background:colorOf(name),fontSize:size/2.6}} className="rounded-full flex items-center justify-center text-white font-medium shrink-0 select-none">{ini(name)}</div>;

/* avatar for a chat row: DM → person, community → squircle logo, sub-group → emoji icon, else initials */
export function ChatAvatar({c,size=49}){
  const [bad,setBad]=useState(false);
  useEffect(()=>{setBad(false)},[c.slug]);
  if(c.kind==='dm')return <Avatar name={c.name} size={size}/>;
  if(c.kind==='community')return <div style={{width:size,height:size,fontSize:size/2.6}} className="rounded-[28%] overflow-hidden shrink-0 bg-white flex items-center justify-center text-white font-medium select-none border border-black/5">
    {!bad?<img src={`/communities/${c.slug}.png`} onError={()=>setBad(true)} className="h-full w-full object-contain"/>:<div className="h-full w-full flex items-center justify-center" style={{background:`linear-gradient(135deg,#00a884,#075e54)`}}>{ini(c.name)}</div>}</div>;
  if(c.icon)return <div style={{width:size,height:size,fontSize:size/2.1,background:colorOf(c.name)+'33'}} className="rounded-full flex items-center justify-center shrink-0 select-none">{c.icon}</div>;
  return <Avatar name={c.name} size={size}/>;
}

export const Ticks=({s,className=''})=>s?<span className={`inline-flex ${s==='read'?'text-wa-tick':'text-[#667781] dark:text-wa-d-sub'} ${className}`}><I n={s==='sent'?'check':'checkall'} className="h-[15px] w-[15px]"/></span>:null;

export const Modal=({title,onClose,children,wide,noPad})=><div className="fixed inset-0 z-50 bg-black/50 flex items-end md:items-center justify-center md:p-4" onClick={onClose}>
  <div onClick={e=>e.stopPropagation()} className={`pop bg-white dark:bg-wa-d-head text-gray-900 dark:text-wa-d-text w-full ${wide?'max-w-2xl':'max-w-md'} rounded-t-2xl md:rounded-2xl ${noPad?'':'p-5'} max-h-[90vh] overflow-auto safe-b shadow-2xl`}>
    {title&&<div className={`flex items-center justify-between mb-4 ${noPad?'p-5 pb-0':''}`}><h3 className="text-lg font-medium">{title}</h3><button onClick={onClose} className="opacity-60 hover:opacity-100"><I n="close"/></button></div>}{children}</div></div>;

export const Dropdown=({onClose,children,className='right-2 top-12'})=><><div className="fixed inset-0 z-30" onClick={onClose}/>
  <div className={`pop absolute ${className} z-40 w-56 bg-white dark:bg-wa-d-head rounded-lg shadow-xl py-2 text-[14.5px] text-gray-900 dark:text-wa-d-text`}>{children}</div></>;
export const DItem=({children,onClick,danger,icon})=><button onClick={onClick} className={`w-full text-left px-5 py-2.5 hover:bg-black/5 dark:hover:bg-white/10 flex items-center gap-3 ${danger?'text-red-500':''}`}>{icon&&<I n={icon} className="h-5 w-5 opacity-70"/>}{children}</button>;

export function Linkified({text,names=[]}){
  const re=useMemo(()=>names.length?new RegExp(`(https?:\\/\\/[^\\s<>"')]+)|(@(?:${names.map(n=>n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).sort((a,b)=>b.length-a.length).join('|')}))`,'g'):/(https?:\/\/[^\s<>"')]+)/g,[names.join('|')]);
  const out=[];let last=0;for(const m of text.matchAll(re)){out.push(text.slice(last,m.index));
    out.push(m[1]?<a key={m.index} href={m[1]} target="_blank" rel="noreferrer" className="text-[#027eb5] dark:text-[#53bdeb] hover:underline break-all">{m[1]}</a>:<span key={m.index} className="text-[#027eb5] dark:text-[#53bdeb] font-medium">{m[0]}</span>);last=m.index+m[0].length}
  out.push(text.slice(last));return <>{out}</>}
export const LinkCard=({url})=>{const i=urlInfo(url);return <a href={url} target="_blank" rel="noreferrer" className="flex items-center gap-3 mt-1 mb-1 rounded-md bg-black/5 dark:bg-black/20 border-l-4 border-wa p-2 hover:bg-black/10">
  <div className="h-10 w-10 rounded-md bg-wa/15 text-wa flex items-center justify-center text-lg font-bold uppercase">{i.host[0]}</div>
  <div className="min-w-0"><div className="text-sm font-medium truncate">{i.host}</div><div className="text-xs opacity-60 truncate">{i.path||url}</div></div></a>};

export function EmojiPicker({onPick,className=''}){const cats=Object.keys(EMOJI),[c,setC]=useState(cats[0]);
  return <div className={`pop bg-white dark:bg-wa-d-head rounded-xl shadow-xl border border-black/5 dark:border-wa-d-line w-[min(340px,92vw)] ${className}`}>
    <div className="flex border-b border-black/5 dark:border-wa-d-line">{cats.map(k=><button key={k} onClick={()=>setC(k)} className={`flex-1 py-2 text-xs ${c===k?'text-wa border-b-2 border-wa font-medium':'opacity-60'}`}>{k}</button>)}</div>
    <div className="grid grid-cols-8 gap-0.5 p-2 h-52 overflow-y-auto content-start">{EMOJI[c].map(e=><button key={e} onClick={()=>onPick(e)} className="h-9 w-9 text-[22px] rounded hover:bg-black/5 dark:hover:bg-white/10">{e}</button>)}</div></div>}

export const Empty=({icon='chat',children})=><div className="flex flex-col items-center justify-center text-center py-16 px-8 opacity-60"><I n={icon} className="h-12 w-12 mb-3"/><div className="text-sm max-w-xs">{children}</div></div>;
export const Badge=({n,muted})=>n>0?<span className={`min-w-[20px] h-5 px-1.5 rounded-full text-white text-xs font-medium flex items-center justify-center ${muted?'bg-[#8696a0]':'bg-[#25d366] !text-[#111b21]'}`}>{n>99?'99+':n}</span>:null;
