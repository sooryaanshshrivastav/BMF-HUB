import React,{useState,useEffect,useMemo} from 'react';
import {I} from './Icon.jsx';
import {api,dayLabel} from './lib.js';
import {Badge,Empty,ibtn,inp,btn} from './ui.jsx';

const ITEMS=[
  {id:'todo',icon:'checklist',title:'To Do List',sub:'Your private personal checklist',accent:'bg-emerald-600'},
  {id:'notes',icon:'note',title:'Notes',sub:'Private personal notes & drafts',accent:'bg-amber-600'},
  {id:'assigned',icon:'assigned',title:'Tasks Assigned',sub:'All group & chat tasks assigned to you',accent:'bg-sky-600'},
];

const NEXT={todo:'progress',progress:'done',done:'todo'};
const LAB={todo:'To Do',progress:'In Progress',done:'Done'};
const CHIP={
  todo:'bg-gray-200 text-gray-800 dark:bg-gray-600 dark:text-gray-100',
  progress:'bg-amber-200 text-amber-900',
  done:'bg-green-200 text-green-900',
};
const PRI_BADGE={
  high:'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
  normal:'bg-black/5 text-[#54656f] dark:bg-white/10 dark:text-wa-d-sub',
  low:'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300',
};

export function PersonalFolderRow({counts,onClick}){
  const badge=counts.todos+counts.assigned;
  return <div onClick={onClick} role="button" tabIndex={0} onKeyDown={e=>(e.key==='Enter'||e.key===' ')&&onClick()}
    className="flex items-center gap-3 px-3 cursor-pointer hover:bg-[#f5f6f6] dark:hover:bg-wa-d-head">
    <div className="py-[10px]">
      <div className="h-[49px] w-[49px] rounded-[28%] bg-gradient-to-br from-[#00a884] to-[#075e54] text-white flex items-center justify-center shrink-0 shadow-sm">
        <I n="myspace" className="h-7 w-7"/>
      </div>
    </div>
    <div className="flex-1 min-w-0 border-b border-[#e9edef] dark:border-wa-d-line py-[11px]">
      <div className="flex items-center justify-between gap-2">
        <div className="text-[16.5px] font-medium truncate flex items-center gap-1.5">
          <span>My Space</span>
          <I n="lock" className="h-3.5 w-3.5 opacity-50 shrink-0"/>
        </div>
        <span className="text-[11px] px-2 py-0.5 rounded-full bg-wa/15 text-wa-dark dark:text-wa font-medium shrink-0">Private</span>
      </div>
      <div className="flex items-center justify-between gap-2 mt-0.5">
        <div className="text-[13.5px] truncate text-[#667781] dark:text-wa-d-sub">
          To Do ({counts.todos}) · Notes ({counts.notes}) · Assigned ({counts.assigned})
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <Badge n={badge}/>
          <I n="chev" className="h-5 w-5 -rotate-90 text-[#8696a0]"/>
        </div>
      </div>
    </div>
  </div>;
}

export function PersonalNavList({activeTab,onSelect,counts,onBack}){
  return <div className="flex-1 overflow-y-auto slide">
    {onBack&&<button type="button" onClick={onBack} className="flex items-center gap-4 px-4 h-12 w-full text-left text-wa-dark dark:text-wa font-medium border-b border-[#e9edef] dark:border-wa-d-line">
      <I n="back" className="h-5 w-5"/>All chats
    </button>}
    <div className="px-4 py-3 bg-[#f7f8fa] dark:bg-wa-d-head/60 border-b border-[#e9edef] dark:border-wa-d-line flex items-center gap-2 text-xs text-[#667781] dark:text-wa-d-sub">
      <I n="lock" className="h-3.5 w-3.5 text-wa shrink-0"/>
      <span>Private to your account — only you can see your To Do List, Notes &amp; Tasks Assigned.</span>
    </div>
    <div className="divide-y divide-[#e9edef] dark:divide-wa-d-line">
      {ITEMS.map(it=>{
        const count=it.id==='todo'?counts.todos:it.id==='notes'?counts.notes:counts.assigned;
        const selected=activeTab===it.id;
        return <button type="button" key={it.id} onClick={()=>onSelect(it.id)}
          className={`w-full flex items-center gap-3.5 px-4 py-3.5 text-left transition hover:bg-[#f5f6f6] dark:hover:bg-wa-d-head ${selected?'bg-[#f0f2f5] dark:bg-wa-d-hover':''}`}>
          <span className={`h-11 w-11 rounded-[28%] ${it.accent} text-white flex items-center justify-center shrink-0`}>
            <I n={it.icon} className="h-5 w-5"/>
          </span>
          <span className="flex-1 min-w-0">
            <span className="block text-[16px] font-medium truncate text-[#111b21] dark:text-wa-d-text">{it.title}</span>
            <span className="block text-[13px] truncate text-[#667781] dark:text-wa-d-sub">{it.sub}</span>
          </span>
          <span className="shrink-0 flex items-center gap-1.5">
            {count>0&&<span className={`min-w-[22px] h-5 px-1.5 rounded-full text-xs font-medium flex items-center justify-center ${it.id==='notes'?'bg-black/10 dark:bg-white/10 text-[#54656f] dark:text-wa-d-sub':'bg-[#25d366] text-[#111b21]'}`}>{count}</span>}
            <I n="chev" className="h-5 w-5 -rotate-90 text-[#8696a0]"/>
          </span>
        </button>;
      })}
    </div>
  </div>;
}

