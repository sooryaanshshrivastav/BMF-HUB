import React,{useState,useEffect,useRef,useMemo} from 'react';
import {io} from 'socket.io-client';
import {I} from './Icon.jsx';
import {api,TOKEN,setToken,furl,chatName,preview,beep} from './lib.js';
import {Avatar,ChatAvatar,Modal,Dropdown,DItem,Badge,ibtn,inp,btn} from './ui.jsx';
import ChatView from './ChatView.jsx';
import {ChatList,CommunityPage,Starred,Tasks,ChatInfo,NewChat,NewGroup,Forward,Settings,Users} from './Panels.jsx';
import {PersonalNavList,PersonalPane} from './Personal.jsx';
import {FinanceToolPane} from './InvoiceGenerator.jsx';
import {EMAIL_BRANDS,TemplateEmailerPane} from './BharatConnectEmailer.jsx';

export default function App(){
  const [user,setUser]=useState(null),[ready,setReady]=useState(!TOKEN),[dark,setDark]=useState(localStorage.getItem('dark')==='1');
  useEffect(()=>{document.documentElement.classList.toggle('dark',dark);localStorage.setItem('dark',dark?'1':'0');document.querySelector('meta[name=theme-color]')?.setAttribute('content',dark?'#202c33':'#008069')},[dark]);
  useEffect(()=>{if(TOKEN)api('/me').then(setUser).catch(()=>setToken('')).finally(()=>setReady(true))},[]);
  if(!ready)return null;
  if(!user)return <Login onLogin={(t,u)=>{setToken(t);setUser(u)}}/>;
  return <Main user={user} setUser={setUser} dark={dark} setDark={setDark} logout={()=>{setToken('');setUser(null)}}/>;
}

function Login({onLogin}){
  const [email,setEmail]=useState(''),[pw,setPw]=useState(''),[err,setErr]=useState(''),[busy,setBusy]=useState(false);
  const go=async e=>{e.preventDefault();setBusy(true);setErr('');try{const d=await api('/login','POST',{email,password:pw});onLogin(d.token,d.user)}catch(x){setErr(x.message)}setBusy(false)};
  return <div className="h-full relative bg-[#d1d7db] dark:bg-wa-d-bg flex items-center justify-center p-4"><div className="absolute top-0 inset-x-0 h-[22%] bg-wa"/>
    <form onSubmit={go} className="pop relative w-full max-w-sm bg-white dark:bg-wa-d-panel text-[#111b21] dark:text-wa-d-text rounded-xl shadow-2xl p-8 space-y-4">
      <div className="flex flex-col items-center gap-2"><img src="/bmf-logo.jpg" alt="BMF HUB" width="224" height="126" fetchpriority="high" className="h-20 w-auto max-w-[224px] rounded-xl bg-white px-3 py-1.5 object-contain border border-black/5 shadow-sm"/><h1 className="text-2xl font-light">BMF HUB</h1><p className="text-sm opacity-60">Bharat Mahotsav · Bharat Connect · Airwalks</p></div>
      <input className={inp} type="email" placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} required autoFocus/>
      <input className={inp} type="password" placeholder="Password" value={pw} onChange={e=>setPw(e.target.value)} required/>
      {err&&<p className="text-sm text-red-500">{err}</p>}<button className={btn+' w-full py-2.5'} disabled={busy}>{busy?'Signing in…':'Sign in'}</button>
      <p className="text-xs opacity-50 text-center flex items-center justify-center gap-1"><I n="lock" className="h-3 w-3"/>Your team's private workspace</p></form></div>;
}

