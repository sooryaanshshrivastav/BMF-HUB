const express=require('express'),http=require('http'),path=require('path'),fs=require('fs'),crypto=require('crypto'),nodemailer=require('nodemailer');
const {Server}=require('socket.io'),Database=require('better-sqlite3'),multer=require('multer'),bcrypt=require('bcryptjs'),jwt=require('jsonwebtoken');
const SECRET=process.env.JWT_SECRET||'change-this-secret',PORT=process.env.PORT||4000;
const UP=path.join(__dirname,'uploads');fs.mkdirSync(UP,{recursive:true});
const db=new Database(process.env.DB_PATH||path.join(__dirname,'office.db'));db.pragma('journal_mode=WAL');
db.exec(`
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,name TEXT,email TEXT UNIQUE,pw TEXT,role TEXT DEFAULT 'member',dept TEXT DEFAULT '');
CREATE TABLE IF NOT EXISTS sections(id INTEGER PRIMARY KEY,slug TEXT UNIQUE,name TEXT,grp TEXT,dept TEXT DEFAULT '',pos INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY,section_id INTEGER,user_id INTEGER,body TEXT DEFAULT '',reply_to INTEGER,pinned INTEGER DEFAULT 0,
 file_name TEXT,file_path TEXT,file_kind TEXT,file_size INTEGER,created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS tasks(id INTEGER PRIMARY KEY,section_id INTEGER,title TEXT,assignee_id INTEGER,due TEXT,status TEXT DEFAULT 'todo',message_id INTEGER,created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS m_sec ON messages(section_id);
CREATE TABLE IF NOT EXISTS receipts(section_id INTEGER,user_id INTEGER,delivered_id INTEGER DEFAULT 0,read_id INTEGER DEFAULT 0,PRIMARY KEY(section_id,user_id));
CREATE TABLE IF NOT EXISTS reactions(message_id INTEGER,user_id INTEGER,emoji TEXT,PRIMARY KEY(message_id,user_id));
CREATE TABLE IF NOT EXISTS stars(user_id INTEGER,message_id INTEGER,PRIMARY KEY(user_id,message_id));
CREATE TABLE IF NOT EXISTS hidden(user_id INTEGER,message_id INTEGER,PRIMARY KEY(user_id,message_id));
CREATE TABLE IF NOT EXISTS votes(message_id INTEGER,user_id INTEGER,opt INTEGER,PRIMARY KEY(message_id,user_id,opt));
CREATE TABLE IF NOT EXISTS prefs(user_id INTEGER,section_id INTEGER,pinned INTEGER DEFAULT 0,muted INTEGER DEFAULT 0,archived INTEGER DEFAULT 0,PRIMARY KEY(user_id,section_id));
CREATE TABLE IF NOT EXISTS members(section_id INTEGER,user_id INTEGER,PRIMARY KEY(section_id,user_id));
CREATE TABLE IF NOT EXISTS personal_todos(id INTEGER PRIMARY KEY,user_id INTEGER NOT NULL,title TEXT NOT NULL,done INTEGER DEFAULT 0,due TEXT DEFAULT '',priority TEXT DEFAULT 'normal',created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS personal_notes(id INTEGER PRIMARY KEY,user_id INTEGER NOT NULL,title TEXT DEFAULT '',body TEXT DEFAULT '',pinned INTEGER DEFAULT 0,updated TEXT DEFAULT CURRENT_TIMESTAMP,created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS email_logs(id INTEGER PRIMARY KEY,user_id INTEGER,sender TEXT,to_addr TEXT,cc_addr TEXT DEFAULT '',bcc_addr TEXT DEFAULT '',subject TEXT,template_id TEXT DEFAULT 'official',heading TEXT DEFAULT '',body TEXT DEFAULT '',cta_label TEXT DEFAULT '',cta_url TEXT DEFAULT '',signature TEXT DEFAULT '',status TEXT DEFAULT 'sent',error TEXT DEFAULT '',created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS pt_user ON personal_todos(user_id);
CREATE INDEX IF NOT EXISTS pn_user ON personal_notes(user_id);`);
const addCol=(t,c,d)=>{if(!db.prepare(`PRAGMA table_info(${t})`).all().some(x=>x.name===c))db.exec(`ALTER TABLE ${t} ADD COLUMN ${c} ${d}`)};
addCol('tasks','created_by','INTEGER');
addCol('email_logs','to_name',"TEXT DEFAULT ''");
addCol('email_logs','highlight_box',"TEXT DEFAULT ''");
addCol('email_logs','support_note',"TEXT DEFAULT ''");
addCol('email_logs','brand',"TEXT DEFAULT 'bharat-connect'");
addCol('users','about',"TEXT DEFAULT 'Hey there! I am using BMF HUB.'");addCol('users','last_seen','TEXT');
addCol('sections','parent_id','INTEGER');addCol('sections','kind',"TEXT DEFAULT 'group'");addCol('sections','descr',"TEXT DEFAULT ''");addCol('sections','announce','INTEGER DEFAULT 0');addCol('sections','icon',"TEXT DEFAULT ''");
addCol('messages','edited','INTEGER DEFAULT 0');addCol('messages','deleted','INTEGER DEFAULT 0');addCol('messages','forwarded','INTEGER DEFAULT 0');addCol('messages','kind',"TEXT DEFAULT 'text'");addCol('messages','meta','TEXT');

const row=(q,...a)=>db.prepare(q).get(...a),all=(q,...a)=>db.prepare(q).all(...a),run=(q,...a)=>db.prepare(q).run(...a);
const slugify=s=>String(s).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'group';
const uniqueSlug=b=>{let s=b,i=1;while(row('SELECT 1 FROM sections WHERE slug=?',s))s=b+'-'+(++i);return s};
const dt=d=>new Date(String(d).replace(' ','T')+'Z');

/* ---------- workspace structure: org groups + 3 project folders x 4 groups ---------- */
db.exec("CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY,v TEXT)");
const PROJECTS=['Bharat Connect','Bharat Mahotsav','Airwalks'];
// [key, old slug suffixes, name(project), icon, dept, announce, pos]
const SUBS=[['finance',['finance'],p=>`${p} Finance`,'💰','finance',0,0],['announcements',['general-chat'],p=>`${p} Announcements`,'📢','',1,1],
  ['content-social-media',['content-social-media'],()=>'Content & Social Media','📣','',0,2],['website',['website-updates'],()=>'Website','🌐','',0,3]];
const INS=`INSERT INTO sections(slug,name,grp,dept,pos,parent_id,kind,descr,announce,icon) VALUES(?,?,?,?,?,?,?,?,?,?)`;
const bySlug=s=>row('SELECT * FROM sections WHERE slug=?',s);
function makeSubs(p){SUBS.forEach(([k,olds,nm,ic,dept,ann,pos])=>{const slug=p.slug+'-'+k,name=nm(p.name);let o=bySlug(slug)||olds.map(x=>bySlug(p.slug+'-'+x)).find(Boolean);
  if(o)run('UPDATE sections SET slug=?,name=?,icon=?,pos=?,announce=?,parent_id=?,kind=? WHERE id=?',slug,name,ic,pos,ann,p.id,'group',o.id);else run(INS,slug,name,'project',dept,pos,p.id,'group','',ann,ic)})}
