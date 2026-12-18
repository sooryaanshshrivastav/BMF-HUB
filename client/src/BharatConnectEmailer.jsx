import React,{useState,useEffect,useMemo} from 'react';
import {I} from './Icon.jsx';
import {api,dayLabel} from './lib.js';
import {Modal,Empty,ibtn,inp,btn} from './ui.jsx';

export const EMAIL_BRANDS={
  'bharat-connect':{
    id:'bharat-connect',
    name:'Bharat Connect',
    teamName:'Team Bharat Connect',
    logo:'/communities/bharat-connect.png',
    from_email:'info@bharatconnect.live',
    website:'www.bharatconnect.live',
    websiteUrl:'https://bharatconnect.live/',
    phone:'+91 92174 00624',
    headerSrc:'/emailer/header.png',
    footerSrc:'/emailer/footer.png',
    primary:'#0B3A8C',
    accent:'#F47216',
    footerBg:'#030E2B',
    footerInk:'#FFD27A',
    footerBorder:'#F5A623',
    copyright:'© 2026 Bharat Connect. All rights reserved.',
    badgeClass:'bg-orange-500/15 text-orange-700 dark:text-orange-300',
    presets:{
      'form-received':{
        label:'Form Received',
        subject:'Form Received - Bharat Connect',
        heading:'Form Submission Received',
        to_name:'{{to_name}}',
        body:'Thank you for submitting your form on the Bharat Connect portal. We have successfully received your details, and your form is currently under processing.',
        highlight_box:'Current Status: Under Processing\nConfirmation Timeline: You will receive your confirmation within 36 hours.\nWhat\'s Next: Once your submission is verified, we will notify you via email.',
        cta_label:'Visit Bharat Connect Portal',
        cta_url:'https://bharatconnect.live/',
        support_note:'If you need to update any information or have questions regarding your submission, please contact our team at',
        signature:'With best regards,\nTeam Bharat Connect',
      },
      custom:{
        label:'Custom Message',
        subject:'',
        heading:'',
        to_name:'',
        body:'',
        highlight_box:'',
        cta_label:'Visit Bharat Connect Portal',
        cta_url:'https://bharatconnect.live/',
        support_note:'If you have any questions, please contact our team at',
        signature:'With best regards,\nTeam Bharat Connect',
      },
    },
  },
  'bharat-mahotsav':{
    id:'bharat-mahotsav',
    name:'Bharat Mahotsav',
    teamName:'Team Bharat Mahotsav',
    logo:'/communities/bharat-mahotsav.png',
    from_email:'cr@bharatmahotsav.net',
    website:'www.bharatmahotsavfestivals.com',
    websiteUrl:'https://www.bharatmahotsavfestivals.com/',
    phone:'',
    headerSrc:'/emailer/bharat-mahotsav-header.png',
    footerSrc:'/emailer/bharat-mahotsav-footer.png',
    primary:'#142629',
    accent:'#D97706',
    footerBg:'#0E1A1D',
    footerInk:'#FFD27A',
    footerBorder:'#F5A623',
    copyright:'© 2026 Bharat Mahotsav Festivals. All rights reserved.',
    badgeClass:'bg-amber-500/15 text-amber-800 dark:text-amber-300',
    presets:{
      official:{
        label:'Official Update',
        subject:'Official Update - Bharat Mahotsav',
        heading:'Bharat Mahotsav Update',
        to_name:'{{to_name}}',
        body:'Warm greetings from Bharat Mahotsav — Festival of One India.\n\nThank you for connecting with us. Please find the latest update and details from our team below.',
        highlight_box:'Event Portal: www.bharatmahotsavfestivals.com\nContact Desk: cr@bharatmahotsav.net',
        cta_label:'Visit Bharat Mahotsav',
        cta_url:'https://www.bharatmahotsavfestivals.com/',
        support_note:'For any queries or coordination, please write to our team at',
        signature:'With best regards,\nTeam Bharat Mahotsav',
      },
      custom:{
        label:'Custom Message',
        subject:'',
        heading:'',
        to_name:'',
        body:'',
        highlight_box:'',
        cta_label:'Visit Bharat Mahotsav',
        cta_url:'https://www.bharatmahotsavfestivals.com/',
        support_note:'For any queries, please contact our team at',
        signature:'With best regards,\nTeam Bharat Mahotsav',
      },
    },
  },
  airwalks:{
    id:'airwalks',
    name:'Airwalks',
    teamName:'Team Airwalks',
    logo:'/communities/airwalks.png',
    from_email:'cr@bharatmahotsav.net',
    website:'www.airwalks.in',
    websiteUrl:'https://www.airwalks.in/',
    phone:'',
    headerSrc:'/emailer/airwalks-header.png',
    footerSrc:'/emailer/airwalks-footer.png',
    primary:'#18181B',
    accent:'#C8102E',
    footerBg:'#120A0D',
    footerInk:'#FCA5A5',
    footerBorder:'#C8102E',
    copyright:'© 2026 Airwalks. All rights reserved.',
    badgeClass:'bg-red-500/15 text-red-700 dark:text-red-300',
    presets:{
      official:{
        label:'Official Update',
        subject:'Update from Airwalks',
        heading:'Airwalks Update',
        to_name:'{{to_name}}',
        body:'Warm greetings from Team Airwalks!\n\nThank you for reaching out to Airwalks. Here are the key details for your reference.',
        highlight_box:'Website: www.airwalks.in\nSupport Email: cr@bharatmahotsav.net',
        cta_label:'Visit Airwalks',
        cta_url:'https://www.airwalks.in/',
        support_note:'If you have any questions or need assistance, please contact our team at',
        signature:'With best regards,\nTeam Airwalks',
      },
      custom:{
        label:'Custom Message',
        subject:'',
        heading:'',
        to_name:'',
        body:'',
        highlight_box:'',
        cta_label:'Visit Airwalks',
        cta_url:'https://www.airwalks.in/',
        support_note:'If you have any questions, please contact our team at',
        signature:'With best regards,\nTeam Airwalks',
      },
    },
  },
};