function Main({user,setUser,dark,setDark,logout}){
  const [chats,setChats]=useState([]),[users,setUsers]=useState([]),[active,setActive]=useState(null),[view,setView]=useState('chats');
  const [msgs,setMsgs]=useState([]),[th,setTh]=useState({}),[hasMore,setHasMore]=useState(false),[divider,setDivider]=useState(null),[loading,setLoading]=useState(false),[members,setMembers]=useState([]);
  const [typingMap,setTypingMap]=useState({}),[modal,setModal]=useState(null),[infoOpen,setInfoOpen]=useState(false),[tasksOpen,setTasksOpen]=useState(false),[fwd,setFwd]=useState(null);
  const [lightbox,setLightbox]=useState(null),[pdf,setPdf]=useState(null),[toast,setToastS]=useState(''),[jump,setJump]=useState(null),[tick,setTick]=useState(0),[menu,setMenu]=useState(false),[commOpen,setCommOpen]=useState(null);
  const [personalOpen,setPersonalOpen]=useState(false),[personalTab,setPersonalTab]=useState(null),[financeTool,setFinanceTool]=useState(null),[emailerBrand,setEmailerBrand]=useState(null),[todos,setTodos]=useState([]),[notes,setNotes]=useState([]),[assigned,setAssigned]=useState([]);
  const [sound,setSoundS]=useState(localStorage.getItem('sound')!=='0');
  const sock=useRef(),activeRef=useRef(),chatsRef=useRef([]),soundRef=useRef(sound),openRef=useRef(),tt=useRef({}),loadingRef=useRef(false);
  activeRef.current=active;chatsRef.current=chats;soundRef.current=sound;loadingRef.current=loading;
  const setSound=v=>{setSoundS(v);localStorage.setItem('sound',v?'1':'0')};
  const toastMsg=m=>{setToastS(m);clearTimeout(tt.current.toast);tt.current.toast=setTimeout(()=>setToastS(''),2200)};
  const loadChats=()=>api('/chats').then(c=>{setChats(c);setActive(a=>a&&!c.some(x=>x.id===a)?null:a)}).catch(()=>{});
  const loadUsers=()=>api('/users').then(setUsers).catch(()=>{});
  const loadTodos=()=>api('/personal/todos').then(setTodos).catch(()=>{});
  const loadNotes=()=>api('/personal/notes').then(setNotes).catch(()=>{});
  const loadAssigned=()=>api('/personal/assigned-tasks').then(setAssigned).catch(()=>{});
  const chat=chats.find(c=>c.id===active),mgr=user.role==='admin'||user.role==='manager',canFinance=user.role==='admin'||user.dept==='finance',financeChat=chats.find(c=>c.slug==='finance-team');
  const chatParent=chat&&chat.parent_id?chats.find(c=>c.id===chat.parent_id):chat;
  const chatBrand=chatParent&&EMAIL_BRANDS[chatParent.slug]?chatParent.slug:null;
  const emailerChat=emailerBrand?(chats.find(c=>c.slug===emailerBrand+'-announcements')||chats.find(c=>c.slug===emailerBrand)):null;

  const notify=m=>{const c=chatsRef.current.find(x=>x.id===m.section_id);if(c&&c.muted)return;if(soundRef.current)beep();
    if(document.hidden&&typeof Notification!=='undefined'&&Notification.permission==='granted'){const n=new Notification(m.author+(c&&c.kind!=='dm'?' · '+chatName(c,chatsRef.current):''),{body:preview(m),icon:'/icon.svg',tag:'oh-'+m.section_id});n.onclick=()=>{window.focus();openRef.current(m.section_id)}}};

  useEffect(()=>{loadChats();loadUsers();loadTodos();loadNotes();loadAssigned();
    const ask=()=>{if(typeof Notification!=='undefined'&&Notification.permission==='default')Notification.requestPermission()};document.addEventListener('click',ask,{once:true});
    const s=io({auth:{token:TOKEN}});sock.current=s;let first=true;
    s.on('connect',()=>{if(first){first=false;return}loadChats();loadUsers();loadTodos();loadNotes();loadAssigned();const a=activeRef.current;a&&api(`/sections/${a}/messages`).then(d=>{if(activeRef.current===a){setMsgs(d.items);setTh(d.th)}})});
    s.on('sections',loadChats);s.on('users',loadUsers);s.on('tasks',()=>{setTick(t=>t+1);loadAssigned()});
    s.on('personal:todos',loadTodos);s.on('personal:notes',loadNotes);
    s.on('message',m=>{const isActive=m.section_id===activeRef.current,vis=!document.hidden,mine=m.user_id===user.id;
      if(isActive)setMsgs(p=>p.some(x=>x.id===m.id)?p:[...p,m]);
      if(!chatsRef.current.some(c=>c.id===m.section_id))loadChats();
      setChats(cs=>cs.map(c=>c.id!==m.section_id?c:{...c,last:{id:m.id,body:m.body,user_id:m.user_id,created:m.created,deleted:m.deleted,file_kind:m.file_kind,file_name:m.file_name,kind:m.kind,author:m.author,status:mine?'sent':null},unread:!mine&&!(isActive&&vis)?c.unread+1:c.unread}));
      if(!mine&&!(isActive&&vis))notify(m);
      setTypingMap(t=>{const n={...t};delete n[m.section_id];return n})});
    s.on('message:update',m=>{setMsgs(p=>p.map(x=>x.id===m.id?m:x));setChats(cs=>cs.map(c=>c.last&&c.last.id===m.id?{...c,last:{...c.last,body:m.body,deleted:m.deleted,file_kind:m.file_kind,file_name:m.file_name}}:c))});
    s.on('status',({section_id,th})=>{if(section_id===activeRef.current)setTh(th);
      setChats(cs=>cs.map(c=>{if(c.id!==section_id||!c.last||c.last.user_id!==user.id)return c;const t=th[user.id]||{d:0,r:0},id=c.last.id;return{...c,last:{...c.last,status:id<=t.r?'read':id<=t.d?'delivered':'sent'}}}))});
    s.on('chat:read',({section_id})=>setChats(cs=>cs.map(c=>c.id===section_id?{...c,unread:0}:c)));
    s.on('presence',p=>setUsers(us=>us.map(u=>u.id===p.user_id?{...u,online:p.online,last_seen:p.last_seen||u.last_seen}:u)));
    s.on('typing',({id,name,kind})=>{setTypingMap(t=>({...t,[id]:{name,kind}}));clearTimeout(tt.current['t'+id]);tt.current['t'+id]=setTimeout(()=>setTypingMap(t=>{const n={...t};delete n[id];return n}),2600)});
    return()=>s.close()},[]);

  useEffect(()=>{if(!active){setMsgs([]);return}let dead=false;setMsgs([]);setTh({});setHasMore(false);setDivider(null);setMembers([]);setLoading(true);
    api(`/sections/${active}/messages`).then(d=>{if(dead)return;setMsgs(d.items);setTh(d.th);setHasMore(d.more);const fu=d.items.find(m=>m.id>d.my_read&&m.user_id!==user.id);setDivider(fu?fu.id:null);setLoading(false)}).catch(()=>setLoading(false));
    api(`/sections/${active}/info`).then(i=>{if(!dead)setMembers(i.members)}).catch(()=>{});return()=>{dead=true}},[active]);
  useEffect(()=>{if(!active||loading)return;const mark=()=>{if(document.hidden)return;sock.current&&sock.current.emit('read',{id:active});setChats(cs=>cs.map(c=>c.id===active&&c.unread?{...c,unread:0}:c))};
    mark();document.addEventListener('visibilitychange',mark);return()=>document.removeEventListener('visibilitychange',mark)},[active,loading,msgs.length]);
  useEffect(()=>{if(!jump||loading||!active)return;if(!msgs.some(m=>m.id===jump.id))api(`/sections/${active}/messages?around=${jump.id}`).then(d=>{setMsgs(d.items);setTh(d.th);setHasMore(d.more)})},[jump,loading,active]);
  const unreadTotal=chats.reduce((a,c)=>a+(c.muted?0:c.unread),0);
  useEffect(()=>{document.title=(unreadTotal?`(${unreadTotal}) `:'')+'BMF HUB'},[unreadTotal]);

  const open=id=>{setJump(null);setPersonalTab(null);setFinanceTool(null);setEmailerBrand(null);setActive(id);setInfoOpen(false);setTasksOpen(false);setView('chats')};openRef.current=open;
  const openPersonal=tab=>{setActive(null);setFinanceTool(null);setEmailerBrand(null);setInfoOpen(false);setTasksOpen(false);setPersonalTab(tab)};
  const openFinanceTool=t=>{if(!canFinance)return;setActive(null);setPersonalTab(null);setEmailerBrand(null);setInfoOpen(false);setTasksOpen(false);setFinanceTool(t)};
  const openEmailer=(brand='bharat-connect')=>{setActive(null);setPersonalTab(null);setFinanceTool(null);setInfoOpen(false);setTasksOpen(false);setEmailerBrand(brand)};
  const selectNav=k=>{setView(k);if(k==='personal'&&window.innerWidth>=768){setActive(null);setFinanceTool(null);setEmailerBrand(null);setPersonalTab(t=>t||'assigned')}else if(k!=='personal'&&personalTab){setPersonalTab(null)}};
  const goto=(sid,mid)=>{setView('chats');setPersonalTab(null);setFinanceTool(null);setEmailerBrand(null);const t=chatsRef.current.find(c=>c.id===sid);setCommOpen(t&&t.parent_id||null);setInfoOpen(false);setTasksOpen(false);if(sid!==active)setActive(sid);setJump({id:mid,k:Date.now()})};
  const setPref=(c,obj)=>{setChats(cs=>cs.map(x=>x.id===c.id?{...x,...obj}:x));api('/prefs/'+c.id,'POST',obj).catch(e=>toastMsg(e.message))};
  const loadOlder=async()=>{const first=msgs[0];if(!first)return;const d=await api(`/sections/${active}/messages?before=${first.id}`);setMsgs(p=>{const ids=new Set(p.map(x=>x.id));return[...d.items.filter(x=>!ids.has(x.id)),...p]});setHasMore(d.more)};
  const clearChat=async()=>{await api(`/sections/${active}/clear`,'POST');setMsgs([]);setChats(cs=>cs.map(c=>c.id===active?{...c,last:null}:c));toastMsg('Chat cleared')};
  const startDm=async uid=>{const r=await api('/dm','POST',{user_id:uid});setModal(null);await loadChats();open(r.id)};
  const personalCounts={todos:todos.filter(t=>!t.done).length,notes:notes.length,assigned:assigned.filter(t=>t.status!=='done').length};
  const personalBadge=personalCounts.todos+personalCounts.assigned;
  const titles={chats:'BMF HUB',personal:'My Space',starred:'Starred messages',tasks:'Tasks'};
  const NAV=[['chats','chat','Chats',unreadTotal],['personal','myspace','My Space',personalBadge],['starred','star','Starred',0],['tasks','task','Tasks',0]];

  return <div className="h-full flex bg-white dark:bg-wa-d-bg text-[#111b21] dark:text-wa-d-text">
    {/* desktop rail */}
    <nav className="hidden md:flex flex-col items-center w-[64px] shrink-0 py-3 gap-1 bg-[#f0f2f5] dark:bg-wa-d-head border-r border-[#e9edef] dark:border-wa-d-line">
      <button title="BMF HUB" onClick={()=>selectNav('chats')} className="mb-2 w-12 h-8 rounded-lg bg-white p-0.5 border border-black/10 shadow-sm overflow-hidden flex items-center justify-center shrink-0 hover:opacity-90 transition">
        <img src="/bmf-logo.jpg" alt="BMF HUB" width="48" height="27" className="h-full w-full object-contain"/>
      </button>
      {NAV.map(([k,ic,l,n])=><button key={k} title={l} onClick={()=>selectNav(k)} className={`relative h-11 w-11 rounded-full flex items-center justify-center ${view===k?'bg-[#d9dbdf] dark:bg-wa-d-hover':'hover:bg-[#d9dbdf]/60 dark:hover:bg-wa-d-hover/60'} text-[#54656f] dark:text-wa-d-sub`}><I n={ic}/>{n>0&&<span className="absolute -top-0.5 -right-0.5"><Badge n={n}/></span>}</button>)}
      <div className="flex-1"/>
      <button title="Theme" onClick={()=>setDark(!dark)} className="h-11 w-11 rounded-full flex items-center justify-center text-[#54656f] dark:text-wa-d-sub hover:bg-[#d9dbdf]/60 dark:hover:bg-wa-d-hover/60"><I n={dark?'sun':'moon'}/></button>
      <button title="Settings" onClick={()=>setModal('settings')} className="mt-1"><Avatar name={user.name} size={34}/></button></nav>

    {/* list column */}
    <aside className={`${active||personalTab||financeTool||emailerBrand?'hidden md:flex':'flex'} flex-col w-full md:w-[400px] md:min-w-[340px] md:max-w-[420px] border-r border-[#e9edef] dark:border-wa-d-line bg-white dark:bg-wa-d-panel min-h-0`}>
      <div className="safe-t"><div className="h-[59px] px-4 flex items-center gap-2.5 relative">
        {view==='chats'&&<img src="/bmf-logo.jpg" alt="BMF HUB logo" width="64" height="36" fetchpriority="high" className="h-9 w-auto max-w-[72px] rounded-md bg-white px-1 py-0.5 object-contain border border-black/10 dark:border-white/10 shrink-0"/>}
        <h1 className={`flex-1 truncate text-[22px] ${view==='chats'?'font-bold text-wa-dark dark:text-wa md:text-[#111b21] md:dark:text-wa-d-text md:font-bold':'font-bold'}`}>{titles[view]}</h1>
        {view==='chats'&&<button className={ibtn} title="New chat" onClick={()=>setModal('newchat')}><I n="chat" className="h-[22px] w-[22px]"/></button>}
        <button className={ibtn} onClick={()=>setMenu(!menu)}><I n="more"/></button>
        {menu&&<Dropdown onClose={()=>setMenu(false)} className="right-3 top-12">
          <DItem onClick={()=>{setMenu(false);setModal('newchat')}}>New chat</DItem>
          {mgr&&<DItem onClick={()=>{setMenu(false);setModal({group:null})}}>New group</DItem>}
          {user.role==='admin'&&<DItem onClick={()=>{setMenu(false);setModal({community:1})}}>New community</DItem>}
          <DItem onClick={()=>{setMenu(false);selectNav('personal')}}>My Space (Private)</DItem>
          {canFinance&&<><DItem onClick={()=>{setMenu(false);openFinanceTool('invoice')}}>Invoice Generator</DItem><DItem onClick={()=>{setMenu(false);openFinanceTool('expense')}}>Expense Tracker</DItem></>}
          <DItem onClick={()=>{setMenu(false);openEmailer('bharat-connect')}}>Bharat Connect Emailer</DItem>
          <DItem onClick={()=>{setMenu(false);openEmailer('bharat-mahotsav')}}>Bharat Mahotsav Emailer</DItem>
          <DItem onClick={()=>{setMenu(false);openEmailer('airwalks')}}>Airwalks Emailer</DItem>
          <DItem onClick={()=>{setMenu(false);selectNav('starred')}}>Starred messages</DItem>
          {user.role==='admin'&&<DItem onClick={()=>{setMenu(false);setModal('users')}}>Team members</DItem>}
          <DItem onClick={()=>{setMenu(false);setModal('settings')}}>Settings</DItem>
          <DItem onClick={logout}>Log out</DItem></Dropdown>}</div></div>
      {view==='chats'&&(personalOpen?<PersonalNavList activeTab={personalTab} onSelect={openPersonal} counts={personalCounts} onBack={()=>setPersonalOpen(false)}/>:commOpen&&chats.find(c=>c.id===commOpen)?<CommunityPage c={chats.find(c=>c.id===commOpen)} chats={chats} user={user} active={active} open={open} onBack={()=>setCommOpen(null)} onNewGroup={id=>setModal({group:id})} emailerBrand={emailerBrand} openEmailer={openEmailer}/>:<ChatList chats={chats} active={active} open={open} user={user} typingMap={typingMap} onPref={setPref} goto={goto} openComm={setCommOpen} personalCounts={personalCounts} openPersonalFolder={()=>{setPersonalOpen(true);setCommOpen(null)}} financeTool={financeTool} openFinanceTool={canFinance?openFinanceTool:null} emailerBrand={emailerBrand} openEmailer={openEmailer}/>)}
      {view==='personal'&&<PersonalNavList activeTab={personalTab} onSelect={openPersonal} counts={personalCounts}/>}
      {view==='starred'&&<Starred goto={goto}/>}
      {view==='tasks'&&<Tasks sec={null} users={users} user={user} tick={tick}/>}
      {/* mobile bottom nav */}
      <nav className="md:hidden flex border-t border-[#e9edef] dark:border-wa-d-line bg-white dark:bg-wa-d-panel safe-b">{NAV.map(([k,ic,l,n])=><button key={k} onClick={()=>selectNav(k)} className="flex-1 flex flex-col items-center gap-0.5 py-2 relative"><span className={`px-4 py-1 rounded-full ${view===k?'bg-[#d9fdd3] dark:bg-[#103529] text-[#008069] dark:text-wa':'text-[#54656f] dark:text-wa-d-sub'}`}><I n={ic} className="h-6 w-6"/></span><span className={`text-[12px] ${view===k?'font-medium':'text-[#54656f] dark:text-wa-d-sub'}`}>{l}</span>{n>0&&<span className="absolute top-1 right-[22%]"><Badge n={n}/></span>}</button>)}</nav>
    </aside>

    {/* chat pane */}
    <main className={`${active||personalTab||financeTool||emailerBrand?'flex':'hidden md:flex'} flex-1 min-w-0 h-full`}>
      {emailerBrand?<TemplateEmailerPane brand={emailerBrand} onSwitchBrand={openEmailer} user={user} onBack={()=>setEmailerBrand(null)} onOpenCommunityChat={emailerChat?()=>open(emailerChat.id):null} toast={toastMsg}/>:
      financeTool&&canFinance?<FinanceToolPane tool={financeTool} onSwitch={openFinanceTool} onBack={()=>setFinanceTool(null)} onOpenFinanceChat={financeChat?()=>open(financeChat.id):null}/>:
      personalTab?<PersonalPane tab={personalTab} setTab={setPersonalTab} user={user} todos={todos} notes={notes} assigned={assigned} reloadTodos={loadTodos} reloadNotes={loadNotes} reloadAssigned={loadAssigned} onBack={()=>setPersonalTab(null)} goto={goto} openChat={open} toast={toastMsg}/>:
      !chat?<div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-[#f0f2f5] dark:bg-wa-d-bg border-b-[6px] border-wa-DEFAULT border-[#25d366]">
        <img src="/bmf-logo.jpg" alt="BMF HUB logo" width="256" height="144" fetchpriority="high" className="h-24 w-auto max-w-[260px] rounded-2xl bg-white px-4 py-2 object-contain border border-black/5 shadow-sm mb-5"/><h2 className="text-[32px] font-light mb-3 text-[#41525d] dark:text-wa-d-text">BMF HUB</h2>
        <p className="text-sm text-[#667781] dark:text-wa-d-sub max-w-md leading-6">Chat with your team across Bharat Mahotsav, Bharat Connect and Airwalks. Send documents, photos, voice notes and polls, and keep content, finance and website work in their own groups.</p>
        <p className="mt-10 text-xs text-[#8696a0] flex items-center gap-1"><I n="lock" className="h-3 w-3"/>Private to your organisation</p></div>:
      <ChatView key={chat.id} chat={chat} chats={chats} user={user} users={users} members={members} msgs={msgs} th={th} hasMore={hasMore} loadOlder={loadOlder} divider={divider} typing={typingMap[chat.id]} jump={jump} toast={toastMsg}
        onInfo={()=>setInfoOpen(true)} onBack={()=>{setActive(null);setInfoOpen(false)}} setLightbox={setLightbox} setPdf={setPdf} onForward={setFwd} sock={sock.current} goto={mid=>goto(chat.id,mid)}
        setPref={o=>setPref(chat,o)} clearChat={clearChat} openTasks={()=>setTasksOpen(true)} openFinanceTool={canFinance&&chat.dept==='finance'?openFinanceTool:null} openEmailer={chatBrand?()=>openEmailer(chatBrand):null} tick={tick} removeLocal={id=>setMsgs(p=>p.filter(x=>x.id!==id))}/>}
      {chat&&infoOpen&&<ChatInfo chat={chat} chats={chats} user={user} users={users} onClose={()=>setInfoOpen(false)} open={open} setPref={o=>setPref(chat,o)} clearChat={()=>{setInfoOpen(false);clearChat()}} toast={toastMsg}
        setLightbox={setLightbox} setPdf={setPdf} goto={goto} openTasks={()=>setTasksOpen(true)} onNewGroup={id=>setModal({group:id})} reload={loadChats}/>}
    </main>

    {modal==='newchat'&&<NewChat users={users} user={user} chats={chats} onClose={()=>setModal(null)} onDm={startDm} onGroup={()=>setModal({group:null})} onCommunity={()=>setModal({community:1})}/>}
    {modal&&typeof modal==='object'&&('group' in modal||modal.community)&&<NewGroup chats={chats} user={user} parent={modal.group||''} community={!!modal.community} onClose={()=>setModal(null)} done={async id=>{setModal(null);await loadChats();open(id)}}/>}
    {modal==='users'&&<Users onClose={()=>setModal(null)} users={users} reload={loadUsers}/>}
    {modal==='settings'&&<Settings user={user} setUser={u=>{setUser(u);loadUsers()}} dark={dark} setDark={setDark} sound={sound} setSound={setSound} onClose={()=>setModal(null)} logout={logout} toast={toastMsg}/>}
    {tasksOpen&&chat&&<Modal title={`Tasks · ${chat.name}`} onClose={()=>setTasksOpen(false)} wide noPad><Tasks sec={chat} users={users} user={user} tick={tick}/></Modal>}
    {fwd&&<Forward m={fwd} chats={chats} user={user} onClose={()=>setFwd(null)} toast={toastMsg}/>}
    {lightbox&&<div className="fixed inset-0 z-[60] bg-black/90 flex items-center justify-center" onClick={()=>setLightbox(null)}>
      <div className="absolute top-0 inset-x-0 safe-t flex items-center justify-between p-3 text-white bg-gradient-to-b from-black/60" onClick={e=>e.stopPropagation()}><span className="truncate text-sm">{lightbox.author} · {lightbox.file_name}</span>
        <span className="flex gap-1"><a className={ibtn+' !text-white'} href={furl(lightbox)} download={lightbox.file_name}><I n="down"/></a><button className={ibtn+' !text-white'} onClick={()=>setLightbox(null)}><I n="close"/></button></span></div>
      <img src={furl(lightbox)} className="max-h-[88vh] max-w-[95vw] object-contain" onClick={e=>e.stopPropagation()}/></div>}
    {pdf&&<div className="fixed inset-0 z-[60] bg-black/80 flex flex-col"><div className="safe-t flex items-center gap-2 p-3 text-white bg-wa-d-head"><span className="flex-1 truncate">{pdf.file_name}</span><a className="text-sm underline" href={furl(pdf)} target="_blank" rel="noreferrer">Open in new tab</a>
      <a className={ibtn+' !text-white'} href={furl(pdf)} download={pdf.file_name}><I n="down"/></a><button className={ibtn+' !text-white'} onClick={()=>setPdf(null)}><I n="close"/></button></div><iframe src={furl(pdf)} title={pdf.file_name} className="flex-1 w-full bg-white"/></div>}
    {toast&&<div className="pop fixed bottom-8 left-1/2 -translate-x-1/2 z-[70] bg-[#111b21]/90 text-white text-sm px-4 py-2 rounded-lg shadow-lg">{toast}</div>}
  </div>;
}