function ensureStructure(){
  if((row("SELECT v FROM meta WHERE k='structure_v2'")||{}).v)return;
  const top=[['finance-team','Finance Team','finance',0,0,'💼'],['website-team','Website Team','',1,0,'🖥️'],['general-announcement','General Announcement','',2,1,'📢'],['hr-section','HR Section','hr',9,0,'👥']];
  top.forEach(([slug,name,dept,pos,ann,ic])=>{if(bySlug(slug))run("UPDATE sections SET pos=?,icon=?,kind='group',grp='dept' WHERE slug=?",pos,ic,slug);else run(INS,slug,name,'dept',dept,pos,null,'group','',ann,ic)});
  PROJECTS.forEach((name,i)=>{const slug=slugify(name);let p=bySlug(slug);
    if(!p){run(INS,slug,name,'project','',10+i,null,'community',`${name} — Finance, Announcements, Content & Social Media, Website`,0,'');p=bySlug(slug)}
    else run("UPDATE sections SET kind='community',announce=0,pos=?,grp='project',name=? WHERE id=?",10+i,name,p.id);
    makeSubs(p);
    const g=bySlug(slug+'-announcements'); // any old project-level chat history moves into Announcements
    run('UPDATE messages SET section_id=? WHERE section_id=?',g.id,p.id);run('UPDATE tasks SET section_id=? WHERE section_id=?',g.id,p.id)});
  run("INSERT OR REPLACE INTO meta VALUES('structure_v2','1')");
}
if(!row('SELECT 1 FROM users'))run('INSERT INTO users(name,email,pw,role) VALUES(?,?,?,?)','Admin','admin@office.local',bcrypt.hashSync('admin123',10),'admin');
ensureStructure();

/* ---------- access ---------- */
const can=(u,s)=>s.kind==='dm'?!!row('SELECT 1 FROM members WHERE section_id=? AND user_id=?',s.id,u.id):(!s.dept||u.role==='admin'||u.dept===s.dept);
const mine=u=>all('SELECT * FROM sections ORDER BY pos,id').filter(s=>can(u,s));
const sec=id=>row('SELECT * FROM sections WHERE id=?',id);
const membersOf=s=>s.kind==='dm'?all('SELECT u.* FROM users u JOIN members m ON m.user_id=u.id WHERE m.section_id=?',s.id):all('SELECT * FROM users ORDER BY id').filter(u=>!s.dept||u.role==='admin'||u.dept===s.dept);
const isMgr=u=>u.role==='admin'||u.role==='manager';
const pub=u=>({id:u.id,name:u.name,email:u.email,role:u.role,dept:u.dept,about:u.about});
const sign=u=>jwt.sign({id:u.id},SECRET,{expiresIn:'30d'});
const userFrom=t=>{try{return row('SELECT * FROM users WHERE id=?',jwt.verify(t,SECRET).id)}catch{return null}};

/* ---------- messages ---------- */
const MQ=`SELECT m.*,u.name author,r.body rbody,r.file_name rfile,r.deleted rdel,ru.name rauthor FROM messages m JOIN users u ON u.id=m.user_id
 LEFT JOIN messages r ON r.id=m.reply_to LEFT JOIN users ru ON ru.id=r.user_id`;
const HID='AND m.id NOT IN (SELECT message_id FROM hidden WHERE user_id=?)';
function hydrate(rows,uid){
  if(!rows.length)return rows;const ids=rows.map(r=>r.id).join(',');
  const grp=(a,k)=>a.reduce((m,x)=>(m.get(x[k])?m.get(x[k]).push(x):m.set(x[k],[x]),m),new Map());
  const rx=grp(all(`SELECT message_id,emoji,user_id FROM reactions WHERE message_id IN (${ids})`),'message_id');
  const vt=grp(all(`SELECT message_id,user_id,opt FROM votes WHERE message_id IN (${ids})`),'message_id');
  const st=new Set(all(`SELECT message_id FROM stars WHERE user_id=? AND message_id IN (${ids})`,uid).map(x=>x.message_id));
  return rows.map(m=>{const o={...m};
    if(o.deleted){o.body='';o.file_name=o.file_path=o.file_kind=null;o.file_size=null;o.meta=null}else{try{o.meta=o.meta?JSON.parse(o.meta):null}catch{o.meta=null}}
    if(o.rdel){o.rbody='🚫 This message was deleted';o.rfile=null}
    const rs={};(rx.get(m.id)||[]).forEach(x=>{const r=rs[x.emoji]=rs[x.emoji]||{emoji:x.emoji,n:0,mine:false};r.n++;if(x.user_id===uid)r.mine=true});
    o.reactions=Object.values(rs);o.starred=st.has(m.id);
    if(m.kind==='poll'&&!o.deleted&&o.meta){const v=vt.get(m.id)||[];o.votes=o.meta.options.map((_,i)=>v.filter(x=>x.opt===i).length);o.myVotes=v.filter(x=>x.user_id===uid).map(x=>x.opt);o.voters=new Set(v.map(x=>x.user_id)).size}
    return o});
}
const raw=id=>row(MQ+' WHERE m.id=?',id);

/* ---------- realtime ---------- */
const app=express(),server=http.createServer(app),io=new Server(server);
const online=new Map();
const toUser=(id,ev,data)=>io.to('u:'+id).emit(ev,data);
function pushMsg(ev,mid){const r=raw(mid),s=sec(r.section_id);membersOf(s).forEach(u=>toUser(u.id,ev,hydrate([r],u.id)[0]));return r}
const rcRow=(sid,uid)=>row('SELECT * FROM receipts WHERE section_id=? AND user_id=?',sid,uid);
function bump(sid,uid,{d=0,r=0}){const c=rcRow(sid,uid),cd=c?c.delivered_id:0,cr=c?c.read_id:0,nd=Math.max(cd,d,r),nr=Math.max(cr,r);
  if(c&&nd===cd&&nr===cr)return false;
  run('INSERT INTO receipts(section_id,user_id,delivered_id,read_id) VALUES(?,?,?,?) ON CONFLICT(section_id,user_id) DO UPDATE SET delivered_id=excluded.delivered_id,read_id=excluded.read_id',sid,uid,nd,nr);return true}
function thresholds(s){const ms=membersOf(s).map(u=>u.id),rows=all('SELECT * FROM receipts WHERE section_id=?',s.id),g=id=>rows.find(x=>x.user_id===id)||{delivered_id:0,read_id:0},th={};
  ms.forEach(a=>{const o=ms.filter(x=>x!==a);th[a]=o.length?{d:Math.min(...o.map(x=>g(x).delivered_id)),r:Math.min(...o.map(x=>g(x).read_id))}:{d:0,r:0}});return th}
const statusOf=(s,mid,uid)=>{const t=thresholds(s)[uid]||{d:0,r:0};return mid<=t.r?'read':mid<=t.d?'delivered':'sent'};
const pushStatus=s=>{const th=thresholds(s);membersOf(s).forEach(u=>toUser(u.id,'status',{section_id:s.id,th}))};
function afterSend(mid,s,uid){const r=pushMsg('message',mid);bump(s.id,uid,{r:mid});membersOf(s).forEach(u=>{if(u.id!==uid&&online.get(u.id))bump(s.id,u.id,{d:mid})});pushStatus(s);return r}
function markDelivered(u){mine(u).forEach(s=>{const mx=(row('SELECT MAX(id) m FROM messages WHERE section_id=?',s.id)||{}).m||0;if(mx&&bump(s.id,u.id,{d:mx}))pushStatus(s)})}
const emitAll=ev=>io.emit(ev);

app.use(express.json({limit:'1mb'}));
const auth=(req,res,next)=>{const u=userFrom((req.headers.authorization||'').slice(7)||req.query.t);if(!u)return res.status(401).json({error:'Unauthorized'});req.user=u;next()};
const guard=(req,res,next)=>{const s=sec(req.params.id);if(!s||!can(req.user,s))return res.status(403).json({error:'No access'});req.sec=s;next()};
const gm=(req,res,next)=>{const m=row('SELECT * FROM messages WHERE id=?',req.params.mid);if(!m)return res.sendStatus(404);const s=sec(m.section_id);if(!s||!can(req.user,s))return res.sendStatus(403);req.m=m;req.sec=s;next()};
const staff=(...r)=>(req,res,next)=>r.includes(req.user.role)?next():res.status(403).json({error:'Not allowed'});

/* ---------- auth & people ---------- */
app.post('/api/login',(req,res)=>{const u=row('SELECT * FROM users WHERE email=?',(req.body.email||'').toLowerCase().trim());
  if(!u||!bcrypt.compareSync(req.body.password||'',u.pw))return res.status(401).json({error:'Wrong email or password'});res.json({token:sign(u),user:pub(u)})});
