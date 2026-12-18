export let TOKEN=localStorage.getItem('token')||'';
export const setToken=t=>{TOKEN=t||'';t?localStorage.setItem('token',t):localStorage.removeItem('token')};
export const api=async(p,method='GET',body)=>{const o={method,headers:{Authorization:'Bearer '+TOKEN}};
  if(body instanceof FormData)o.body=body;else if(body){o.body=JSON.stringify(body);o.headers['Content-Type']='application/json'}
  const r=await fetch('/api'+p,o);const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'Something went wrong');return d};
export const furl=m=>`/uploads/${m.file_path}?t=${TOKEN}`;
export const URL_RE=/https?:\/\/[^\s<>"')]+/g;
export const COLORS=['#e57373','#ba68c8','#7986cb','#29b6f6','#26a69a','#66bb6a','#ffa726','#a1887f','#ec407a','#8e7cc3','#06cf9c','#53bdeb'];
export const colorOf=s=>COLORS[[...(s||'')].reduce((a,c)=>a+c.charCodeAt(0),0)%COLORS.length];
export const ini=n=>(n||'?').split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase();
export const dt=d=>new Date(String(d).replace(' ','T')+'Z');
export const hm=d=>dt(d).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
const daysAgo=d=>Math.round((new Date(new Date().toDateString())-new Date(dt(d).toDateString()))/864e5);
export const dayLabel=d=>{const n=daysAgo(d);return n===0?'Today':n===1?'Yesterday':n<7?dt(d).toLocaleDateString([],{weekday:'long'}):dt(d).toLocaleDateString([],{day:'numeric',month:'long',year:'numeric'})};
export const listTime=d=>{const n=daysAgo(d);return n===0?hm(d):n===1?'Yesterday':n<7?dt(d).toLocaleDateString([],{weekday:'long'}):dt(d).toLocaleDateString([],{day:'2-digit',month:'2-digit',year:'numeric'})};
export const seenText=u=>{if(!u)return'';if(u.online)return'online';if(!u.last_seen)return'';const n=daysAgo(u.last_seen);
  return 'last seen '+(n===0?'today at '+hm(u.last_seen):n===1?'yesterday at '+hm(u.last_seen):'on '+dt(u.last_seen).toLocaleDateString([],{day:'numeric',month:'short'}))};
export const sz=n=>n>1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round((n||0)/1024))+' KB';
export const fmtDur=s=>{s=Math.round(s||0);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
export const urlInfo=u=>{try{const x=new URL(u);return{host:x.hostname.replace(/^www\./,''),path:x.pathname==='/'?'':x.pathname}}catch{return{host:u,path:''}}};
export const preview=m=>{if(!m)return'';if(m.deleted)return'🚫 This message was deleted';if(m.kind==='poll')return'📊 '+m.body;
  const k=m.file_kind;if(k==='image')return'📷 '+(m.body||'Photo');if(k==='video')return'🎥 '+(m.body||'Video');if(k==='audio')return'🎤 Voice message';if(k)return'📄 '+(m.file_name||'Document');return m.body};
export const chatName=(c,all)=>{if(!c)return'';const p=c.parent_id&&all.find(x=>x.id===c.parent_id);return c.kind==='community'?c.name:p?`${p.name} · ${c.name}`:c.name};
export const beep=()=>{try{const c=new(window.AudioContext||window.webkitAudioContext)(),o=c.createOscillator(),g=c.createGain();o.connect(g);g.connect(c.destination);o.type='sine';o.frequency.value=880;
  g.gain.setValueAtTime(.07,c.currentTime);g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+.22);o.start();o.stop(c.currentTime+.22)}catch{}};
export const QUICK=['👍','❤️','😂','😮','😢','🙏'];
export const EMOJI={
 'Smileys':'😀 😃 😄 😁 😆 😅 🤣 😂 🙂 🙃 😉 😊 😇 🥰 😍 🤩 😘 😗 😚 😙 😋 😛 😜 🤪 😝 🤑 🤗 🤭 🤫 🤔 🤐 😐 😑 😶 😏 😒 🙄 😬 😮‍💨 🤥 😌 😔 😪 🤤 😴 😷 🤒 🤕 🤢 🤮 🥵 🥶 🥴 😵 🤯 🤠 🥳 😎 🤓 🧐 😕 😟 🙁 😮 😯 😲 😳 🥺 😦 😧 😨 😰 😥 😢 😭 😱 😖 😣 😞 😓 😩 😫 🥱 😤 😡 😠 🤬'.split(' '),
 'Gestures':'👍 👎 👌 🤌 ✌️ 🤞 🤟 🤘 🤙 👈 👉 👆 👇 ☝️ ✋ 🤚 🖐 🖖 👋 🤝 🙏 👏 🙌 👐 🤲 💪 ✍️ 🤳 🫶 🫡'.split(' '),
 'Hearts & more':'❤️ 🧡 💛 💚 💙 💜 🖤 🤍 🤎 💔 ❣️ 💕 💞 💓 💗 💖 💘 💝 🔥 ✨ ⭐ 🌟 💫 ⚡ 🎉 🎊 🎈 🎁 🏆 🥇 📌 📎 ✅ ❌ ⚠️ ❓ ❗ 💯 🚀 💡 📣 📢 🔔 💰 💳 📈 📉 🗓 📅 📝 📄 📁 🌐 💻 📱 📸 🎥 🎤 🎵 ☕ 🍕 🍔 🎂 🇮🇳'.split(' ')};
