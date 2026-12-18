import React from 'react';
import {I} from './Icon.jsx';
import {ibtn} from './ui.jsx';

export const FINANCE_TOOLS={
  invoice:{
    id:'invoice',
    icon:'🧾',
    title:'Invoice Generator',
    sub:'Finance Team · GST Billing & A4 PDF',
    shortSub:'Bharat Mahotsav Festivals LLP · GST Billing',
    url:'/invoice-generator/index.html',
    grad:'from-amber-500 to-orange-600',
  },
  expense:{
    id:'expense',
    icon:'📊',
    title:'Expense Tracker',
    sub:'Finance Team · Cash Flow & GST Ledger',
    shortSub:'Bharat Mahotsav Festivals LLP · Expense & Cash Flow',
    url:'/expense-tracker/index.html',
    grad:'from-amber-600 to-amber-800',
  },
};

export function FinanceToolRow({tool,active,onClick}){
  const t=FINANCE_TOOLS[tool];
  if(!t)return null;
  return <div onClick={onClick} role="button" tabIndex={0} onKeyDown={e=>(e.key==='Enter'||e.key===' ')&&onClick()}
    className={`flex items-center gap-3 px-3 cursor-pointer hover:bg-[#f5f6f6] dark:hover:bg-wa-d-head ${active?'bg-[#f0f2f5] dark:bg-wa-d-hover':''}`}>
    <div className="py-[10px] pl-2">
      <div className={`h-[44px] w-[44px] rounded-[28%] bg-gradient-to-br ${t.grad} text-white flex items-center justify-center shrink-0 shadow-sm text-xl select-none`}>
        {t.icon}
      </div>
    </div>
    <div className="flex-1 min-w-0 border-b border-[#e9edef] dark:border-wa-d-line py-[11px]">
      <div className="flex items-center justify-between gap-2">
        <div className="font-normal text-[16px] truncate text-[#111b21] dark:text-wa-d-text flex items-center gap-1">
          <span>{t.title}</span>
          <I n="lock" className="h-3 w-3 opacity-40 shrink-0"/>
        </div>
        <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 font-medium shrink-0">Finance</span>
      </div>
      <div className="flex items-center justify-between gap-2 mt-0.5">
        <div className="text-[13.5px] truncate text-[#667781] dark:text-wa-d-sub">{t.sub}</div>
        <I n="chev" className="h-5 w-5 -rotate-90 text-[#8696a0] shrink-0"/>
      </div>
    </div>
  </div>;
}

export function FinanceToolPane({tool,onSwitch,onBack,onOpenFinanceChat}){
  const t=FINANCE_TOOLS[tool]||FINANCE_TOOLS.invoice;
  const other=t.id==='invoice'?FINANCE_TOOLS.expense:FINANCE_TOOLS.invoice;
  return <div className="flex-1 flex flex-col min-h-0 min-w-0 bg-white dark:bg-wa-d-bg">
    <header className="safe-t bg-[#f0f2f5] dark:bg-wa-d-head border-b border-black/5 dark:border-wa-d-line">
      <div className="h-[59px] px-3 md:px-4 flex items-center gap-2.5">
        <button type="button" className={ibtn+' md:hidden -ml-1'} onClick={onBack} aria-label="Back"><I n="back"/></button>
        <div className={`h-9 w-9 rounded-[28%] bg-gradient-to-br ${t.grad} text-white flex items-center justify-center shrink-0 text-lg select-none`}>{t.icon}</div>
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-[16px] truncate text-[#111b21] dark:text-wa-d-text flex items-center gap-1.5">
            <span>{t.title}</span>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300">
              <I n="lock" className="h-3 w-3"/>Finance Team
            </span>
          </div>
          <div className="text-xs text-[#667781] dark:text-wa-d-sub truncate">{t.shortSub}</div>
        </div>
        <button type="button" onClick={()=>onSwitch(other.id)}
          className="hidden sm:inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg bg-amber-500/15 text-amber-800 dark:text-amber-300 font-medium hover:bg-amber-500/25 shrink-0">
          <span>{other.icon}</span><span>{other.title}</span>
        </button>
        {onOpenFinanceChat&&<button type="button" onClick={onOpenFinanceChat}
          className="text-xs px-2.5 py-1.5 rounded-lg bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/15 font-medium text-[#111b21] dark:text-wa-d-text shrink-0">
          Finance Chat
        </button>}
        <a href={t.url} target="_blank" rel="noreferrer"
          className="text-xs px-2.5 py-1.5 rounded-lg bg-wa/15 text-wa-dark dark:text-wa font-medium hover:bg-wa/25 shrink-0">
          Open in new tab
        </a>
      </div>
    </header>
    <iframe key={t.id} src={t.url} title={t.title} className="flex-1 w-full border-0 bg-white"/>
  </div>;
}