app.get('/api/me',auth,(req,res)=>res.json(pub(req.user)));
app.patch('/api/me',auth,(req,res)=>{const n=(req.body.name||req.user.name).trim()||req.user.name,a=(req.body.about??req.user.about).slice(0,140);
  run('UPDATE users SET name=?,about=? WHERE id=?',n,a,req.user.id);emitAll('users');res.json(pub(row('SELECT * FROM users WHERE id=?',req.user.id)))});
app.post('/api/me/password',auth,(req,res)=>{if(!bcrypt.compareSync(req.body.old||'',req.user.pw))return res.status(400).json({error:'Current password is wrong'});
  if((req.body.password||'').length<6)return res.status(400).json({error:'Use at least 6 characters'});run('UPDATE users SET pw=? WHERE id=?',bcrypt.hashSync(req.body.password,10),req.user.id);res.json({ok:1})});
app.get('/api/users',auth,(req,res)=>res.json(all('SELECT id,name,email,role,dept,about,last_seen FROM users').map(u=>({...u,online:!!online.get(u.id)}))));
app.post('/api/users',auth,staff('admin'),(req,res)=>{const{name,email,password,role='member',dept=''}=req.body;
  try{const r=run('INSERT INTO users(name,email,pw,role,dept) VALUES(?,?,?,?,?)',name,email.toLowerCase().trim(),bcrypt.hashSync(password,10),role,dept);emitAll('users');emitAll('sections');res.json({id:r.lastInsertRowid})}catch{res.status(400).json({error:'Email already exists'})}});

/* ---------- chats / sections ---------- */
app.get('/api/chats',auth,(req,res)=>{const u=req.user;
  const prefs=new Map(all('SELECT * FROM prefs WHERE user_id=?',u.id).map(p=>[p.section_id,p]));
  const unread=new Map(all(`SELECT m.section_id sid,COUNT(*) n FROM messages m LEFT JOIN receipts r ON r.section_id=m.section_id AND r.user_id=? WHERE m.user_id!=? AND m.deleted=0 AND m.id>COALESCE(r.read_id,0) GROUP BY m.section_id`,u.id,u.id).map(x=>[x.sid,x.n]));
  res.json(mine(u).map(s=>{
    const last=row(`SELECT m.id,m.body,m.user_id,m.created,m.deleted,m.file_kind,m.file_name,m.kind,au.name author FROM messages m JOIN users au ON au.id=m.user_id WHERE m.section_id=? AND m.id NOT IN (SELECT message_id FROM hidden WHERE user_id=?) ORDER BY m.id DESC LIMIT 1`,s.id,u.id);
    const p=prefs.get(s.id)||{};
    const o={id:s.id,slug:s.slug,name:s.name,kind:s.kind,parent_id:s.parent_id,dept:s.dept,descr:s.descr,announce:s.announce,icon:s.icon,last:null,unread:unread.get(s.id)||0,pinned:!!p.pinned,muted:!!p.muted,archived:!!p.archived};
    if(s.kind==='dm'){const peer=membersOf(s).find(x=>x.id!==u.id)||u;o.name=peer.name;o.peer={id:peer.id,name:peer.name,about:peer.about}}
    if(last)o.last={...last,status:last.user_id===u.id?statusOf(s,last.id,u.id):null};
    return o}))});
app.post('/api/dm',auth,(req,res)=>{const other=row('SELECT * FROM users WHERE id=?',req.body.user_id);if(!other||other.id===req.user.id)return res.status(400).json({error:'Pick a teammate'});
  const a=Math.min(other.id,req.user.id),b=Math.max(other.id,req.user.id),slug=`dm-${a}-${b}`;let s=row('SELECT * FROM sections WHERE slug=?',slug);
  if(!s){run(INS,slug,'dm','dm','',99,null,'dm','',0,'');s=row('SELECT * FROM sections WHERE slug=?',slug);run('INSERT INTO members VALUES(?,?)',s.id,a);run('INSERT INTO members VALUES(?,?)',s.id,b)}
  res.json({id:s.id})});
app.post('/api/sections',auth,staff('admin','manager'),(req,res)=>{const name=(req.body.name||'').trim();if(!name)return res.status(400).json({error:'Name required'});
  const parent=req.body.parent_id?sec(req.body.parent_id):null;if(req.body.parent_id&&(!parent||parent.kind!=='community'))return res.status(400).json({error:'Community not found'});
  const community=!parent&&req.body.kind==='community';if(community&&req.user.role!=='admin')return res.status(403).json({error:'Only admins can create communities'});
  const dept=req.user.role==='admin'&&['hr','finance'].includes(req.body.dept)?req.body.dept:'';
  const slug=uniqueSlug(slugify(parent?parent.slug+'-'+name:name));
  run(INS,slug,name,parent||community?'project':'dept',dept,parent?50:99,parent?parent.id:null,community?'community':'group',(req.body.descr||'').trim(),community?1:0,req.body.icon||(parent?'👥':''));
  const s=row('SELECT * FROM sections WHERE slug=?',slug);
  if(community)makeSubs(s);
  emitAll('sections');res.json({id:s.id})});
app.patch('/api/sections/:id',auth,staff('admin','manager'),guard,(req,res)=>{const n=(req.body.name||'').trim()||req.sec.name;
  run('UPDATE sections SET name=?,descr=? WHERE id=?',n,req.body.descr??req.sec.descr,req.sec.id);emitAll('sections');res.json({ok:1})});
function wipe(id){all('SELECT file_path FROM messages WHERE section_id=? AND file_path IS NOT NULL',id).forEach(f=>fs.rm(path.join(UP,f.file_path),()=>{}));
  const ids=all('SELECT id FROM messages WHERE section_id=?',id).map(x=>x.id).join(',');
  if(ids)['reactions','stars','hidden','votes'].forEach(t=>db.exec(`DELETE FROM ${t} WHERE message_id IN (${ids})`));
  ['messages','tasks','receipts','prefs','members'].forEach(t=>run(`DELETE FROM ${t} WHERE section_id=?`,id));run('DELETE FROM sections WHERE id=?',id)}
app.delete('/api/sections/:id',auth,staff('admin'),(req,res)=>{const id=+req.params.id;all('SELECT id FROM sections WHERE parent_id=?',id).forEach(k=>wipe(k.id));wipe(id);emitAll('sections');res.json({ok:1})});
app.get('/api/sections/:id/info',auth,guard,(req,res)=>{const s=req.sec;
  res.json({section:s,parent:s.parent_id?sec(s.parent_id):null,
    members:membersOf(s).map(u=>({id:u.id,name:u.name,about:u.about,role:u.role,dept:u.dept,online:!!online.get(u.id),last_seen:u.last_seen})),
    kids:s.kind==='community'?all('SELECT * FROM sections WHERE parent_id=? ORDER BY pos,id',s.id).filter(k=>can(req.user,k)):[],
    stars:row('SELECT COUNT(*) n FROM stars st JOIN messages m ON m.id=st.message_id WHERE st.user_id=? AND m.section_id=?',req.user.id,s.id).n})});
app.post('/api/prefs/:id',auth,guard,(req,res)=>{run('INSERT OR IGNORE INTO prefs(user_id,section_id) VALUES(?,?)',req.user.id,req.sec.id);
  ['pinned','muted','archived'].forEach(k=>{if(k in req.body)run(`UPDATE prefs SET ${k}=? WHERE user_id=? AND section_id=?`,req.body[k]?1:0,req.user.id,req.sec.id)});res.json({ok:1})});
app.post('/api/sections/:id/clear',auth,guard,(req,res)=>{run('INSERT OR IGNORE INTO hidden(user_id,message_id) SELECT ?,id FROM messages WHERE section_id=?',req.user.id,req.sec.id);res.json({ok:1})});

/* ---------- messages ---------- */
const kindOf=f=>/^image\//.test(f.mimetype)?'image':/^video\//.test(f.mimetype)?'video':/^audio\//.test(f.mimetype)?'audio':(f.mimetype==='application/pdf'||/\.pdf$/i.test(f.originalname))?'pdf':
  /\.(docx?|xlsx?|pptx?|txt|csv|odt|rtf)$/i.test(f.originalname)?'doc':'file';