function TodoPanel({todos,reload,toast}){
  const [title,setTitle]=useState('');
  const [due,setDue]=useState('');
  const [priority,setPriority]=useState('normal');
  const [filter,setFilter]=useState('open');
  const [editId,setEditId]=useState(null);
  const [editTitle,setEditTitle]=useState('');
  const [busy,setBusy]=useState(false);
  const [err,setErr]=useState('');
  const today=new Date().toISOString().slice(0,10);

  const add=async e=>{
    e.preventDefault();
    if(!title.trim()){setErr('Please enter a to-do item.');return}
    setErr('');setBusy(true);
    try{
      await api('/personal/todos','POST',{title:title.trim(),due,priority});
      setTitle('');setDue('');setPriority('normal');
      await reload();
    }catch(x){setErr(x.message)}
    setBusy(false);
  };

  const toggle=async t=>{
    try{await api('/personal/todos/'+t.id,'PATCH',{done:!t.done});await reload()}
    catch(x){toast(x.message)}
  };

  const saveEdit=async e=>{
    e.preventDefault();
    if(!editTitle.trim())return;
    try{await api('/personal/todos/'+editId,'PATCH',{title:editTitle.trim()});setEditId(null);await reload()}
    catch(x){toast(x.message)}
  };

  const remove=async id=>{
    try{await api('/personal/todos/'+id,'DELETE');await reload()}
    catch(x){toast(x.message)}
  };

  const shown=useMemo(()=>todos.filter(t=>filter==='all'||(filter==='open'?!t.done:!!t.done)),[todos,filter]);
  const openCount=todos.filter(t=>!t.done).length;
  const doneCount=todos.length-openCount;

  return <div className="flex-1 overflow-y-auto p-4 md:p-6 max-w-3xl w-full mx-auto space-y-5">
    <form onSubmit={add} aria-labelledby="todo-form-heading" className="bg-white dark:bg-wa-d-panel rounded-2xl p-4 shadow-sm border border-black/5 dark:border-wa-d-line space-y-3">
      <div id="todo-form-heading" className="text-sm font-medium text-[#111b21] dark:text-wa-d-text">Add private to-do</div>
      <div className="space-y-1">
        <label htmlFor="todo-title" className="block text-xs font-medium text-[#54656f] dark:text-wa-d-sub">Task</label>
        <input id="todo-title" name="title" className={inp} placeholder="What do you want to get done?" value={title}
          onChange={e=>{setTitle(e.target.value);if(err)setErr('')}} aria-invalid={!!err} aria-describedby={err?'todo-err':undefined}/>
        {err&&<p id="todo-err" role="status" className="text-xs text-red-500">{err}</p>}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
        <div>
          <label htmlFor="todo-priority" className="block text-xs font-medium text-[#54656f] dark:text-wa-d-sub mb-1">Priority</label>
          <select id="todo-priority" name="priority" className={inp} value={priority} onChange={e=>setPriority(e.target.value)}>
            <option value="high">High</option>
            <option value="normal">Normal</option>
            <option value="low">Low</option>
          </select>
        </div>
        <div>
          <label htmlFor="todo-due" className="block text-xs font-medium text-[#54656f] dark:text-wa-d-sub mb-1">Due date (optional)</label>
          <input id="todo-due" name="due" type="date" className={inp} value={due} onChange={e=>setDue(e.target.value)}/>
        </div>
        <button type="submit" className={btn+' h-[38px]'} disabled={busy}>{busy?'Adding…':'Add to-do'}</button>
      </div>
    </form>

    <div className="flex items-center justify-between gap-2 flex-wrap">
      <div className="flex gap-2">
        {[['open',`Open (${openCount})`],['done',`Completed (${doneCount})`],['all',`All (${todos.length})`]].map(([k,l])=>
          <button type="button" key={k} onClick={()=>setFilter(k)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium transition ${filter===k?'bg-[#d9fdd3] dark:bg-[#103529] text-[#008069] dark:text-wa':'bg-white dark:bg-wa-d-panel text-[#54656f] dark:text-wa-d-sub border border-black/5 dark:border-wa-d-line'}`}>
            {l}
          </button>)}
      </div>
    </div>

    {!shown.length?<Empty icon="checklist">{filter==='done'?'No completed to-dos yet.':'Your personal To Do List is clear.'}</Empty>:
    <div className="space-y-2">
      {shown.map(t=>{
        const overdue=t.due&&t.due<today&&!t.done;
        return <div key={t.id} className="flex items-center gap-3 p-3.5 rounded-xl bg-white dark:bg-wa-d-panel border border-black/5 dark:border-wa-d-line shadow-sm">
          <input id={`todo-cb-${t.id}`} type="checkbox" checked={!!t.done} onChange={()=>toggle(t)}
            className="h-5 w-5 rounded accent-[#00a884] cursor-pointer shrink-0"/>
          {editId===t.id?
            <form onSubmit={saveEdit} className="flex-1 flex gap-2">
              <input className={inp} value={editTitle} onChange={e=>setEditTitle(e.target.value)} autoFocus/>
              <button type="submit" className={btn}>Save</button>
              <button type="button" onClick={()=>setEditId(null)} className="px-3 text-sm opacity-70">Cancel</button>
            </form>:
            <label htmlFor={`todo-cb-${t.id}`} className="flex-1 min-w-0 cursor-pointer">
              <div className={`font-medium break-words ${t.done?'line-through opacity-50':''}`}>{t.title}</div>
              <div className="flex items-center gap-2 mt-1 flex-wrap text-xs">
                <span className={`px-2 py-0.5 rounded-full capitalize font-medium ${PRI_BADGE[t.priority]||PRI_BADGE.normal}`}>{t.priority}</span>
                {t.due&&<span className={overdue?'text-red-500 font-medium':'opacity-60'}>📅 {t.due}{overdue?' · Overdue':''}</span>}
              </div>
            </label>}
          {editId!==t.id&&<div className="flex items-center gap-1 shrink-0">
            <button type="button" title="Edit" onClick={()=>{setEditId(t.id);setEditTitle(t.title)}} className="h-8 w-8 rounded-full hover:bg-black/5 dark:hover:bg-white/10 opacity-65 flex items-center justify-center">
              <I n="edit" className="h-4 w-4"/>
            </button>
            <button type="button" title="Delete" onClick={()=>remove(t.id)} className="h-8 w-8 rounded-full hover:bg-black/5 dark:hover:bg-white/10 opacity-65 hover:text-red-500 flex items-center justify-center">
              <I n="trash" className="h-4 w-4"/>
            </button>
          </div>}
        </div>;
      })}
    </div>}
  </div>;
}

function NotesPanel({notes,reload,toast}){
  const [title,setTitle]=useState('');
  const [body,setBody]=useState('');
  const [pinned,setPinned]=useState(false);
  const [editId,setEditId]=useState(null);
  const [q,setQ]=useState('');
  const [busy,setBusy]=useState(false);
  const [err,setErr]=useState('');

  const resetForm=()=>{setTitle('');setBody('');setPinned(false);setEditId(null);setErr('')};

  const save=async e=>{
    e.preventDefault();
    if(!title.trim()&&!body.trim()){setErr('Add a note title or text.');return}
    setErr('');setBusy(true);
    try{
      if(editId)await api('/personal/notes/'+editId,'PATCH',{title:title.trim(),body,pinned});
      else await api('/personal/notes','POST',{title:title.trim(),body,pinned});
      resetForm();
      await reload();
      toast(editId?'Note updated':'Note saved');
    }catch(x){setErr(x.message)}
    setBusy(false);
  };

  const startEdit=n=>{setEditId(n.id);setTitle(n.title==='Untitled note'?'':n.title);setBody(n.body||'');setPinned(!!n.pinned);setErr('')};
  const togglePin=async n=>{try{await api('/personal/notes/'+n.id,'PATCH',{pinned:!n.pinned});await reload()}catch(x){toast(x.message)}};
  const remove=async id=>{if(!confirm('Delete this note?'))return;try{await api('/personal/notes/'+id,'DELETE');if(editId===id)resetForm();await reload()}catch(x){toast(x.message)}};

  const shown=useMemo(()=>{
    const s=q.trim().toLowerCase();
    return s?notes.filter(n=>(n.title||'').toLowerCase().includes(s)||(n.body||'').toLowerCase().includes(s)):notes;
  },[notes,q]);

  return <div className="flex-1 overflow-y-auto p-4 md:p-6 max-w-4xl w-full mx-auto space-y-5">
    <form onSubmit={save} aria-labelledby="note-form-heading" className="bg-white dark:bg-wa-d-panel rounded-2xl p-4 shadow-sm border border-black/5 dark:border-wa-d-line space-y-3">
      <div className="flex items-center justify-between">
        <div id="note-form-heading" className="text-sm font-medium text-[#111b21] dark:text-wa-d-text">{editId?'Edit private note':'New private note'}</div>
        {editId&&<button type="button" onClick={resetForm} className="text-xs text-wa font-medium">Cancel edit</button>}
      </div>
      <div>
        <label htmlFor="note-title" className="block text-xs font-medium text-[#54656f] dark:text-wa-d-sub mb-1">Title</label>
        <input id="note-title" name="title" className={inp} placeholder="Note title (optional)" value={title} onChange={e=>{setTitle(e.target.value);if(err)setErr('')}}/>
      </div>
      <div>
        <label htmlFor="note-body" className="block text-xs font-medium text-[#54656f] dark:text-wa-d-sub mb-1">Note</label>
        <textarea id="note-body" name="body" rows={3} className={inp} placeholder="Write private notes, meeting points, or reminders…" value={body}
          onChange={e=>{setBody(e.target.value);if(err)setErr('')}} aria-invalid={!!err} aria-describedby={err?'note-err':undefined}/>
        {err&&<p id="note-err" role="status" className="text-xs text-red-500 mt-1">{err}</p>}
      </div>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <label htmlFor="note-pin" className="flex items-center gap-2 text-sm cursor-pointer">
          <input id="note-pin" type="checkbox" checked={pinned} onChange={e=>setPinned(e.target.checked)} className="h-4 w-4 accent-[#00a884]"/>
          <span>Pin note to top</span>
        </label>
        <button type="submit" className={btn} disabled={busy}>{busy?'Saving…':editId?'Save note':'Add note'}</button>
      </div>
    </form>

    {notes.length>0&&<search className="block">
      <div className="flex items-center gap-2 bg-white dark:bg-wa-d-panel border border-black/5 dark:border-wa-d-line rounded-xl px-3 h-10">
        <I n="search" className="h-4 w-4 opacity-50"/>
        <label htmlFor="note-search" className="sr-only">Search notes</label>
        <input id="note-search" type="search" value={q} onChange={e=>setQ(e.target.value)} placeholder="Search your private notes" className="flex-1 bg-transparent outline-none text-sm"/>
      </div>
    </search>}

    {!shown.length?<Empty icon="note">{q?'No matching notes found.':'No private notes yet. Write one above!'}</Empty>:
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
      {shown.map(n=><article key={n.id} className={`rounded-2xl p-4 bg-white dark:bg-wa-d-panel border shadow-sm flex flex-col gap-2 ${n.pinned?'border-wa/50':'border-black/5 dark:border-wa-d-line'}`}>
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-[15px] text-[#111b21] dark:text-wa-d-text break-words">{n.title||'Untitled note'}</h3>
          <div className="flex items-center gap-0.5 shrink-0">
            <button type="button" title={n.pinned?'Unpin':'Pin'} onClick={()=>togglePin(n)}
              className={`h-7 w-7 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 ${n.pinned?'text-wa':'opacity-50'}`}>
              <I n="pin" className="h-4 w-4"/>
            </button>
            <button type="button" title="Copy" onClick={()=>{navigator.clipboard&&navigator.clipboard.writeText((n.title?n.title+'\n':'')+n.body);toast('Copied note')}}
              className="h-7 w-7 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 opacity-60">
              <I n="copy" className="h-4 w-4"/>
            </button>
            <button type="button" title="Edit" onClick={()=>startEdit(n)}
              className="h-7 w-7 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 opacity-60">
              <I n="edit" className="h-4 w-4"/>
            </button>
            <button type="button" title="Delete" onClick={()=>remove(n.id)}
              className="h-7 w-7 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 opacity-60 hover:text-red-500">
              <I n="trash" className="h-4 w-4"/>
            </button>
          </div>
        </div>
        {n.body&&<p className="text-sm text-[#41525d] dark:text-wa-d-sub whitespace-pre-wrap break-words flex-1">{n.body}</p>}
        <div className="text-[11px] opacity-55 pt-1 border-t border-black/5 dark:border-white/5">
          {n.pinned?'Pinned · ':''}Updated {dayLabel(n.updated||n.created)}
        </div>
      </article>)}
    </div>}
  </div>;
}

function AssignedTasksPanel({tasks,reload,goto,openChat,toast}){
  const [filter,setFilter]=useState('open');
  const [q,setQ]=useState('');
  const today=new Date().toISOString().slice(0,10);

  const cycleStatus=async t=>{
    try{await api('/tasks/'+t.id,'PATCH',{status:NEXT[t.status]});await reload()}
    catch(x){toast(x.message)}
  };

  const counts=useMemo(()=>({
    open:tasks.filter(t=>t.status!=='done').length,
    todo:tasks.filter(t=>t.status==='todo').length,
    progress:tasks.filter(t=>t.status==='progress').length,
    done:tasks.filter(t=>t.status==='done').length,
  }),[tasks]);

  const shown=useMemo(()=>{
    const s=q.trim().toLowerCase();
    return tasks.filter(t=>{
      const okF=filter==='all'||(filter==='open'?t.status!=='done':t.status===filter);
      if(!okF)return false;
      if(!s)return true;
      return (t.title||'').toLowerCase().includes(s)||(t.section||'').toLowerCase().includes(s)||(t.community||'').toLowerCase().includes(s)||(t.assigned_by||'').toLowerCase().includes(s);
    });
  },[tasks,filter,q]);

  return <div className="flex-1 overflow-y-auto p-4 md:p-6 max-w-3xl w-full mx-auto space-y-4">
    <div className="bg-white dark:bg-wa-d-panel rounded-2xl p-4 border border-black/5 dark:border-wa-d-line shadow-sm flex items-center justify-between gap-4 flex-wrap">
      <div>
        <div className="text-sm font-medium text-[#111b21] dark:text-wa-d-text">Automatically extracted tasks assigned to you</div>
        <div className="text-xs text-[#667781] dark:text-wa-d-sub mt-0.5">Synced from all groups, communities, and chats you are part of.</div>
      </div>
      <div className="flex items-center gap-2 text-xs">
        <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 font-medium">{counts.progress} In Progress</span>
        <span className="px-2.5 py-1 rounded-full bg-gray-100 text-gray-800 dark:bg-white/10 dark:text-wa-d-text font-medium">{counts.todo} To Do</span>
        <span className="px-2.5 py-1 rounded-full bg-green-100 text-green-900 font-medium">{counts.done} Done</span>
      </div>
    </div>

    <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center justify-between">
      <div className="flex gap-1.5 overflow-x-auto no-sb">
        {[['open',`Open (${counts.open})`],['todo','To Do'],['progress','In Progress'],['done','Done'],['all','All']].map(([k,l])=>
          <button type="button" key={k} onClick={()=>setFilter(k)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition ${filter===k?'bg-[#d9fdd3] dark:bg-[#103529] text-[#008069] dark:text-wa':'bg-white dark:bg-wa-d-panel text-[#54656f] dark:text-wa-d-sub border border-black/5 dark:border-wa-d-line'}`}>
            {l}
          </button>)}
      </div>
      <search className="sm:w-64">
        <div className="flex items-center gap-2 bg-white dark:bg-wa-d-panel border border-black/5 dark:border-wa-d-line rounded-xl px-3 h-9">
          <I n="search" className="h-4 w-4 opacity-50"/>
          <label htmlFor="assigned-search" className="sr-only">Filter assigned tasks</label>
          <input id="assigned-search" type="search" value={q} onChange={e=>setQ(e.target.value)} placeholder="Filter by title or group" className="flex-1 bg-transparent outline-none text-sm"/>
        </div>
      </search>
    </div>

    {!shown.length?<Empty icon="assigned">{q?'No assigned tasks match your filter.':'No tasks are currently assigned to you.'}</Empty>:
    <div className="space-y-2">
      {shown.map(t=>{
        const overdue=t.due&&t.due<today&&t.status!=='done';
        return <div key={t.id} className="flex items-start gap-3 p-3.5 rounded-xl bg-white dark:bg-wa-d-panel border border-black/5 dark:border-wa-d-line shadow-sm">
          <button type="button" onClick={()=>cycleStatus(t)} title="Click to change status"
            className={`mt-0.5 px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap shrink-0 ${CHIP[t.status]||CHIP.todo}`}>
            {LAB[t.status]||t.status}
          </button>
          <div className="flex-1 min-w-0">
            <div className={`font-medium break-words ${t.status==='done'?'line-through opacity-50':''}`}>{t.title}</div>
            <div className="text-xs text-[#667781] dark:text-wa-d-sub flex items-center gap-x-3 gap-y-1 flex-wrap mt-1">
              <span className="px-2 py-0.5 rounded bg-[#f0f2f5] dark:bg-wa-d-head text-[#111b21] dark:text-wa-d-text font-medium">
                {t.community?`${t.community} · `:''}{t.section}
              </span>
              {t.assigned_by&&<span>Assigned by {t.assigned_by}</span>}
              {t.due&&<span className={overdue?'text-red-500 font-medium':''}>📅 Due {t.due}{overdue?' (Overdue)':''}</span>}
              <span>Added {dayLabel(t.created)}</span>
            </div>
          </div>
          <button type="button" onClick={()=>t.message_id?goto(t.section_id,t.message_id):openChat(t.section_id)}
            className="text-xs px-2.5 py-1.5 rounded-lg bg-wa/15 text-wa-dark dark:text-wa font-medium hover:bg-wa/25 shrink-0">
            Open chat
          </button>
        </div>;
      })}
    </div>}
  </div>;
}