const SMTP_PRESETS=[
  {name:'Google Workspace',host:'smtp.gmail.com',port:465,secure:true},
  {name:'Zoho Mail',host:'smtp.zoho.in',port:465,secure:true},
  {name:'Hostinger',host:'smtp.hostinger.com',port:465,secure:true},
  {name:'Microsoft 365',host:'smtp.office365.com',port:587,secure:false},
];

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
  if(!blocks.length)return '<p style="margin:0 0 16px 0;font-size:15px;color:#6b7280;font-style:italic;">Write your email content on the left — it will automatically appear inside the template…</p>';
  return blocks.map(blk=>{
    const lines=blk.split('\n').map(l=>l.trim()).filter(Boolean);
    if(lines.every(l=>/^[-*•]\s+/.test(l))){
      return '<ul style="margin:0 0 16px 0;padding-left:20px;font-size:15px;color:#333333;">'+lines.map(l=>`<li style="margin:0 0 6px 0;">${linkifyEmailHtml(l.replace(/^[-*•]\s+/,''),linkColor)}</li>`).join('')+'</ul>';
    }
    return `<p style="margin:0 0 16px 0;font-size:15px;color:#333333;">${lines.map(l=>linkifyEmailHtml(l,linkColor)).join('<br />')}</p>`;
  }).join('');
}
function renderHeadingHtml(text,accent){
  const words=String(text||'').trim().split(/\s+/).filter(Boolean);
  if(!words.length)return `<span style="color: ${accent};">Update</span>`;
  if(words.length===1)return `<span style="color: ${accent};">${escHtml(words[0])}</span>`;
  const last=words.pop();
  return `${escHtml(words.join(' '))} <span style="color: ${accent};">${escHtml(last)}</span>`;
}
function renderBoxHtml(text,accent,linkColor='#0B3A8C'){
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
  return `<!-- Status Box -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #F8F9FC; border-left: 4px solid ${accent}; margin: 0 0 24px 0;">
                <tr>
                  <td style="padding: 14px 18px; font-size: 14px; color: #1B1F2A; line-height: 1.7;">
                    ${items}
                  </td>
                </tr>
              </table>`;
}

