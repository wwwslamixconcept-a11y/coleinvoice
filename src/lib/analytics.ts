import { calculateTotal, round } from './calculations'
import type { DocumentData, InvoicePayment } from './types'
export type AnalyticsDocument = Pick<DocumentData, 'id'|'type'|'status'|'currency'|'created_at'|'items'|'discount_type'|'discount_value'|'tax_rate'|'shipping'|'amount_paid'|'template_id'>
export type AnalyticsPayment = Pick<InvoicePayment, 'id'|'document_id'|'amount'|'paid_at'>
export interface AnalyticsData { documents: AnalyticsDocument[]; payments: AnalyticsPayment[]; customer_count: number }
export type Period = 'today'|'week'|'month'|'year'|'all'
const amount = (n: unknown) => Number.isFinite(Number(n)) ? Math.max(0, Number(n)) : 0
const sum = (values: number[]) => round(values.reduce((a,b)=>a+b,0))
// Reporting uses the business owner's browser timezone; weeks begin Monday.
export function dateKey(date: Date) { return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}` }
function startOf(now: Date, period: Period) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  if(period==='week') d.setDate(d.getDate()-((d.getDay()+6)%7))
  if(period==='month') d.setDate(1)
  if(period==='year') d.setMonth(0,1)
  return d
}
export function summarize(data: AnalyticsData, currency: string, period: Period, now = new Date()) {
  const start = dateKey(startOf(now,period)), end = dateKey(now)
  const inPeriod = (day:string) => day<=end && (period==='all'||day>=start)
  const documents = data.documents.filter(d=>d.currency===currency)
  const invoices = documents.filter(d=>d.type==='invoice' && d.status!=='draft' && d.template_id!=='manual' && d.template_id!=='corporate-write-in' && calculateTotal(d).total>0)
  const ids = new Set(invoices.map(d=>d.id))
  const seen = new Set<string>()
  const payments = data.payments.filter(p=>{if(!ids.has(p.document_id)||seen.has(p.id)||!Number.isFinite(Date.parse(p.paid_at)))return false;seen.add(p.id);return true})
  const entries = payments.map(p=>({id:p.document_id, day:dateKey(new Date(p.paid_at)), amount:amount(p.amount)}))
  const received = new Map<string,number>()
  for(const e of entries) received.set(e.id,round((received.get(e.id)||0)+e.amount))
  let outstanding=0,undated=0, paid=0,partial=0,unpaid=0
  for(const d of invoices) {
    const total=calculateTotal(d).total
    const logged=received.get(d.id)||0
    const actual=Math.max(logged,amount(d.amount_paid),d.status==='paid'?total:0)
    undated+=Math.max(0,actual-logged)
    outstanding+=Math.max(0,total-actual)
    if(actual>=total)paid++;else if(actual>0)partial++;else unpaid++
  }
  const earnings=(p:Period)=>sum(entries.filter(e=>e.day<=end&&(p==='all'||e.day>=dateKey(startOf(now,p)))).map(e=>e.amount))
  const months=Array.from({length:6},(_,i)=>{
    const d=new Date(now.getFullYear(),now.getMonth()-5+i,1), key=dateKey(d).slice(0,7)
    return {label:d.toLocaleDateString('en',{month:'short',year:'2-digit'}),value:sum(entries.filter(e=>e.day.startsWith(key)&&e.day<=end).map(e=>e.amount))}
  })
  const periodEntries=entries.filter(e=>inPeriod(e.day))
  const buckets=new Map<string,number>()
  for(const e of periodEntries){const key=period==='year'||period==='all'?e.day.slice(0,7):e.day;buckets.set(key,round((buckets.get(key)||0)+e.amount))}
  const trend=[...buckets].sort(([a],[b])=>a.localeCompare(b)).map(([label,value])=>({label,value}))
  const created=documents.filter(d=>inPeriod(dateKey(new Date(d.created_at))))
  return {earnings:earnings(period),today:earnings('today'),week:earnings('week'),month:earnings('month'),year:earnings('year'),all:earnings('all'),outstanding:round(outstanding),undated:round(undated),paid,partial,unpaid,months,trend,createdInvoices:created.filter(d=>d.type==='invoice').length,createdReceipts:created.filter(d=>d.type==='receipt').length,createdEstimates:created.filter(d=>d.type==='estimate').length,customers:data.customer_count}
}