export function PersonalPane({tab,setTab,user,todos,notes,assigned,reloadTodos,reloadNotes,reloadAssigned,onBack,goto,openChat,toast}){
  const meta=ITEMS.find(i=>i.id===tab)||ITEMS[0];
  useEffect(()=>{reloadTodos();reloadNotes();reloadAssigned()},[]);
  return <div className="flex-1 flex flex-col min-h-0 min-w-0 bg-[#f0f2f5] dark:bg-wa-d-bg">
    <header className="safe-t bg-white dark:bg-wa-d-panel border-b border-[#e9edef] dark:border-wa-d-line">
      <div className="h-[59px] px-3 md:px-5 flex items-center gap-3">
        <button type="button" className={ibtn+' md:hidden -ml-1'} onClick={onBack} aria-label="Back"><I n="back"/></button>
        <span className={`h-9 w-9 rounded-[28%] ${meta.accent} text-white flex items-center justify-center shrink-0`}>
          <I n={meta.icon} className="h-5 w-5"/>
        </span>
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-[16px] truncate flex items-center gap-1.5">
            <span>{meta.title}</span>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-wa/15 text-wa-dark dark:text-wa">
              <I n="lock" className="h-3 w-3"/>Private to {user.name.split(' ')[0]}
            </span>
          </div>
          <div className="text-xs text-[#667781] dark:text-wa-d-sub truncate">{meta.sub}</div>
        </div>
      </div>
      <div className="px-3 md:px-5 pb-2.5 flex gap-2 overflow-x-auto no-sb">
        {ITEMS.map(it=>{
          const count=it.id==='todo'?todos.filter(t=>!t.done).length:it.id==='notes'?notes.length:assigned.filter(t=>t.status!=='done').length;
          const active=tab===it.id;
          return <button type="button" key={it.id} onClick={()=>setTab(it.id)}
            className={`px-3.5 py-1.5 rounded-full text-sm font-medium flex items-center gap-2 whitespace-nowrap transition ${active?'bg-[#d9fdd3] dark:bg-[#103529] text-[#008069] dark:text-wa':'bg-[#f0f2f5] dark:bg-wa-d-head text-[#54656f] dark:text-wa-d-sub hover:bg-[#e9edef] dark:hover:bg-wa-d-hover'}`}>
            <I n={it.icon} className="h-4 w-4"/>
            <span>{it.title}</span>
            <span className={`text-xs px-1.5 py-px rounded-full ${active?'bg-wa/20':'bg-black/10 dark:bg-white/10'}`}>{count}</span>
          </button>;
        })}
      </div>
    </header>
    {tab==='todo'&&<TodoPanel todos={todos} reload={reloadTodos} toast={toast}/>}
    {tab==='notes'&&<NotesPanel notes={notes} reload={reloadNotes} toast={toast}/>}
    {tab==='assigned'&&<AssignedTasksPanel tasks={assigned} reload={reloadAssigned} goto={goto} openChat={openChat} toast={toast}/>}
  </div>;
}