export function buildBrandEmailHtml({brand='bharat-connect',heading='',subject='',to_name='{{to_name}}',body='',highlight_box='',cta_label='',cta_url='',support_note='',signature='',from_email}){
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
              <a href="${escHtml(bm.websiteUrl)}" target="_blank" style="display: block; text-decoration: none; border: 0;"><img src="${bm.headerSrc}" alt="${escHtml(bm.name)}" width="600" style="display: block; width: 100%; max-width: 600px; height: auto; border: 0;" /></a>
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
              <a href="${escHtml(bm.websiteUrl)}" target="_blank" style="display: block; text-decoration: none; border: 0;"><img src="${bm.footerSrc}" alt="${escHtml(bm.name)} Footer" width="600" style="display: block; width: 100%; max-width: 600px; height: auto; border: 0;" /></a>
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

export function TemplateEmailerRow({brand='bharat-connect',active,onClick}){
  const bm=EMAIL_BRANDS[brand]||EMAIL_BRANDS['bharat-connect'];
  return <div onClick={onClick} role="button" tabIndex={0} onKeyDown={e=>(e.key==='Enter'||e.key===' ')&&onClick()}
    className={`flex items-center gap-3 px-3 cursor-pointer hover:bg-[#f5f6f6] dark:hover:bg-wa-d-head ${active?'bg-[#f0f2f5] dark:bg-wa-d-hover':''}`}>
    <div className="py-[10px]">
      <div className="h-[49px] w-[49px] rounded-[28%] text-white flex items-center justify-center shrink-0 shadow-sm text-xl select-none"
        style={{background:`linear-gradient(135deg, ${bm.accent}, ${bm.primary})`}}>
        ✉️
      </div>
    </div>
    <div className="flex-1 min-w-0 border-b border-[#e9edef] dark:border-wa-d-line py-[11px]">
      <div className="flex items-center justify-between gap-2">
        <div className="font-normal text-[16.5px] truncate text-[#111b21] dark:text-wa-d-text">Template Emailer</div>
        <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium shrink-0 ${bm.badgeClass}`}>Email</span>
      </div>
      <div className="flex items-center justify-between gap-2 mt-0.5">
        <div className="text-[13.5px] truncate text-[#667781] dark:text-wa-d-sub">{bm.name} · {bm.from_email}</div>
        <I n="chev" className="h-5 w-5 -rotate-90 text-[#8696a0] shrink-0"/>
      </div>
    </div>
  </div>;
}

function SmtpModal({brandMeta,cfg,onClose,onSaved,toast}){
  const defFrom=brandMeta.from_email;
  const [f,setF]=useState({
    brand:brandMeta.id,
    host:cfg.host||'smtp.gmail.com',
    port:cfg.port||465,
    secure:cfg.secure!==undefined?cfg.secure:true,
    user:cfg.user||defFrom,
    pass:'',
    from_email:cfg.from_email||defFrom,
    from_name:cfg.from_name||brandMeta.teamName,
  });
  const [busy,setBusy]=useState(false);
  const [testing,setTesting]=useState(false);
  const [msg,setMsg]=useState('');

  const save=async e=>{
    e.preventDefault();setBusy(true);setMsg('');
    try{
      const r=await api('/emailer/config','POST',f);
      onSaved(r);toast('SMTP settings saved');onClose();
    }catch(x){setMsg(x.message)}
    setBusy(false);
  };

  const test=async()=>{
    setTesting(true);setMsg('');
    try{
      await api('/emailer/config','POST',f);
      await api('/emailer/test','POST',{email:f.from_email,brand:brandMeta.id});
      setMsg('Connection verified successfully!');
    }catch(x){setMsg(x.message)}
    setTesting(false);
  };

  return <Modal title={`SMTP Settings (${defFrom})`} onClose={onClose} wide>
    <div className="mb-3 p-3 rounded-xl bg-orange-500/10 border border-orange-500/25 text-xs space-y-1">
      <div className="font-semibold text-orange-800 dark:text-orange-300">Using Gmail / Google Workspace for {defFrom}:</div>
      <div className="opacity-85 leading-relaxed">
        1. Turn on <strong>2-Step Verification</strong> on the Google account.<br/>
        2. Open <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noreferrer" className="underline font-medium text-blue-600 dark:text-blue-400">Google App Passwords</a>, create an app password (name it e.g. <em>BMF HUB</em>), and paste the 16-character code below.<br/>
        3. Click <strong>Test connection</strong>, then <strong>Save settings</strong>.
      </div>
    </div>
    <div className="flex flex-wrap gap-1.5 mb-3">
      {SMTP_PRESETS.map(p=><button type="button" key={p.name} onClick={()=>setF({...f,host:p.host,port:p.port,secure:p.secure})}
        className={`text-xs px-2.5 py-1 rounded-full font-medium ${f.host===p.host?'bg-[#F47216] text-white':'bg-black/5 dark:bg-white/10 hover:bg-orange-500/15'}`}>{p.name}</button>)}
    </div>
    <form onSubmit={save} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div><label className="text-xs font-medium opacity-70">SMTP Host</label>
        <input className={inp} placeholder="e.g. smtp.gmail.com" value={f.host} onChange={e=>setF({...f,host:e.target.value})} required/></div>
      <div className="grid grid-cols-2 gap-2">
        <div><label className="text-xs font-medium opacity-70">Port</label>
          <input className={inp} type="number" value={f.port} onChange={e=>setF({...f,port:+e.target.value})} required/></div>
        <div className="flex items-end pb-2">
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input type="checkbox" checked={f.secure} onChange={e=>setF({...f,secure:e.target.checked})} className="h-4 w-4 accent-[#00a884]"/>SSL/TLS
          </label>
        </div>
      </div>
      <div><label className="text-xs font-medium opacity-70">SMTP Username</label>
        <input className={inp} value={f.user} onChange={e=>setF({...f,user:e.target.value})} required/></div>
      <div><label className="text-xs font-medium opacity-70">SMTP / App Password {cfg.configured&&'(leave blank to keep)'}</label>
        <input className={inp} type="password" placeholder={cfg.configured?'••••••••':'Enter password / app password'} value={f.pass} onChange={e=>setF({...f,pass:e.target.value})}/></div>
      <div><label className="text-xs font-medium opacity-70">Selected Sender Email</label>
        <input className={inp} type="email" value={f.from_email} onChange={e=>setF({...f,from_email:e.target.value})} required/></div>
      <div><label className="text-xs font-medium opacity-70">Sender Display Name</label>
        <input className={inp} value={f.from_name} onChange={e=>setF({...f,from_name:e.target.value})} required/></div>
      {msg&&<p className={`sm:col-span-2 text-xs ${msg.includes('verified')?'text-green-600 dark:text-green-400':'text-red-500'}`}>{msg}</p>}
      <div className="sm:col-span-2 flex gap-2 justify-end pt-1">
        <button type="button" onClick={test} disabled={testing} className="px-4 py-2 rounded-full text-sm border border-black/15 dark:border-white/15 hover:bg-black/5">
          {testing?'Testing…':'Test connection'}
        </button>
        <button type="submit" disabled={busy} className={btn}>{busy?'Saving…':'Save settings'}</button>
      </div>
    </form>
  </Modal>;
}

export function TemplateEmailerPane({brand='bharat-connect',onSwitchBrand,user,onBack,onOpenCommunityChat,toast}){
  const bm=EMAIL_BRANDS[brand]||EMAIL_BRANDS['bharat-connect'];
  const firstPresetKey=Object.keys(bm.presets)[0];
  const firstPreset=bm.presets[firstPresetKey];
  const mgr=user.role==='admin'||user.role==='manager';

  const [cfg,setCfg]=useState({configured:false,from_email:bm.from_email,from_name:bm.teamName});
  const [fromEmail,setFromEmail]=useState(bm.from_email);
  const [customFrom,setCustomFrom]=useState(false);
  const [presetId,setPresetId]=useState(firstPresetKey);
  const [to,setTo]=useState('');
  const [toName,setToName]=useState(firstPreset.to_name);
  const [cc,setCc]=useState('');
  const [bcc,setBcc]=useState('');
  const [showCc,setShowCc]=useState(false);
  const [subject,setSubject]=useState(firstPreset.subject);
  const [heading,setHeading]=useState(firstPreset.heading);
  const [body,setBody]=useState(firstPreset.body);
  const [highlightBox,setHighlightBox]=useState(firstPreset.highlight_box);
  const [ctaLabel,setCtaLabel]=useState(firstPreset.cta_label);
  const [ctaUrl,setCtaUrl]=useState(firstPreset.cta_url);
  const [supportNote,setSupportNote]=useState(firstPreset.support_note);
  const [signature,setSignature]=useState(firstPreset.signature);
  const [sending,setSending]=useState(false);
  const [mobileView,setMobileView]=useState('compose');
  const [previewMode,setPreviewMode]=useState('desktop');
  const [smtpOpen,setSmtpOpen]=useState(false);
  const [histOpen,setHistOpen]=useState(false);
  const [logs,setLogs]=useState([]);

  const loadCfg=b=>api('/emailer/config?brand='+encodeURIComponent(b)).then(c=>setCfg(c)).catch(()=>{});
  const loadLogs=b=>api('/emailer/logs?brand='+encodeURIComponent(b)).then(setLogs).catch(()=>{});

  const applyPreset=(id,targetBm=bm)=>{
    const p=targetBm.presets[id];if(!p)return;
    setPresetId(id);
    setSubject(p.subject);setHeading(p.heading);setToName(p.to_name);
    setBody(p.body);setHighlightBox(p.highlight_box);
    setCtaLabel(p.cta_label);setCtaUrl(p.cta_url);
    setSupportNote(p.support_note);setSignature(p.signature);
  };

  useEffect(()=>{
    const b=EMAIL_BRANDS[brand]||EMAIL_BRANDS['bharat-connect'];
    const fk=Object.keys(b.presets)[0];
    setFromEmail(b.from_email);
    setCustomFrom(false);
    applyPreset(fk,b);
    loadCfg(b.id);
    loadLogs(b.id);
  },[brand]);

  const previewHtml=useMemo(()=>buildBrandEmailHtml({
    brand:bm.id,heading,subject,to_name:toName,body,highlight_box:highlightBox,cta_label:ctaLabel,cta_url:ctaUrl,support_note:supportNote,signature,from_email:fromEmail||bm.from_email
  }),[bm.id,bm.from_email,heading,subject,toName,body,highlightBox,ctaLabel,ctaUrl,supportNote,signature,fromEmail]);

  const send=async e=>{
    e.preventDefault();
    if(!to.trim()||!subject.trim()||!body.trim()){toast('Please enter To, Subject, and Email content');return}
    if(!cfg.configured){
      toast('Enter your SMTP App Password for '+(fromEmail||bm.from_email));
      if(mgr)setSmtpOpen(true);
      return;
    }
    setSending(true);
    try{
      await api('/emailer/send','POST',{
        brand:bm.id,
        from_email:fromEmail||bm.from_email,
        from_name:bm.teamName,
        to:to.trim(),to_name:toName.trim(),cc:cc.trim(),bcc:bcc.trim(),
        subject:subject.trim(),heading:heading.trim(),body,highlight_box:highlightBox,
        cta_label:ctaLabel.trim(),cta_url:ctaUrl.trim(),support_note:supportNote.trim(),
        signature,template_id:presetId,
      });
      toast('Email sent from '+(fromEmail||bm.from_email));
      loadLogs(bm.id);
    }catch(x){toast(x.message)}
    setSending(false);
  };

  const copyHtml=()=>{
    navigator.clipboard&&navigator.clipboard.writeText(previewHtml);
    toast('HTML template copied');
  };

  const downloadEml=()=>{
    const eml=[
      `From: ${bm.teamName} <${fromEmail||bm.from_email}>`,
      `To: ${to.trim()||'recipient@example.com'}`,
      cc.trim()?`Cc: ${cc.trim()}`:null,
      `Subject: ${subject.trim()||bm.name}`,
      'MIME-Version: 1.0',
      'Content-Type: text/html; charset=UTF-8',
      '',
      previewHtml,
    ].filter(x=>x!==null).join('\r\n');
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([eml],{type:'message/rfc822'}));
    a.download=`${bm.id}-${(subject.trim()||'email').toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,32)}.eml`;
    a.click();
    toast('.eml email file downloaded');
  };

  const reuseLog=l=>{
    setFromEmail(l.sender||bm.from_email);
    setTo(l.to_addr||'');setToName(l.to_name||'');setCc(l.cc_addr||'');setBcc(l.bcc_addr||'');
    if(l.cc_addr||l.bcc_addr)setShowCc(true);
    setSubject(l.subject||'');setPresetId(l.template_id||firstPresetKey);
    setHeading(l.heading||'');setBody(l.body||'');setHighlightBox(l.highlight_box||'');
    setCtaLabel(l.cta_label||'');setCtaUrl(l.cta_url||'');
    setSupportNote(l.support_note||'');
    if(l.signature)setSignature(l.signature);
    setHistOpen(false);
    toast('Loaded into composer');
  };

  return <div className="flex-1 flex flex-col min-h-0 min-w-0 bg-[#f0f2f5] dark:bg-wa-d-bg">
    <header className="safe-t bg-white dark:bg-wa-d-panel border-b border-[#e9edef] dark:border-wa-d-line">
      <div className="h-[59px] px-3 md:px-4 flex items-center gap-2.5">
        <button type="button" className={ibtn+' md:hidden -ml-1'} onClick={onBack} aria-label="Back"><I n="back"/></button>
        <img src={bm.logo} alt={bm.name} width="36" height="36" className="h-9 w-9 rounded-[28%] object-contain bg-white border border-black/10 p-0.5 shrink-0"/>
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-[16px] truncate flex items-center gap-2">
            <span>{bm.name} Emailer</span>
            <a href={`mailto:${fromEmail||bm.from_email}`} className={`hidden sm:inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full hover:underline ${bm.badgeClass}`}>
              {fromEmail||bm.from_email}
            </a>
          </div>
          <div className="text-xs text-[#667781] dark:text-wa-d-sub truncate"><a href={bm.websiteUrl} target="_blank" rel="noreferrer" className="hover:underline text-[#027eb5] dark:text-[#53bdeb]">{bm.website}</a> · Official HTML Email Script</div>
        </div>
        {onSwitchBrand&&<div className="hidden xl:flex items-center gap-1 bg-black/5 dark:bg-white/10 p-1 rounded-lg">
          {Object.values(EMAIL_BRANDS).map(b=><button type="button" key={b.id} onClick={()=>onSwitchBrand(b.id)}
            className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${b.id===bm.id?'bg-white dark:bg-wa-d-panel shadow-sm text-[#111b21] dark:text-wa-d-text':'opacity-65 hover:opacity-100'}`}>
            {b.name}
          </button>)}
        </div>}
        <button type="button" onClick={()=>{loadLogs(bm.id);setHistOpen(true)}} className="text-xs px-2.5 py-1.5 rounded-lg bg-black/5 dark:bg-white/10 hover:bg-black/10 font-medium shrink-0">
          Sent ({logs.length})
        </button>
        {mgr&&<button type="button" onClick={()=>setSmtpOpen(true)}
          className={`text-xs px-2.5 py-1.5 rounded-lg font-medium shrink-0 flex items-center gap-1.5 ${cfg.configured?'bg-green-500/15 text-green-700 dark:text-green-300':'bg-amber-500/15 text-amber-800 dark:text-amber-300'}`}>
          <span className={`h-2 w-2 rounded-full ${cfg.configured?'bg-green-500':'bg-amber-500'}`}/>
          <span>{cfg.configured?'SMTP Ready':'Setup SMTP'}</span>
        </button>}
        {onOpenCommunityChat&&<button type="button" onClick={onOpenCommunityChat} className="hidden sm:inline-block text-xs px-2.5 py-1.5 rounded-lg bg-wa/15 text-wa-dark dark:text-wa font-medium hover:bg-wa/25 shrink-0">
          {bm.name}
        </button>}
      </div>
      <div className="lg:hidden flex border-t border-black/5 dark:border-wa-d-line">
        {[['compose','Write Content'],['preview','Live Template']].map(([k,l])=>
          <button type="button" key={k} onClick={()=>setMobileView(k)} className={`flex-1 py-2 text-xs font-semibold border-b-2 ${mobileView===k?'border-orange-500 text-orange-600 dark:text-orange-400':'border-transparent opacity-60'}`}>{l}</button>)}
      </div>
    </header>

    <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-2">
      {/* Left: Script / Content Composer */}
      <div className={`${mobileView==='compose'?'flex':'hidden lg:flex'} flex-col min-h-0 overflow-y-auto p-4 md:p-5 border-r border-[#e9edef] dark:border-wa-d-line`}>
        <form onSubmit={send} className="space-y-3.5 max-w-2xl w-full mx-auto">
          <div className="bg-white dark:bg-wa-d-panel rounded-2xl p-4 border border-black/5 dark:border-wa-d-line shadow-sm space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <label htmlFor="bc-from" className="text-xs font-semibold uppercase tracking-wide text-[#54656f] dark:text-wa-d-sub">Selected Mail ID</label>
              <div className="flex gap-1.5">
                {Object.entries(bm.presets).map(([id,p])=><button type="button" key={id} onClick={()=>applyPreset(id)}
                  className={`text-xs px-2.5 py-1 rounded-full font-medium border ${presetId===id?'border-current bg-black/5 dark:bg-white/10':'border-black/10 dark:border-white/10 opacity-75 hover:opacity-100'}`}
                  style={presetId===id?{color:bm.accent,borderColor:bm.accent}:{}}>
                  {p.label}
                </button>)}
              </div>
            </div>
            <div className="flex gap-2 items-center">
              {!customFrom?<select id="bc-from" className={inp+' font-medium'} value={fromEmail} onChange={e=>setFromEmail(e.target.value)}>
                <option value={bm.from_email}>{bm.teamName} &lt;{bm.from_email}&gt;</option>
                {cfg.from_email&&cfg.from_email!==bm.from_email&&<option value={cfg.from_email}>{cfg.from_email}</option>}
              </select>:<input id="bc-from" type="email" className={inp} value={fromEmail} onChange={e=>setFromEmail(e.target.value)} placeholder={bm.from_email} required/>}
              <button type="button" onClick={()=>{setCustomFrom(!customFrom);if(customFrom)setFromEmail(bm.from_email)}}
                className="text-xs px-2.5 py-2 rounded-lg border border-black/10 dark:border-white/10 whitespace-nowrap hover:bg-black/5">
                {customFrom?'Use default':'Custom'}
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-wa-d-panel rounded-2xl p-4 border border-black/5 dark:border-wa-d-line shadow-sm space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="bc-to" className="text-xs font-medium text-[#54656f] dark:text-wa-d-sub">To Email</label>
                  <button type="button" onClick={()=>setShowCc(!showCc)} className="text-xs text-wa font-medium">{showCc?'Hide CC/BCC':'+ CC/BCC'}</button>
                </div>
                <input id="bc-to" className={inp} placeholder="recipient@example.com" value={to} onChange={e=>setTo(e.target.value)} required/>
              </div>
              <div>
                <label htmlFor="bc-toname" className="block text-xs font-medium text-[#54656f] dark:text-wa-d-sub mb-1">Recipient Name (Dear …)</label>
                <input id="bc-toname" className={inp} placeholder="{{to_name}} or Name" value={toName} onChange={e=>setToName(e.target.value)}/>
              </div>
            </div>

            {showCc&&<div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div><label htmlFor="bc-cc" className="block text-xs font-medium text-[#54656f] dark:text-wa-d-sub mb-1">CC</label>
                <input id="bc-cc" className={inp} placeholder="Optional CC" value={cc} onChange={e=>setCc(e.target.value)}/></div>
              <div><label htmlFor="bc-bcc" className="block text-xs font-medium text-[#54656f] dark:text-wa-d-sub mb-1">BCC</label>
                <input id="bc-bcc" className={inp} placeholder="Optional BCC" value={bcc} onChange={e=>setBcc(e.target.value)}/></div>
            </div>}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="bc-subj" className="block text-xs font-medium text-[#54656f] dark:text-wa-d-sub mb-1">Email Subject</label>
                <input id="bc-subj" className={inp} placeholder="Subject line" value={subject} onChange={e=>setSubject(e.target.value)} required/>
              </div>
              <div>
                <label htmlFor="bc-head" className="block text-xs font-medium text-[#54656f] dark:text-wa-d-sub mb-1">Template Heading</label>
                <input id="bc-head" className={inp} placeholder={`e.g. ${bm.name} Update`} value={heading} onChange={e=>setHeading(e.target.value)}/>
              </div>
            </div>

            <div>
              <label htmlFor="bc-body" className="block text-xs font-medium text-[#54656f] dark:text-wa-d-sub mb-1">Email Content <span className="opacity-60">(automatically renders in template)</span></label>
              <textarea id="bc-body" rows={5} className={inp} placeholder="Write email content here…" value={body} onChange={e=>setBody(e.target.value)} required/>
            </div>

            <div>
              <label htmlFor="bc-box" className="block text-xs font-medium text-[#54656f] dark:text-wa-d-sub mb-1">Highlight / Status Box <span className="opacity-60">(one bullet per line · optional)</span></label>
              <textarea id="bc-box" rows={3} className={inp} placeholder="Optional key details or status points" value={highlightBox} onChange={e=>setHighlightBox(e.target.value)}/>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div><label htmlFor="bc-cta-lbl" className="block text-xs font-medium text-[#54656f] dark:text-wa-d-sub mb-1">Button Text (optional)</label>
                <input id="bc-cta-lbl" className={inp} placeholder={`Visit ${bm.name}`} value={ctaLabel} onChange={e=>setCtaLabel(e.target.value)}/></div>
              <div><label htmlFor="bc-cta-url" className="block text-xs font-medium text-[#54656f] dark:text-wa-d-sub mb-1">Button Link</label>
                <input id="bc-cta-url" className={inp} placeholder={bm.websiteUrl} value={ctaUrl} onChange={e=>setCtaUrl(e.target.value)}/></div>
            </div>

            <div>
              <label htmlFor="bc-note" className="block text-xs font-medium text-[#54656f] dark:text-wa-d-sub mb-1">Support Note <span className="opacity-60">(optional — appends {fromEmail||bm.from_email})</span></label>
              <input id="bc-note" className={inp} value={supportNote} onChange={e=>setSupportNote(e.target.value)}/>
            </div>

            <div>
              <label htmlFor="bc-sig" className="block text-xs font-medium text-[#54656f] dark:text-wa-d-sub mb-1">Signature</label>
              <textarea id="bc-sig" rows={2} className={inp} value={signature} onChange={e=>setSignature(e.target.value)}/>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap pb-2">
            <button type="submit" disabled={sending} style={{background:bm.accent,borderBottomColor:bm.primary}}
              className="rounded-full text-white px-5 py-2.5 text-sm font-semibold transition hover:opacity-95 disabled:opacity-50 shadow-sm border-b-2">
              {sending?'Sending…':`Send from ${fromEmail||bm.from_email}`}
            </button>
            <button type="button" onClick={copyHtml} className="px-3.5 py-2 rounded-full text-xs font-medium bg-white dark:bg-wa-d-panel border border-black/10 dark:border-white/10 hover:bg-black/5">
              Copy HTML
            </button>
            <button type="button" onClick={downloadEml} className="px-3.5 py-2 rounded-full text-xs font-medium bg-white dark:bg-wa-d-panel border border-black/10 dark:border-white/10 hover:bg-black/5">
              Download .eml
            </button>
          </div>
        </form>
      </div>

      {/* Right: Automatic Live Template Preview */}
      <div className={`${mobileView==='preview'?'flex':'hidden lg:flex'} flex-col min-h-0 bg-[#EEF1F7] dark:bg-[#0b141a]`}>
        <div className="px-4 py-2.5 bg-white dark:bg-wa-d-panel border-b border-[#e9edef] dark:border-wa-d-line flex items-center justify-between gap-2 text-xs">
          <div className="min-w-0">
            <div className="truncate"><span className="opacity-60">From:</span> <strong>{bm.teamName} &lt;{fromEmail||bm.from_email}&gt;</strong></div>
            <div className="truncate"><span className="opacity-60">To:</span> {to.trim()||<span className="italic opacity-50">recipient@example.com</span>} · <span className="opacity-60">Subject:</span> {subject.trim()||<span className="italic opacity-50">(No subject)</span>}</div>
          </div>
          <div className="flex rounded-lg border border-black/10 dark:border-white/10 overflow-hidden shrink-0">
            {[['desktop','Desktop'],['mobile','Mobile']].map(([k,l])=>
              <button type="button" key={k} onClick={()=>setPreviewMode(k)} className={`px-2.5 py-1 font-medium ${previewMode===k?'text-white':'bg-transparent opacity-70'}`}
                style={previewMode===k?{background:bm.accent}:{}}>{l}</button>)}
          </div>
        </div>
        <div className="flex-1 overflow-auto p-3 flex justify-center">
          <iframe srcDoc={previewHtml} sandbox="allow-popups allow-popups-to-escape-sandbox" title={`Live ${bm.name} email template preview`}
            className={`h-full bg-transparent border-0 rounded-xl transition-all ${previewMode==='mobile'?'w-[385px] max-w-full shadow-xl':'w-full'}`}/>
        </div>
      </div>
    </div>

    {smtpOpen&&<SmtpModal brandMeta={bm} cfg={cfg} onClose={()=>setSmtpOpen(false)} onSaved={c=>setCfg(c)} toast={toast}/>}
    {histOpen&&<Modal title={`Sent Emails (${bm.name})`} onClose={()=>setHistOpen(false)} wide>
      {!logs.length?<Empty icon="chat">No emails sent yet from {bm.name} Template Emailer.</Empty>:
      <div className="space-y-2 max-h-[60vh] overflow-auto">
        {logs.map(l=><div key={l.id} className="p-3 rounded-xl bg-[#f0f2f5] dark:bg-wa-d-head flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${l.status==='sent'?'bg-green-500/15 text-green-700 dark:text-green-300':'bg-red-500/15 text-red-600'}`}>{l.status}</span>
              <span className="font-medium text-sm truncate">{l.subject}</span>
            </div>
            <div className="text-xs opacity-70 mt-1 truncate">From: {l.sender} → To: {l.to_addr}</div>
            <div className="text-[11px] opacity-55 mt-0.5">{l.sent_by?`By ${l.sent_by} · `:''}{dayLabel(l.created)}{l.error?` · ${l.error}`:''}</div>
          </div>
          <button type="button" onClick={()=>reuseLog(l)} className="text-xs px-2.5 py-1.5 rounded-lg bg-wa/15 text-wa-dark dark:text-wa font-medium shrink-0">Reuse</button>
        </div>)}
      </div>}
    </Modal>}
  </div>;
}
