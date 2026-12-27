import {uid} from './domain.js';
export function insist(ok,msg='اطلاعات معتبر نیست'){if(!ok)throw Error(msg)}
const label=(v,n=80)=>String(v||'').trim().slice(0,n)
export function telegram(v){const id=String(v);insist(/^[1-9]\d{0,15}$/.test(id)&&Number.isSafeInteger(+id),'شناسه عددی تلگرام معتبر نیست');return id}
export function fresh(id,name){return {people:[{id:'me',name:label(name)||'خودم',tg:id,active:true}],events:[]}}
const sum=a=>a.reduce((x,y)=>x+y,0)
const money=n=>Number.isSafeInteger(n)&&n>=0&&n<=1e12
export function split(total,weights){
 const w=weights.map(x=>BigInt(x)),den=w.reduce((x,y)=>x+y,0n)
 const nums=w.map(x=>x*BigInt(total)),parts=nums.map(x=>Number(x/den))
 const order=nums.map((x,i)=>[i,Number(x%den)]).sort((a,b)=>b[1]-a[1])
 const rest=total-sum(parts);for(let i=0;i<rest;i++)parts[order[i][0]]++
 return parts
}
function match(net){
 const list=sign=>Object.keys(net).filter(k=>net[k]*sign>0).map(k=>[k,net[k]*sign]).sort((a,b)=>b[1]-a[1])
 const from=list(-1),to=list(1),edges=[]
 while(from.length&&to.length){
  const a=from[0],b=to[0],v=Math.min(a[1],b[1])
  edges.push([a[0],b[0],v]);if(!(a[1]-=v))from.shift();if(!(b[1]-=v))to.shift()
 }
 return edges
}
export function balances(s){
 const pairs=new Map(),net=Object.create(null)
 for(const e of s.events)if(!e.void)for(const [a,b,v] of e.edges){
  const k=[a,b].sort().join(':')
  pairs.set(k,(pairs.get(k)||0)+(a<b?v:-v))
  net[a]=(net[a]||0)-v;net[b]=(net[b]||0)+v
  insist([net[a],net[b],pairs.get(k)].every(Number.isSafeInteger))
 }
 const debts=[]
 for(const [k,v] of pairs)if(v){const [a,b]=k.split(':');debts.push(v>0?[a,b,v]:[b,a,-v])}
 const proposal=match(net)
 return {debts,proposal:proposal.length<debts.length||sum(proposal.map(x=>x[2]))<sum(debts.map(x=>x[2]))?proposal:null}
}
export function view(s,id){
 const p=s.people.find(x=>x.tg===id&&x.active);insist(p,'دسترسی به این دفتر ندارید')
 const owner=p.id==='me', {debts,proposal}=balances(s)
 const mine=([a,b])=>owner||a===p.id||b===p.id
 const events=owner?s.events:s.events.filter(e=>e.rows?.some(r=>r.id===p.id)||e.edges.some(mine)).map(e=>({...e,by:'',rows:e.rows?.filter(r=>r.id===p.id),edges:e.edges.filter(mine),void:e.void?true:false}))
 const ids=new Set([p.id,...debts.filter(mine).flat(),...events.flatMap(e=>e.edges.flat())])
 return {self:p.id,owner,people:owner?s.people:s.people.filter(x=>ids.has(x.id)).map(({id,name,active})=>({id,name,active})),events,debts:debts.filter(mine),proposal:owner?proposal:null}
}
export function change(s,id,b){
 const {owner,self,debts,proposal}=view(s,id)
 insist(owner||b.op==='pay','فقط صاحب دفتر مجاز است')
 const person=k=>s.people.find(x=>x.id===k)
 if(b.op==='person'){
  const name=label(b.name),p=b.id?person(b.id):{id:uid()},tg=b.tg?telegram(b.tg):''
  insist(name&&p&&p.id!=='me'&&!s.people.some(x=>x.id!==p.id&&(x.name===name||tg&&x.tg===tg)),'نام یا شناسه تکراری یا نامعتبر است')
  insist(!p.tg||!tg||p.tg===tg,'برای تغییر شناسه، ابتدا اتصال قبلی را حذف کنید');Object.assign(p,{name,tg,active:b.active!==false});if(!b.id)s.people.push(p);return
 }
 const at=new Date().toISOString()
 if(b.op==='undo'){
  const last=s.events.slice().reverse().find(e=>!e.void)
  insist(last&&last.id===b.id,'فقط آخرین عملیات قابل لغو است');last.void={at,by:id};return
 }
 const e={id:uid(),kind:b.op,by:id,at,date:b.date,title:label(b.title,150),group:label(b.group),amount:b.amount}
 insist(/^\d{4}-\d\d-\d\d$/.test(e.date)&&new Date(e.date).toISOString().slice(0,10)===e.date)
 if(b.op==='expense'){
  insist(money(e.amount)&&e.amount&&e.title,'عنوان و مبلغ را کامل کنید')
  insist(Array.isArray(b.rows)&&b.rows.length<=100&&new Set(b.rows.map(r=>r.id)).size===b.rows.length)
  const rows=b.rows.map(r=>{insist(person(r.id)?.active&&money(r.paid)&&Number.isInteger(r.weight)&&r.weight>=0&&r.weight<=10000&&(r.weight||r.paid));return {id:r.id,paid:r.paid,weight:r.weight}})
  insist(sum(rows.map(r=>r.paid))===e.amount,'جمع پرداخت‌ها باید برابر مبلغ هزینه باشد')
  insist(rows.some(r=>r.weight)&&(b.equal?rows.every(r=>r.weight<=1):sum(rows.map(r=>r.weight))===10000),'جمع سهم‌ها باید ۱۰۰ درصد باشد')
  const parts=split(e.amount,rows.map(r=>r.weight))
  e.rows=rows.map((r,i)=>({...r,share:parts[i]}));e.edges=match(Object.fromEntries(e.rows.map(r=>[r.id,r.paid-r.share])))
 }else if(b.op==='pay'){
  const edge=debts.find(([a,c])=>a===b.from&&c===b.to)
  insist(edge&&(owner||self===b.to)&&money(b.amount)&&b.amount>0&&b.amount<=edge[2],'وصول فقط توسط طلبکار یا صاحب دفتر و تا سقف بدهی مجاز است')
  e.edges=[[b.to,b.from,b.amount]];e.title='وصول طلب'
 }else if(b.op==='offset'){
  insist(proposal&&JSON.stringify(proposal)===JSON.stringify(b.proposal),'پیشنهاد تغییر کرده است')
  e.edges=[...debts.map(([a,c,v])=>[c,a,v]),...proposal];e.title='تهاتر تأییدشده';e.amount=0
 }else throw Error('عملیات ناشناخته')
 s.events.push(e);balances(s)
}
