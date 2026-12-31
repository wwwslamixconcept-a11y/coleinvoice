import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BarChart3, Crown, RefreshCw, Lock } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { summarize, type AnalyticsData, type Period } from '../lib/analytics'
import { formatCurrency, DEFAULT_DOCUMENT_CURRENCY } from '../lib/calculations'

const periods: {value:Period;label:string}[] = [{value:'today',label:'Today'},{value:'week',label:'This week'},{value:'month',label:'This month'},{value:'year',label:'This year'},{value:'all',label:'All time'}]
function Metric({label,value,detail}:{label:string;value:string|number;detail?:string}) {return <div className="card min-w-0 p-4 sm:p-5"><p className="text-sm font-medium text-slate-500">{label}</p><p className="mt-2 break-words text-xl font-bold text-slate-900 sm:text-2xl">{value}</p>{detail&&<p className="mt-1 text-xs text-slate-500">{detail}</p>}</div>}
function Bars({points,money}:{points:{label:string;value:number}[];money:(v:number)=>string}) {
  const max=Math.max(1,...points.map(p=>p.value))
  if(!points.length||points.every(p=>p.value===0))return <p className="py-8 text-center text-sm text-slate-500">No recorded payments in this period.</p>
  return <div className="mt-5 space-y-3">{points.map(p=><div key={p.label}><div className="flex flex-wrap justify-between gap-1 text-xs text-slate-600"><span>{p.label}</span><strong>{money(p.value)}</strong></div><div className="mt-1 h-3 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-brand-600" style={{width:`${p.value/max*100}%`}} /></div></div>)}</div>
}
export default function BusinessAnalytics(){
  const {user}=useAuth()
  const [data,setData]=useState<AnalyticsData|null>(null)
  const [state,setState]=useState<'loading'|'locked'|'error'|'ready'>('loading')
  const [error,setError]=useState('')
  const [refresh,setRefresh]=useState(0)
  const [period,setPeriod]=useState<Period>('week')
  const [currency,setCurrency]=useState(DEFAULT_DOCUMENT_CURRENCY)
  useEffect(()=>{
    let cancelled=false
    let request=0
    async function load(){
      const current=++request
      setState('loading');setData(null);setError('')
      try{
        const result=await supabase.rpc('get_business_analytics')
        if(cancelled||current!==request)return
        if(result.error){if(result.error.code==='42501'){setState('locked');return}throw result.error}
        const payload=result.data as AnalyticsData
        if(!payload||!Array.isArray(payload.documents)||!Array.isArray(payload.payments))throw new Error('Invalid analytics response')
        setData(payload);setCurrency(old=>payload.documents.some(d=>d.currency===old)?old:payload.documents[0]?.currency||DEFAULT_DOCUMENT_CURRENCY);setState('ready')
      }catch(e){if(!cancelled&&current===request){setError((e as {message?:string})?.message||'Unable to load analytics');setState('error')}}
    }
    if(user)void load()
    const recheck=()=>{if(document.visibilityState==='visible')void load()}
    document.addEventListener('visibilitychange',recheck)
    const timer=window.setInterval(recheck,60000)
    return()=>{cancelled=true;window.clearInterval(timer);document.removeEventListener('visibilitychange',recheck)}
  },[user?.id,refresh])
  const currencies=[...new Set(data?.documents.map(d=>d.currency)||[DEFAULT_DOCUMENT_CURRENCY])].sort()
  const money=(v:number)=>formatCurrency(v,currency)
  const stats=data?summarize(data,currency,period):null
  return <div className="mx-auto max-w-7xl px-4 pb-28 pt-7 sm:px-6 lg:px-8">
    <Link to="/dashboard" className="text-sm font-semibold text-brand-600">← Overview</Link>
    <div className="mb-6 mt-4 flex flex-wrap items-start justify-between gap-3"><div><p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-brand-600"><Crown size={15}/> Premium</p><h1 className="mt-2 text-3xl font-bold text-slate-900">Business Analytics</h1><p className="mt-1 text-sm text-slate-500">Track earnings, payments and business performance.</p></div><button type="button" onClick={()=>setRefresh(v=>v+1)} className="btn-secondary" disabled={state==='loading'}><RefreshCw size={16}/> Refresh</button></div>
    {state==='loading'&&<div role="status" className="card p-10 text-center text-slate-500">Loading analytics…</div>}
    {state==='locked'&&<div className="card mx-auto max-w-xl p-8 text-center"><Lock className="mx-auto h-12 w-12 text-brand-600"/><h2 className="mt-4 text-xl font-bold">Unlock Business Analytics</h2><p className="my-4 text-slate-600">Available exclusively to active Monthly and Yearly Premium subscribers.</p><Link to="/pricing" className="btn-primary">Upgrade to Premium</Link></div>}
    {state==='error'&&<div role="alert" className="card p-6"><h2 className="font-bold text-rose-700">Analytics unavailable</h2><p className="mt-2 break-words text-sm text-slate-600">{error}</p><p className="mt-2 text-sm text-slate-500">If this is a new installation, apply the Business Analytics SQL migration first.</p></div>}
    {state==='ready'&&stats&&<>
      <div className="mb-5 flex flex-wrap gap-3"><label className="text-sm font-semibold text-slate-700">Period<select className="input mt-1 block rounded-lg border border-slate-300 bg-white p-2" value={period} onChange={e=>setPeriod(e.target.value as Period)}>{periods.map(p=><option key={p.value} value={p.value}>{p.label}</option>)}</select></label><label className="text-sm font-semibold text-slate-700">Currency<select className="input mt-1 block rounded-lg border border-slate-300 bg-white p-2" value={currency} onChange={e=>setCurrency(e.target.value)}>{(currencies.length?currencies:[DEFAULT_DOCUMENT_CURRENCY]).map(c=><option key={c}>{c}</option>)}</select></label></div>
      <div className="mb-5 rounded-2xl bg-brand-600 p-6 text-white"><p className="text-sm text-brand-100">Total money received · {periods.find(p=>p.value===period)?.label}</p><p className="mt-2 break-words text-3xl font-bold sm:text-4xl">{money(stats.earnings)}</p><p className="mt-2 text-xs text-brand-100">Recorded invoice payments, not invoice face value</p></div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><Metric label="Today" value={money(stats.today)}/><Metric label="This week" value={money(stats.week)}/><Metric label="This month" value={money(stats.month)}/><Metric label="This year" value={money(stats.year)}/></div>
      <div className="mt-5 grid gap-4 lg:grid-cols-2"><section className="card p-5"><h2 className="flex items-center gap-2 font-bold"><BarChart3 size={20} className="text-brand-600"/> Revenue trend</h2><Bars points={stats.trend} money={money}/></section><section className="card p-5"><h2 className="font-bold">Monthly revenue comparison</h2><p className="mt-1 text-xs text-slate-500">Last six calendar months</p><Bars points={stats.months} money={money}/></section></div>
      <h2 className="mb-3 mt-7 font-bold">Current payment status · all time</h2><div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><Metric label="Outstanding balance" value={money(stats.outstanding)}/><Metric label="Fully paid" value={stats.paid}/><Metric label="Partly paid" value={stats.partial}/><Metric label="Unpaid" value={stats.unpaid}/></div>
      <h2 className="mb-3 mt-7 font-bold">Business activity</h2><div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><Metric label="Invoices created" value={stats.createdInvoices} detail="Selected period"/><Metric label="Receipts created" value={stats.createdReceipts} detail="Selected period"/><Metric label="Estimates created" value={stats.createdEstimates} detail="Selected period"/><Metric label="Saved customers" value={stats.customers} detail="All currencies · all time"/></div>
      {stats.undated>0&&<div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"><strong>Historical payments without a recorded date: {money(stats.undated)}</strong><p className="mt-1">Included in current payment status, but excluded from dated revenue totals.</p></div>}
      <p className="mt-5 text-xs leading-relaxed text-slate-500">Revenue includes dated invoice payment records only. Standalone receipts are counted separately to avoid double counting. Drafts and blank manual invoices are excluded from payment status. Dates use your device timezone; weeks start Monday. Earnings are gross receipts, not profit.</p>
    </>}
  </div>
}