const upload=multer({limits:{fileSize:100*1048576},storage:multer.diskStorage({destination:UP,filename:(q,f,cb)=>cb(null,crypto.randomBytes(12).toString('hex')+path.extname(f.originalname))})});
const URL_RE=/https?:\/\/[^\s<>"')]+/g;

app.get('/api/sections/:id/messages',auth,guard,(req,res)=>{const uid=req.user.id,sid=req.sec.id,L=60;let rows,more;
  if(req.query.around){const a=+req.query.around,older=all(MQ+` WHERE m.section_id=? AND m.id<? ${HID} ORDER BY m.id DESC LIMIT 30`,sid,a,uid).reverse(),newer=all(MQ+` WHERE m.section_id=? AND m.id>=? ${HID} ORDER BY m.id ASC LIMIT 70`,sid,a,uid);rows=older.concat(newer);more=older.length===30}
  else if(req.query.before){rows=all(MQ+` WHERE m.section_id=? AND m.id<? ${HID} ORDER BY m.id DESC LIMIT ${L}`,sid,+req.query.before,uid).reverse();more=rows.length===L}
  else{rows=all(MQ+` WHERE m.section_id=? ${HID} ORDER BY m.id DESC LIMIT ${L}`,sid,uid).reverse();more=rows.length===L}
  res.json({items:hydrate(rows,uid),more,th:thresholds(req.sec),my_read:(rcRow(sid,uid)||{}).read_id||0})});
app.post('/api/sections/:id/messages',auth,guard,upload.single('file'),(req,res)=>{const f=req.file,s=req.sec,b=req.body;
  const drop=()=>f&&fs.rm(f.path,()=>{});
  if(s.announce&&!isMgr(req.user)){drop();return res.status(403).json({error:'Only admins can send messages here'})}
  if(!f&&!(b.body||'').trim())return res.status(400).json({error:'Empty'});
  const name=f&&Buffer.from(f.originalname,'latin1').toString('utf8'),meta=f&&b.dur?JSON.stringify({dur:+b.dur||0}):null;
  const r=run('INSERT INTO messages(section_id,user_id,body,reply_to,file_name,file_path,file_kind,file_size,meta) VALUES(?,?,?,?,?,?,?,?,?)',s.id,req.user.id,(b.body||'').trim(),b.reply_to||null,name||null,f?f.filename:null,f?kindOf(f):null,f?f.size:null,meta);
  afterSend(r.lastInsertRowid,s,req.user.id);res.json(hydrate([raw(r.lastInsertRowid)],req.user.id)[0])});
app.post('/api/sections/:id/polls',auth,guard,(req,res)=>{const q=(req.body.question||'').trim(),o=(req.body.options||[]).map(x=>String(x).trim()).filter(Boolean).slice(0,12);
  if(!q||o.length<2)return res.status(400).json({error:'Add a question and at least 2 options'});
  if(req.sec.announce&&!isMgr(req.user))return res.status(403).json({error:'Only admins can send messages here'});
  const r=run("INSERT INTO messages(section_id,user_id,body,kind,meta) VALUES(?,?,?,'poll',?)",req.sec.id,req.user.id,q,JSON.stringify({options:o,multi:!!req.body.multi}));
  afterSend(r.lastInsertRowid,req.sec,req.user.id);res.json({ok:1})});
app.patch('/api/messages/:mid',auth,gm,(req,res)=>{const m=req.m,b=(req.body.body||'').trim();
  if(m.user_id!==req.user.id||m.deleted||m.kind!=='text'||m.file_path)return res.status(403).json({error:'You cannot edit this message'});
  if(Date.now()-dt(m.created)>15*60e3)return res.status(403).json({error:'Messages can be edited for 15 minutes'});if(!b)return res.status(400).json({error:'Empty'});
  run('UPDATE messages SET body=?,edited=1 WHERE id=?',b,m.id);pushMsg('message:update',m.id);res.json({ok:1})});
app.delete('/api/messages/:mid',auth,gm,(req,res)=>{const m=req.m,u=req.user;
  if(req.query.mode==='all'){if(!(u.role==='admin'||(m.user_id===u.id&&Date.now()-dt(m.created)<48*36e5)))return res.status(403).json({error:'You can no longer delete this for everyone'});
    if(m.file_path)fs.rm(path.join(UP,m.file_path),()=>{});
    run("UPDATE messages SET deleted=1,body='',file_name=NULL,file_path=NULL,file_kind=NULL,file_size=NULL,meta=NULL,pinned=0 WHERE id=?",m.id);run('DELETE FROM reactions WHERE message_id=?',m.id);pushMsg('message:update',m.id)}
  else run('INSERT OR IGNORE INTO hidden VALUES(?,?)',u.id,m.id);
  res.json({ok:1})});
app.post('/api/messages/:mid/pin',auth,gm,(req,res)=>{run('UPDATE messages SET pinned=1-pinned WHERE id=? AND deleted=0',req.m.id);pushMsg('message:update',req.m.id);res.json({ok:1})});
app.post('/api/messages/:mid/star',auth,gm,(req,res)=>{if(row('SELECT 1 FROM stars WHERE user_id=? AND message_id=?',req.user.id,req.m.id))run('DELETE FROM stars WHERE user_id=? AND message_id=?',req.user.id,req.m.id);else run('INSERT INTO stars VALUES(?,?)',req.user.id,req.m.id);
  toUser(req.user.id,'message:update',hydrate([raw(req.m.id)],req.user.id)[0]);res.json({ok:1})});
app.post('/api/messages/:mid/react',auth,gm,(req,res)=>{const e=req.body.emoji,cur=row('SELECT emoji FROM reactions WHERE message_id=? AND user_id=?',req.m.id,req.user.id);if(req.m.deleted)return res.sendStatus(400);
  if(!e||(cur&&cur.emoji===e))run('DELETE FROM reactions WHERE message_id=? AND user_id=?',req.m.id,req.user.id);else run('INSERT INTO reactions VALUES(?,?,?) ON CONFLICT(message_id,user_id) DO UPDATE SET emoji=excluded.emoji',req.m.id,req.user.id,e);
  pushMsg('message:update',req.m.id);res.json({ok:1})});
app.post('/api/messages/:mid/vote',auth,gm,(req,res)=>{const m=req.m;if(m.kind!=='poll'||m.deleted)return res.sendStatus(400);const meta=JSON.parse(m.meta),o=+req.body.opt;if(!(o>=0&&o<meta.options.length))return res.sendStatus(400);
  const has=row('SELECT 1 FROM votes WHERE message_id=? AND user_id=? AND opt=?',m.id,req.user.id,o);
  if(!meta.multi)run('DELETE FROM votes WHERE message_id=? AND user_id=?',m.id,req.user.id);
  if(has)run('DELETE FROM votes WHERE message_id=? AND user_id=? AND opt=?',m.id,req.user.id,o);else run('INSERT OR IGNORE INTO votes VALUES(?,?,?)',m.id,req.user.id,o);
  pushMsg('message:update',m.id);res.json({ok:1})});
app.post('/api/messages/:mid/forward',auth,gm,(req,res)=>{const m=req.m;if(m.deleted||m.kind==='poll')return res.status(400).json({error:'This message cannot be forwarded'});
  for(const id of req.body.section_ids||[]){const s=sec(id);if(!s||!can(req.user,s)||(s.announce&&!isMgr(req.user)))continue;
    let fp=null;if(m.file_path){fp=crypto.randomBytes(12).toString('hex')+path.extname(m.file_path);try{fs.copyFileSync(path.join(UP,m.file_path),path.join(UP,fp))}catch{fp=null}}
    const r=run('INSERT INTO messages(section_id,user_id,body,file_name,file_path,file_kind,file_size,forwarded,meta) VALUES(?,?,?,?,?,?,?,1,?)',s.id,req.user.id,m.body,fp?m.file_name:null,fp,fp?m.file_kind:null,fp?m.file_size:null,fp?m.meta:null);
    afterSend(r.lastInsertRowid,s,req.user.id)}
  res.json({ok:1})});
app.get('/api/messages/:mid/info',auth,gm,(req,res)=>{const m=req.m,rows=all('SELECT * FROM receipts WHERE section_id=?',m.section_id);
  const out=membersOf(req.sec).filter(u=>u.id!==m.user_id).map(u=>{const r=rows.find(x=>x.user_id===u.id)||{delivered_id:0,read_id:0};return{id:u.id,name:u.name,read:r.read_id>=m.id,delivered:r.delivered_id>=m.id}});
  res.json({created:m.created,people:out})});
app.get('/api/starred',auth,(req,res)=>{const ids=mine(req.user).map(s=>s.id);if(!ids.length)return res.json([]);
  const rows=all(MQ.replace('FROM messages m','FROM stars st JOIN messages m ON m.id=st.message_id').replace('SELECT m.*','SELECT m.*,s.name section,p.name community').replace('JOIN users u ON u.id=m.user_id','JOIN users u ON u.id=m.user_id JOIN sections s ON s.id=m.section_id LEFT JOIN sections p ON p.id=s.parent_id')+` WHERE st.user_id=? AND m.deleted=0 AND m.section_id IN (${ids.join(',')}) ORDER BY m.id DESC`,req.user.id);
  const h=hydrate(rows,req.user.id);res.json(h.map((m,i)=>({...m,section:rows[i].section,community:rows[i].community})))});

app.get('/api/sections/:id/files',auth,guard,(req,res)=>res.json(hydrate(all(MQ+` WHERE m.section_id=? AND m.file_path IS NOT NULL AND m.deleted=0 AND m.file_kind!='audio' ${HID} ORDER BY m.id DESC`,req.params.id,req.user.id),req.user.id)));
app.get('/api/sections/:id/links',auth,guard,(req,res)=>{const out=[];
  all(MQ+` WHERE m.section_id=? AND m.deleted=0 AND m.body LIKE "%http%" ${HID} ORDER BY m.id DESC`,req.params.id,req.user.id).forEach(m=>(m.body.match(URL_RE)||[]).forEach(url=>out.push({url,author:m.author,created:m.created,message_id:m.id})));res.json(out)});

/* ---------- tasks ---------- */
const TQ=`SELECT t.*,u.name assignee,cb.name assigned_by FROM tasks t LEFT JOIN users u ON u.id=t.assignee_id LEFT JOIN users cb ON cb.id=t.created_by`;
const emitTasks=s=>membersOf(s).forEach(u=>toUser(u.id,'tasks',{section_id:s.id}));
app.get('/api/tasks',auth,(req,res)=>{const ids=mine(req.user).map(s=>s.id);if(!ids.length)return res.json([]);
  res.json(all(`SELECT t.*,u.name assignee,cb.name assigned_by,s.name section,p.name community FROM tasks t LEFT JOIN users u ON u.id=t.assignee_id LEFT JOIN users cb ON cb.id=t.created_by JOIN sections s ON s.id=t.section_id LEFT JOIN sections p ON p.id=s.parent_id WHERE t.section_id IN (${ids.join(',')}) ORDER BY t.id DESC`))});
app.get('/api/sections/:id/tasks',auth,guard,(req,res)=>res.json(all(TQ+' WHERE t.section_id=? ORDER BY t.id DESC',req.params.id)));
app.post('/api/sections/:id/tasks',auth,guard,(req,res)=>{const b=req.body;if(!(b.title||'').trim())return res.status(400).json({error:'Title required'});
  const r=run('INSERT INTO tasks(section_id,title,assignee_id,due,message_id,created_by) VALUES(?,?,?,?,?,?)',req.sec.id,b.title.trim(),b.assignee_id||null,b.due||null,b.message_id||null,req.user.id);
  emitTasks(req.sec);res.json(row(TQ+' WHERE t.id=?',r.lastInsertRowid))});
app.patch('/api/tasks/:tid',auth,(req,res)=>{const t=row('SELECT * FROM tasks WHERE id=?',req.params.tid),s=t&&sec(t.section_id);if(!t||!can(req.user,s))return res.sendStatus(403);
  const b={...t,...req.body};run('UPDATE tasks SET title=?,assignee_id=?,due=?,status=? WHERE id=?',b.title,b.assignee_id||null,b.due||null,b.status,t.id);emitTasks(s);res.json({ok:1})});
app.delete('/api/tasks/:tid',auth,(req,res)=>{const t=row('SELECT * FROM tasks WHERE id=?',req.params.tid),s=t&&sec(t.section_id);if(!t||!can(req.user,s))return res.sendStatus(403);
  run('DELETE FROM tasks WHERE id=?',t.id);emitTasks(s);res.json({ok:1})});

/* ---------- private personal workspace (to-do list, notes, tasks assigned) ---------- */
app.get('/api/personal/todos',auth,(req,res)=>res.json(all(`SELECT * FROM personal_todos WHERE user_id=? ORDER BY done ASC, CASE priority WHEN 'high' THEN 0 WHEN 'normal' THEN 1 ELSE 2 END, id DESC`,req.user.id)));
app.post('/api/personal/todos',auth,(req,res)=>{const title=(req.body.title||'').trim();if(!title)return res.status(400).json({error:'To-do item cannot be empty'});
  const priority=['low','normal','high'].includes(req.body.priority)?req.body.priority:'normal';
  const due=String(req.body.due||'').slice(0,20);
  const r=run('INSERT INTO personal_todos(user_id,title,due,priority) VALUES(?,?,?,?)',req.user.id,title.slice(0,300),due,priority);
  toUser(req.user.id,'personal:todos');res.json(row('SELECT * FROM personal_todos WHERE id=?',r.lastInsertRowid))});
app.patch('/api/personal/todos/:id',auth,(req,res)=>{const cur=row('SELECT * FROM personal_todos WHERE id=? AND user_id=?',req.params.id,req.user.id);if(!cur)return res.sendStatus(404);
  const title=req.body.title!==undefined?(String(req.body.title).trim()||cur.title).slice(0,300):cur.title;
  const done=req.body.done!==undefined?(req.body.done?1:0):cur.done;
  const due=req.body.due!==undefined?String(req.body.due||'').slice(0,20):cur.due;
  const priority=['low','normal','high'].includes(req.body.priority)?req.body.priority:cur.priority;
  run('UPDATE personal_todos SET title=?,done=?,due=?,priority=? WHERE id=? AND user_id=?',title,done,due,priority,cur.id,req.user.id);
  toUser(req.user.id,'personal:todos');res.json(row('SELECT * FROM personal_todos WHERE id=?',cur.id))});
app.delete('/api/personal/todos/:id',auth,(req,res)=>{const r=run('DELETE FROM personal_todos WHERE id=? AND user_id=?',req.params.id,req.user.id);if(!r.changes)return res.sendStatus(404);
  toUser(req.user.id,'personal:todos');res.json({ok:1})});

app.get('/api/personal/notes',auth,(req,res)=>res.json(all('SELECT * FROM personal_notes WHERE user_id=? ORDER BY pinned DESC, updated DESC, id DESC',req.user.id)));
app.post('/api/personal/notes',auth,(req,res)=>{const title=String(req.body.title||'').trim().slice(0,200),body=String(req.body.body||'').trim().slice(0,10000);
  if(!title&&!body)return res.status(400).json({error:'Add a title or note text'});
  const pinned=req.body.pinned?1:0;
  const r=run('INSERT INTO personal_notes(user_id,title,body,pinned) VALUES(?,?,?,?)',req.user.id,title||'Untitled note',body,pinned);
  toUser(req.user.id,'personal:notes');res.json(row('SELECT * FROM personal_notes WHERE id=?',r.lastInsertRowid))});
app.patch('/api/personal/notes/:id',auth,(req,res)=>{const cur=row('SELECT * FROM personal_notes WHERE id=? AND user_id=?',req.params.id,req.user.id);if(!cur)return res.sendStatus(404);
  const title=req.body.title!==undefined?(String(req.body.title).trim()||'Untitled note').slice(0,200):cur.title;
  const body=req.body.body!==undefined?String(req.body.body).slice(0,10000):cur.body;
  const pinned=req.body.pinned!==undefined?(req.body.pinned?1:0):cur.pinned;
  run('UPDATE personal_notes SET title=?,body=?,pinned=?,updated=CURRENT_TIMESTAMP WHERE id=? AND user_id=?',title,body,pinned,cur.id,req.user.id);
  toUser(req.user.id,'personal:notes');res.json(row('SELECT * FROM personal_notes WHERE id=?',cur.id))});
app.delete('/api/personal/notes/:id',auth,(req,res)=>{const r=run('DELETE FROM personal_notes WHERE id=? AND user_id=?',req.params.id,req.user.id);if(!r.changes)return res.sendStatus(404);
  toUser(req.user.id,'personal:notes');res.json({ok:1})});

app.get('/api/personal/assigned-tasks',auth,(req,res)=>{const secs=mine(req.user),ids=secs.map(s=>s.id);if(!ids.length)return res.json([]);
  const secMap=new Map(secs.map(s=>[s.id,s]));
  const rows=all(`SELECT t.*,u.name assignee,cb.name assigned_by,s.name section,s.kind section_kind,p.name community FROM tasks t
    LEFT JOIN users u ON u.id=t.assignee_id LEFT JOIN users cb ON cb.id=t.created_by
    JOIN sections s ON s.id=t.section_id LEFT JOIN sections p ON p.id=s.parent_id
    WHERE t.assignee_id=? AND t.section_id IN (${ids.join(',')})
    ORDER BY CASE t.status WHEN 'progress' THEN 0 WHEN 'todo' THEN 1 ELSE 2 END, CASE WHEN COALESCE(t.due,'')='' THEN 1 ELSE 0 END, t.due ASC, t.id DESC`,req.user.id);
  res.json(rows.map(r=>{const s=secMap.get(r.section_id);
    if(r.section_kind==='dm'&&s){const peer=membersOf(s).find(x=>x.id!==req.user.id)||req.user;return{...r,section:'DM · '+peer.name}}
    return r}))});

/* ---------- Multi-brand template emailer (Bharat Connect, Bharat Mahotsav, Airwalks) ---------- */
const EMAIL_BRANDS={
  'bharat-connect':{
    id:'bharat-connect',
    name:'Bharat Connect',
    teamName:'Team Bharat Connect',
    from_email:'info@bharatconnect.live',
    website:'www.bharatconnect.live',
    websiteUrl:'https://bharatconnect.live/',
    phone:'+91 92174 00624',
    headerFile:'header.png',
    footerFile:'footer.png',
    primary:'#0B3A8C',
    accent:'#F47216',
    footerBg:'#030E2B',
    footerInk:'#FFD27A',
    footerBorder:'#F5A623',
    copyright:'© 2026 Bharat Connect. All rights reserved.',
  },
  'bharat-mahotsav':{
    id:'bharat-mahotsav',
    name:'Bharat Mahotsav',
    teamName:'Team Bharat Mahotsav',
    from_email:'cr@bharatmahotsav.net',
    website:'www.bharatmahotsavfestivals.com',
    websiteUrl:'https://www.bharatmahotsavfestivals.com/',
    phone:'',
    headerFile:'bharat-mahotsav-header.png',
    footerFile:'bharat-mahotsav-footer.png',
    primary:'#142629',
    accent:'#D97706',
    footerBg:'#0E1A1D',
    footerInk:'#FFD27A',
    footerBorder:'#F5A623',
    copyright:'© 2026 Bharat Mahotsav Festivals. All rights reserved.',
  },
  airwalks:{
    id:'airwalks',
    name:'Airwalks',
    teamName:'Team Airwalks',
    from_email:'cr@bharatmahotsav.net',
    website:'www.airwalks.in',
    websiteUrl:'https://www.airwalks.in/',
    phone:'',
    headerFile:'airwalks-header.png',
    footerFile:'airwalks-footer.png',
    primary:'#18181B',
    accent:'#C8102E',
    footerBg:'#120A0D',
    footerInk:'#FCA5A5',
    footerBorder:'#C8102E',
    copyright:'© 2026 Airwalks. All rights reserved.',
  },
};
const DEFAULT_BC_FROM='info@bharatconnect.live';
const smtpKey=em=>'smtp_account:'+String(em||DEFAULT_BC_FROM).toLowerCase().trim();
function getSmtp(brandOrEmail){
  const bm=EMAIL_BRANDS[brandOrEmail];
  const targetEmail=bm?bm.from_email:String(brandOrEmail||DEFAULT_BC_FROM).toLowerCase().trim()||DEFAULT_BC_FROM;
  let saved={};
  try{
    let r=row('SELECT v FROM meta WHERE k=?',smtpKey(targetEmail));
    if((!r||!r.v)&&targetEmail===DEFAULT_BC_FROM)r=row("SELECT v FROM meta WHERE k='bc_smtp_config'");
    if(r&&r.v)saved=JSON.parse(r.v);
  }catch{}
  const host=saved.host||process.env.SMTP_HOST||'smtp.gmail.com';
  const port=Number(saved.port||process.env.SMTP_PORT||465);
  const secure=saved.secure!==undefined?!!saved.secure:(process.env.SMTP_SECURE?process.env.SMTP_SECURE!=='false':port===465);
  const user=saved.user||targetEmail;
  const pass=saved.pass||(targetEmail===DEFAULT_BC_FROM?process.env.SMTP_PASS||'':'');
  const from_email=saved.from_email||targetEmail;
  const from_name=saved.from_name||(bm?bm.teamName:'Team Bharat Connect');
  return{host,port,secure,user,pass,from_email,from_name,configured:!!(host&&user&&pass)};
}
function escHtml(s){return String(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function safeUrl(u){const s=String(u||'').trim();return /^https?:\/\//i.test(s)?s:''}
function linkifyEmailHtml(s,color='#0B3A8C'){
  const str=String(s||'');
  const re=/(https?:\/\/[^\s<>"')]+|www\.[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(?:\/[^\s<>"')]*)?)|([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})|(\+\d[\d\s-]{7,14}\d)/g;
  let out='',last=0,m;
  while((m=re.exec(str))!==null){
    out+=escHtml(str.slice(last,m.index));
    let raw=m[0],trail='';
    if(!m[3]){const t=raw.match(/[.,;:!?]+$/);if(t){trail=t[0];raw=raw.slice(0,-trail.length)}}
    if(m[1]){
      const href=raw.startsWith('http')?raw:'https://'+raw;
      out+=`<a href="${escHtml(href)}" target="_blank" style="color: ${color}; text-decoration: underline;">${escHtml(raw)}</a>${escHtml(trail)}`;
    }else if(m[2]){
      out+=`<a href="mailto:${escHtml(raw)}" style="color: ${color}; text-decoration: underline;">${escHtml(raw)}</a>${escHtml(trail)}`;
    }else if(m[3]){
      out+=`<a href="tel:${escHtml(raw.replace(/[\s-]+/g,''))}" style="color: ${color}; text-decoration: underline;">${escHtml(raw)}</a>`;
    }
    last=m.index+m[0].length;
  }
  return out+escHtml(str.slice(last));
}
function renderBodyHtml(text,linkColor='#0B3A8C'){
  const blocks=String(text||'').trim().split(/\n\s*\n/).filter(Boolean);
  if(!blocks.length)return '<p style="margin:0 0 16px 0;font-size:15px;color:#6b7280;font-style:italic;">Write your email content and it will automatically appear here…</p>';
  return blocks.map(blk=>{
    const lines=blk.split('\n').map(l=>l.trim()).filter(Boolean);
    if(lines.every(l=>/^[-*•]\s+/.test(l))){
      return '<ul style="margin:0 0 16px 0;padding-left:20px;font-size:15px;color:#333333;">'+lines.map(l=>`<li style="margin:0 0 6px 0;">${linkifyEmailHtml(l.replace(/^[-*•]\s+/,''),linkColor)}</li>`).join('')+'</ul>';
    }
    return `<p style="margin:0 0 16px 0;font-size:15px;color:#333333;">${lines.map(l=>linkifyEmailHtml(l,linkColor)).join('<br />')}</p>`;
  }).join('');
}
function renderHeadingHtml(text,accent='#F47216'){
  const words=String(text||'').trim().split(/\s+/).filter(Boolean);
  if(!words.length)return `<span style="color: ${accent};">Update</span>`;
  if(words.length===1)return `<span style="color: ${accent};">${escHtml(words[0])}</span>`;
  const last=words.pop();
  return `${escHtml(words.join(' '))} <span style="color: ${accent};">${escHtml(last)}</span>`;
}
function renderBoxHtml(text,accent='#F47216',linkColor='#0B3A8C'){
  const lines=String(text||'').split('\n').map(l=>l.trim()).filter(Boolean);
  if(!lines.length)return '';
  const items=lines.map(l=>{
    const clean=l.replace(/^[-*•]\s*/,'');
    const idx=clean.indexOf(':');
    if(idx>0&&idx<40&&!/^https?$/i.test(clean.slice(0,idx))){
      return `<strong>&bull; ${escHtml(clean.slice(0,idx+1))}</strong> ${linkifyEmailHtml(clean.slice(idx+1).trim(),linkColor)}`;
    }
    return `<strong>&bull;</strong> ${linkifyEmailHtml(clean,linkColor)}`;
  }).join('<br />\n                    ');
  return `<!-- Highlight / Status Box -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #F8F9FC; border-left: 4px solid ${accent}; margin: 0 0 24px 0;">
                <tr>
                  <td style="padding: 14px 18px; font-size: 14px; color: #1B1F2A; line-height: 1.7;">
                    ${items}
                  </td>
                </tr>
              </table>`;
}
function buildBrandEmailHtml({brand='bharat-connect',heading='',subject='',to_name='{{to_name}}',body='',highlight_box='',cta_label='',cta_url='',support_note='',signature='',from_email,headerSrc='cid:brand-header',footerSrc='cid:brand-footer'}){
  const bm=EMAIL_BRANDS[brand]||EMAIL_BRANDS['bharat-connect'];
  const sender=from_email||bm.from_email;
  const hText=heading.trim()||subject.trim()||`${bm.name} Update`;
  const url=safeUrl(cta_url);
  const recipient=(to_name||'').trim()||'{{to_name}}';
  const sigLines=String(signature||`With best regards,\n${bm.teamName}`).trim().split('\n');
  const sigHtml=sigLines.map((l,i)=>i===sigLines.length-1?`<strong style="color: ${bm.primary};">${linkifyEmailHtml(l,bm.accent)}</strong>`:linkifyEmailHtml(l,bm.accent)).join('<br />\n                ');
  const noteTrim=String(support_note||'').trim();
  const phonePart=bm.phone?`&nbsp;&nbsp;|&nbsp;&nbsp;<a href="tel:${escHtml(bm.phone.replace(/\s+/g,''))}" style="color: ${bm.footerInk}; text-decoration: none;">${escHtml(bm.phone)}</a>`:'';
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escHtml(subject.trim()||hText)} - ${escHtml(bm.name)}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #EEF1F7; font-family: Arial, Helvetica, sans-serif; color: #1B1F2A;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #EEF1F7; padding: 24px 10px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="max-width: 600px; width: 100%; background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 12px rgba(6, 26, 69, 0.12);">

          <!-- Header Image -->
          <tr>
            <td align="center" style="padding: 0;">
              <a href="${escHtml(bm.websiteUrl)}" target="_blank" style="display: block; text-decoration: none; border: 0;"><img src="${headerSrc}" alt="${escHtml(bm.name)}" width="600" style="display: block; width: 100%; max-width: 600px; height: auto; border: 0;" /></a>
            </td>
          </tr>

          <!-- Main Email Body -->
          <tr>
            <td style="padding: 32px 40px 28px 40px; text-align: left; line-height: 1.6;">
              <h1 style="margin: 0 0 18px 0; font-size: 24px; color: ${bm.primary}; text-align: center; font-family: Georgia, serif;">
                <a href="${escHtml(bm.websiteUrl)}" target="_blank" style="color: ${bm.primary}; text-decoration: none;">${renderHeadingHtml(hText,bm.accent)}</a>
              </h1>

              <p style="margin: 0 0 16px 0; font-size: 15px; color: #1B1F2A;">
                Dear <strong>${escHtml(recipient)}</strong>,
              </p>

              ${renderBodyHtml(body,bm.accent)}

              ${renderBoxHtml(highlight_box,bm.accent,bm.primary)}

              ${cta_label.trim()&&url?`<!-- CTA Button -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin: 0 0 24px 0;">
                <tr>
                  <td align="center">
                    <a href="${escHtml(url)}" target="_blank" style="display: inline-block; padding: 13px 30px; background-color: ${bm.accent}; color: #ffffff; text-decoration: none; font-size: 15px; font-weight: bold; border-radius: 6px; border-bottom: 3px solid ${bm.primary};">
                      ${escHtml(cta_label.trim())}
                    </a>
                  </td>
                </tr>
              </table>`:''}

              ${noteTrim?`<!-- Support Note -->
              <p style="margin: 0 0 20px 0; font-size: 13px; color: #5B6478; background-color: #FFFAF3; border: 1px solid #F2DFB8; padding: 12px 15px; border-radius: 4px;">
                <em>${linkifyEmailHtml(noteTrim,bm.accent)} <a href="mailto:${escHtml(sender)}" style="color: ${bm.accent}; text-decoration: underline;">${escHtml(sender)}</a>.</em>
              </p>`:''}

              <p style="margin: 0; font-size: 15px; color: #1B1F2A;">
                ${sigHtml}
              </p>
            </td>
          </tr>

          <!-- Footer Image -->
          <tr>
            <td align="center" style="padding: 0;">
              <a href="${escHtml(bm.websiteUrl)}" target="_blank" style="display: block; text-decoration: none; border: 0;"><img src="${footerSrc}" alt="${escHtml(bm.name)} Footer" width="600" style="display: block; width: 100%; max-width: 600px; height: auto; border: 0;" /></a>
            </td>
          </tr>

          <!-- Contact Footer Bar -->
          <tr>
            <td align="center" style="background-color: ${bm.footerBg}; padding: 14px 20px; color: ${bm.footerInk}; font-size: 12px; border-top: 1px solid ${bm.footerBorder};">
              <a href="${escHtml(bm.websiteUrl)}" target="_blank" style="color: ${bm.footerInk}; text-decoration: none;">${escHtml(bm.website)}</a>
              &nbsp;&nbsp;|&nbsp;&nbsp;
              <a href="mailto:${escHtml(sender)}" style="color: ${bm.footerInk}; text-decoration: none;">${escHtml(sender)}</a>
              ${phonePart}
            </td>
          </tr>

        </table>

        <p style="margin: 14px 0 0 0; font-size: 12px; color: #777777; text-align: center;">
          <a href="${escHtml(bm.websiteUrl)}" target="_blank" style="color: #777777; text-decoration: none;">${escHtml(bm.copyright)}</a>
        </p>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
function makeTransport(cfg){
  return nodemailer.createTransport({host:cfg.host,port:cfg.port,secure:cfg.secure,auth:{user:cfg.user,pass:cfg.pass}});
}
app.get('/api/emailer/config',auth,(req,res)=>{
  const c=getSmtp(req.query.email||req.query.brand);
  res.json({configured:c.configured,host:c.host,port:c.port,secure:c.secure,user:c.user,from_email:c.from_email,from_name:c.from_name});
});
app.post('/api/emailer/config',auth,staff('admin','manager'),(req,res)=>{
  const b=req.body||{},cur=getSmtp(b.from_email||b.user||b.brand);
  const from_email=String(b.from_email??cur.from_email).trim()||DEFAULT_BC_FROM;
  const user=String(b.user??cur.user).trim()||from_email;
  const next={
    host:String(b.host??cur.host).trim(),
    port:Number(b.port||cur.port||465),
    secure:b.secure!==undefined?!!b.secure:Number(b.port||cur.port||465)===465,
    user,
    pass:b.pass?String(b.pass):cur.pass,
    from_email,
    from_name:String(b.from_name??cur.from_name).trim()||'Team Bharat Connect',
  };
  run('INSERT OR REPLACE INTO meta(k,v) VALUES(?,?)',smtpKey(from_email),JSON.stringify(next));
  if(user.toLowerCase()!==from_email.toLowerCase())run('INSERT OR REPLACE INTO meta(k,v) VALUES(?,?)',smtpKey(user),JSON.stringify(next));
  res.json({ok:1,configured:!!(next.host&&next.user&&next.pass),host:next.host,port:next.port,secure:next.secure,user:next.user,from_email:next.from_email,from_name:next.from_name});
});
app.post('/api/emailer/test',auth,staff('admin','manager'),async(req,res)=>{
  const b=req.body||{},cfg=getSmtp(b.email||b.brand);
  if(!cfg.configured)return res.status(400).json({error:'SMTP host, user, and password are required first.'});
  try{await makeTransport(cfg).verify();res.json({ok:1})}catch(e){res.status(400).json({error:e.message||'SMTP verification failed'})}
});
app.get('/api/emailer/logs',auth,(req,res)=>{
  const brand=req.query.brand;
  if(brand&&EMAIL_BRANDS[brand])return res.json(all('SELECT l.*,u.name sent_by FROM email_logs l LEFT JOIN users u ON u.id=l.user_id WHERE COALESCE(l.brand,\'bharat-connect\')=? ORDER BY l.id DESC LIMIT 50',brand));
  res.json(all('SELECT l.*,u.name sent_by FROM email_logs l LEFT JOIN users u ON u.id=l.user_id ORDER BY l.id DESC LIMIT 50'));
});
app.post('/api/emailer/send',auth,async(req,res)=>{
  const b=req.body||{},brand=EMAIL_BRANDS[b.brand]?b.brand:'bharat-connect',bm=EMAIL_BRANDS[brand];
  const from_email=String(b.from_email||bm.from_email).trim()||bm.from_email;
  const cfg=getSmtp(from_email);
  const from_name=String(b.from_name||bm.teamName||cfg.from_name).trim()||bm.teamName;
  const to=String(b.to||'').trim(),cc=String(b.cc||'').trim(),bcc=String(b.bcc||'').trim();
  const subject=String(b.subject||'').trim(),body=String(b.body||'').trim();
  const template_id=String(b.template_id||'default'),heading=String(b.heading||'').trim(),to_name=String(b.to_name||'').trim(),highlight_box=String(b.highlight_box||'').trim(),cta_label=String(b.cta_label||'').trim(),cta_url=String(b.cta_url||'').trim(),support_note=String(b.support_note||'').trim(),signature=String(b.signature||'').trim();
  if(!to)return res.status(400).json({error:'Recipient email (To) is required'});
  if(!subject)return res.status(400).json({error:'Subject is required'});
  if(!body)return res.status(400).json({error:'Email content cannot be empty'});
  if(!cfg.configured)return res.status(400).json({error:`SMTP is not configured yet for ${from_email}. Open Setup SMTP to add its password.`});
  const html=buildBrandEmailHtml({brand,heading,subject,to_name,body,highlight_box,cta_label,cta_url,support_note,signature,from_email,headerSrc:'cid:brand-header',footerSrc:'cid:brand-footer'});
  const text=`${heading||subject}\n\nDear ${to_name||'Sir/Madam'},\n\n${body}${highlight_box?'\n\n'+highlight_box:''}${cta_label&&cta_url?`\n\n${cta_label}: ${cta_url}`:''}\n\n${signature||`With best regards,\n${bm.teamName}`}`;
  const findAsset=f=>[path.join(__dirname,'../client/dist/emailer',f),path.join(__dirname,'../client/public/emailer',f)].find(p=>fs.existsSync(p));
  const hdrPath=findAsset(bm.headerFile),ftrPath=findAsset(bm.footerFile);
  const attachments=[...(hdrPath?[{filename:bm.headerFile,path:hdrPath,cid:'brand-header'}]:[]),...(ftrPath?[{filename:bm.footerFile,path:ftrPath,cid:'brand-footer'}]:[])];
  try{
    const info=await makeTransport(cfg).sendMail({
      from:`"${from_name.replace(/"/g,'')}" <${from_email}>`,
      replyTo:from_email,
      to,cc:cc||undefined,bcc:bcc||undefined,subject,text,html,attachments,
    });
    const r=run('INSERT INTO email_logs(user_id,sender,to_addr,cc_addr,bcc_addr,subject,template_id,heading,body,cta_label,cta_url,signature,status,to_name,highlight_box,support_note,brand) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
      req.user.id,from_email,to,cc,bcc,subject,template_id,heading,body,cta_label,cta_url,signature,'sent',to_name,highlight_box,support_note,brand);
    res.json({ok:1,messageId:info.messageId,log:row('SELECT l.*,u.name sent_by FROM email_logs l LEFT JOIN users u ON u.id=l.user_id WHERE l.id=?',r.lastInsertRowid)});
  }catch(e){
    run('INSERT INTO email_logs(user_id,sender,to_addr,cc_addr,bcc_addr,subject,template_id,heading,body,cta_label,cta_url,signature,status,error,to_name,highlight_box,support_note,brand) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
      req.user.id,from_email,to,cc,bcc,subject,template_id,heading,body,cta_label,cta_url,signature,'failed',e.message||'Send failed',to_name,highlight_box,support_note,brand);
    res.status(500).json({error:e.message||'Failed to send email'});
  }
});

/* ---------- search ---------- */
app.get('/api/search',auth,(req,res)=>{const q=(req.query.q||'').trim();if(q.length<2)return res.json([]);
  let ids=mine(req.user).map(s=>s.id);if(req.query.section)ids=ids.filter(i=>i===+req.query.section);if(!ids.length)return res.json([]);
  const like=`%${q.replace(/[%_]/g,'')}%`;
  res.json(all(`SELECT m.id,m.section_id,m.body,m.file_name,m.created,u.name author,s.name section,p.name community FROM messages m JOIN users u ON u.id=m.user_id JOIN sections s ON s.id=m.section_id LEFT JOIN sections p ON p.id=s.parent_id
   WHERE m.section_id IN (${ids.join(',')}) AND m.deleted=0 AND (m.body LIKE ? OR m.file_name LIKE ?) ${HID} ORDER BY m.id DESC LIMIT 50`,like,like,req.user.id))});

app.use('/uploads',auth,express.static(UP,{setHeaders:r=>r.setHeader('Cache-Control','private, max-age=86400')}));
const DIST=path.join(__dirname,'../client/dist');
if(fs.existsSync(DIST)){app.use(express.static(DIST));app.get('*',(q,r)=>r.sendFile(path.join(DIST,'index.html')))}

io.use((s,next)=>{const u=userFrom(s.handshake.auth.token);if(!u)return next(new Error('auth'));s.user=u;next()});
io.on('connection',s=>{const u=s.user,uid=u.id;s.join('u:'+uid);online.set(uid,(online.get(uid)||0)+1);
  if(online.get(uid)===1)io.emit('presence',{user_id:uid,online:true});
  markDelivered(u);
  s.on('typing',({id,kind}={})=>{const x=sec(id);if(!x||!can(u,x))return;membersOf(x).forEach(m=>m.id!==uid&&toUser(m.id,'typing',{id:x.id,user_id:uid,name:u.name,kind:kind||'typing'}))});
  s.on('read',({id,upto}={})=>{const x=sec(id);if(!x||!can(u,x))return;const mx=(row('SELECT MAX(id) m FROM messages WHERE section_id=?',x.id)||{}).m||0;
    if(bump(x.id,uid,{r:Math.min(+upto||mx,mx)}))pushStatus(x);toUser(uid,'chat:read',{section_id:x.id})});
  s.on('disconnect',()=>{const n=(online.get(uid)||1)-1;if(n>0)online.set(uid,n);else{online.delete(uid);const ls=new Date().toISOString().replace('T',' ').slice(0,19);run('UPDATE users SET last_seen=? WHERE id=?',ls,uid);io.emit('presence',{user_id:uid,online:false,last_seen:ls})}})});
server.listen(PORT,()=>console.log('BMF HUB on http://localhost:'+PORT+'  (login: admin@office.local / admin123)'));
