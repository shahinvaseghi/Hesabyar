import {icon} from './icons.js'
import {toISO,toPersian} from './persian-date.js'
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const num=x=>String(x).replace(/[۰-۹٠-٩]/g,c=>c.charCodeAt(0)%16).replace(/[,٬ ]/g,'').replace('٫','.')
const fa=n=>n.toLocaleString('fa-IR'),price=n=>fa(n)+' تومان'
const date=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Tehran'})
function solar(d){const {year,month,day}=toPersian(d);return [year,month,day].join('/')}
const button=(title,act,key='',cls='')=>`<button type="button" class="${cls}" data-action="${act}" data-key="${esc(key)}">${title}</button>`
const field=(label,key,value='',extra='')=>`<label>${label}<input name="${key}" value="${esc(value)}" ${extra}></label>`
const digits='inputmode="numeric"',required=digits+' required'
const when=()=>field('تاریخ شمسی','day',solar(date()).replace(/\d/g,n=>'۰۱۲۳۴۵۶۷۸۹'[n]),'required dir="ltr"')
export async function startDang(call,auth,q){
 document.title='دنگ‌یار'
 const css=document.createElement('link');css.rel='stylesheet';css.href='/dang.css?v=26';document.head.append(css)
 const root=document.querySelector('#app');root.id='dang'
 const admin=auth.admin&&q.has('grants'),api=b=>call('dang',b)
 let s,tab='home',focused='',group='',busy=false
 const name=id=>id==='me'&&!s.owner?'صاحب دفتر':esc(s.people.find(p=>p.id===id)?.name||'شخص')
 const dock=()=>`<nav class="dock">${[['home','home','خانه'],['people','parties','افراد'],['history','audit','گردش'],['books','wallet','دفترها']].map(([key,svg,t])=>button(icon(svg)+t,key,'',tab===key?'current':'')).join('')}</nav>`
 const top=()=>`<header><div class="brandD"><svg viewBox="0 0 40 40" width="38" height="38"><rect width="40" height="40" rx="13" fill="#5847d8"/><path fill="#fff" d="M18 8a12 12 0 1 0 14 14H18Z"/><path fill="#7ef0d2" d="M21 7v12h12A13 13 0 0 0 21 7"/></svg>دنگ‌یار</div><div>${auth.finance?'<a href="/">حساب‌یار</a>':''}${button('<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M20 10a8 8 0 1 0 0 5M20 4v6h-6"/></svg><span class="sr">تازه‌سازی</span>','reload')}</div></header>`
 const avatar=id=>`<i class="avatar tone${s.people.findIndex(p=>p.id===id)%4}">${name(id).startsWith('&')?'•':name(id).slice(0,1)}</i>`
 const empty=t=>`<p class="quiet">${t}</p>`
 const form=(title,body,save='ذخیره')=>`<form><h2>${title}</h2>${body}<footer><button class="main">${save}</button>${button('انصراف','home')}</footer></form>`
 const row=(a,b)=>`<div class="line"><div>${a}</div><div>${b}</div></div>`
 function edge([a,b,v],i){
  return row(`<div class="pair">${avatar(a)}<span>${name(a)} به ${name(b)}<b>${price(v)}</b></span></div>`,i!=null&&(s.owner||s.self===b)?button('ثبت وصول','pay',i):'')
 }
 const cards=edges=>edges.map(e=>edge(e)).join('')||empty('بدهی بازی وجود ندارد.')
 function log(){
  const groups=[...new Set(s.events.map(e=>e.group).filter(Boolean))]
  const events=s.events.filter(e=>(!group||e.group===group)&&(!focused||e.rows?.some(r=>r.id===focused)||e.edges.some(x=>x.slice(0,2).includes(focused)))).reverse()
  return `<section><h2>گردش دفتر</h2><select id="group"><option value="">همه گروه‌ها</option>${groups.map(g=>`<option ${g===group?'selected':''} value="${esc(g)}">${esc(g)}</option>`).join('')}</select>
  <p>جمع هزینه‌ها · ${price(events.reduce((a,e)=>a+(e.kind==='expense'&&!e.void?e.amount:0),0))}</p>
  ${events.map(e=>`<details><summary>${esc(e.title)} ${e.void?' · لغو شده':''}<small>${solar(e.date)} · ${esc(e.group)} ${e.amount?price(e.amount):''}</small></summary>
  ${e.rows?.map(r=>row(name(r.id),`سهم ${price(r.share)}<br>پرداخت ${price(r.paid)}`)).join('')||''}
  ${e.kind==='pay'?name(e.edges[0][0])+' از '+name(e.edges[0][1])+' دریافت کرد':''}
  ${s.owner&&s.events.filter(x=>!x.void).at(-1)?.id===e.id?button('لغو آخرین عملیات','undo',e.id):''}</details>`).join('')||empty('هنوز سندی ثبت نشده.')}</section>`
 }
 function people(){
 return `<section><div class="heading"><h2>افراد دفتر</h2>${s.owner?button(icon('new')+' شخص جدید','person'):''}</div>${s.people.map(p=>{
 const n=s.debts.reduce((v,[a,b,x])=>v+(p.id===b?x:p.id===a?-x:0),0)
 return row(button(avatar(p.id)+'<span>'+name(p.id)+(p.active?'':' (غیرفعال)')+'<small>'+(n?price(Math.abs(n))+(n>0?' طلب':' بدهی'):'تسویه')+'</small></span>','focus',p.id,'profile'),s.owner&&p.id!=='me'?button('ویرایش','person',p.id):'')
 }).join('')}</section>`
 }
 function home(){
 const mine=focused||s.self
 const total=i=>s.debts.filter(e=>e[i]===mine).reduce((a,e)=>a+e[2],0)
 const net=total(1)-total(0)
 const list=s.debts.map((e,i)=>!focused||e.slice(0,2).includes(mine)?edge(e,i):'').filter(Boolean)
 const recent=s.events.filter(e=>!e.void).slice(-3).reverse()
 return `<section class="hero"><svg class="waves" viewBox="0 0 200 155" fill="none" aria-hidden="true">${Array.from({length:18},(_,i)=>`<path d="M-20 ${110-i*4} Q${65+i*3} ${170-i*7} ${110-i*2} ${60-i*3} T210 -15" stroke="white" opacity=".17"/>`).join('')}</svg>
 <div>${focused?name(mine):s.owner?'دفتر شخصی من':'دفتر مشترک · '+esc(s.book)}<span class="chip">${net>0?'طلب خالص':net<0?'بدهی خالص':total(0)?'خالص صفر':'تسویه'}</span></div>
 <h1>${fa(Math.abs(net))} <small>تومان</small></h1>
 <div class="splitD"><div><small>↙ طلب</small><b>${fa(total(1))}</b></div><div><small>↗ بدهی</small><b>${fa(total(0))}</b></div></div></section>
 <div class="quick">${focused?button('بازگشت به افراد','people'):s.owner?button(icon('new')+'ثبت هزینه','expense','','main')+button(icon('parties')+'افزودن شخص','person'):button('مشاهده گردش','history')}</div>
 ${s.proposal&&!focused?button(icon('transactions')+' بررسی پیشنهاد تهاتر','offset','','offer'):''}
 ${s.owner&&s.people.length===1&&!recent.length?`<section class="intro"><i>${icon('parties')}</i><h2>دنگ رو با کی تقسیم می‌کنی؟</h2><p>اول هم‌خرج‌هات رو اضافه کن. برای ثبت سهم هر نفر فقط اسمش کافیه.</p>${button('افزودن اولین نفر','person')}</section>`:`<section><div class="heading"><h2>بدهی‌های باز</h2><em>${fa(list.length)}</em></div>${list.join('')||empty('همه حساب‌ها تسویه شده‌اند.')}</section>`}
 ${focused?log():recent.length?`<section><div class="heading"><h2>آخرین فعالیت‌ها</h2>${button('همه','history')}</div>${recent.map(e=>row(`<div class="pair"><i>${icon(e.kind==='expense'?'receipt':'transactions')}</i><span>${esc(e.title)}<small>${solar(e.date)} · ${esc(e.group||'عمومی')}</small></span></div>`,e.amount?price(e.amount):'تهاتر')).join('')}</section>`:''}`
 }
 function render(){
 let html='',p;back?.[admin||auth.finance||focused||tab!=='home'?'show':'hide']()
 if(admin){
 html=form('دسترسی دنگ‌یار',empty('این مجوز فقط دنگ‌یار را فعال می‌کند. مجوزهای قبلی حساب‌یار مستقل هستند.')+field('نام','name','','required')+field('شناسه تلگرام از /id','id','',required),'فعال کردن')+s.list.map((x,i)=>row(esc(x.name)+' · '+esc(x.id),button(x.enabled?'قطع دسترسی':'فعال کردن','toggle',i))).join('')
 }else if(tab==='books')html=form('دفتر مشترک',empty('شناسه شما برای اشتراک دفتر شخصی‌تان · '+window.Telegram.WebApp.initDataUnsafe.user.id)+field('شناسه تلگرام صاحب دفتر','book','',required),'باز کردن')+button('دفتر شخصی من','own')
 else if(tab==='person'){
 p=s.people.find(x=>x.id===focused)
 html=form('مشخصات شخص',field('نام','name',p?.name,'required maxlength="80"')+field('شناسه تلگرام برای اشتراک (اختیاری)','tg',p?.tg,digits)+empty('این شخص در صورت داشتن مجوز دنگ‌یار، با شناسه شما می‌تواند سهم خود را ببیند و وصول طلبش را ثبت کند.')+`<label><input type="checkbox" name="active" ${p?.active===false?'':'checked'}> فعال</label>`)
 }else if(tab==='expense'){
 html=form('هزینه جدید',field('عنوان','title','','required')+field('مبلغ کل به تومان','amount','',required)+when()+field('گروه یا سفر (اختیاری)','group',group,'list="groups"')+'<datalist id="groups">'+[...new Set(s.events.map(e=>e.group).filter(Boolean))].map(g=>`<option value="${esc(g)}"></option>`).join('')+'</datalist>'+`<div class="toolsD"><label><input type="checkbox" name="equal" checked>تقسیم مساوی</label>${button('من پرداخت کردم','mine')}</div><p>سهم هر نفر را انتخاب کن و مبلغی که پرداخت کرده بنویس.</p><div class="columns"><span>شریک</span><span>سهم ٪</span><span>پرداخت (تومان)</span></div>
 ${s.people.filter(x=>x.active).map(x=>`<div class="share" data-id="${x.id}"><label><input class="member" type="checkbox" checked>${esc(x.name)}</label><input aria-label="درصد" class="pct" placeholder="درصد" inputmode="decimal"><input class="paid" aria-label="پرداخت" placeholder="پرداخت" inputmode="numeric"><small></small></div>`).join('')}<output></output>`,'ثبت هزینه')
 }else if(tab==='offset')html=form('تأیید تهاتر','<h3>قبل</h3>'+cards(s.debts)+'<h3>بعد</h3>'+cards(s.proposal)+empty('مانده خالص افراد ثابت می‌ماند. فقط طرف‌های بدهی تغییر می‌کنند.'),'اعمال تهاتر')
 else if(tab==='pay'){
 const [a,b,v]=s.debts[focused];html=form('ثبت وصول',edge([a,b,v])+field('مبلغ دریافتی به تومان','amount',v,required)+when(),'تأیید دریافت')
 }else html=tab==='people'?people():tab==='history'?log():home()
 root.innerHTML=top()+html+(!admin&&['home','history','people','books'].includes(tab)?dock():'')+'<div role="alert"></div>';if(tab==='expense')update()
 }
 function update(){
 const f=root.querySelector('form'),equal=f.elements.equal.checked
 const list=[...root.querySelectorAll('.share')],n=list.filter(x=>x.querySelector('.member').checked).length
 const amount=+num(f.elements.amount.value)
 const rows=list.map(x=>{
 const checked=x.querySelector('.member').checked,pct=x.querySelector('.pct')
 pct.disabled=equal||!checked
 if(equal){const index=list.filter(y=>y.querySelector('.member').checked).indexOf(x);pct.value=checked?((Math.floor(10000/n)+(index<10000%n?1:0))/100).toFixed(2):''}
 if(!equal&&checked&&!(+num(pct.value)>0))pct.setCustomValidity("درصد سهم را وارد کنید یا تیک را بردارید");else pct.setCustomValidity("");const weight=checked?(equal?1:Math.round(+num(pct.value)*100)):0
 const paid=+num(x.querySelector('.paid').value)
 x.querySelector('small').textContent=checked?'سهم تقریبی '+price(Math.round(amount*weight/(equal?n:10000))):'بدون سهم'
 return {id:x.dataset.id,weight,paid}
 }).filter(r=>r.weight!==0||r.paid!==0)
 const output=root.querySelector('output'),remaining=amount-rows.reduce((a,r)=>a+r.paid,0),weights=rows.reduce((a,r)=>a+r.weight,0)
 const valid=amount>0&&Number.isSafeInteger(amount)&&(equal?n>0:weights===10000)
 if(valid&&weights>0&&rows.every(r=>Number.isSafeInteger(r.weight)&&r.weight>=0)){
 const shares=rows.map(r=>Number(BigInt(amount)*BigInt(r.weight)/BigInt(weights)))
 const order=rows.map((r,i)=>[i,Number(BigInt(amount)*BigInt(r.weight)%BigInt(weights))]).sort((a,b)=>b[1]-a[1])
 const left=amount-shares.reduce((a,b)=>a+b,0)
 for(let i=0;i<left;i++)shares[order[i][0]]++
 rows.forEach((r,i)=>{if(r.weight)list.find(x=>x.dataset.id===r.id).querySelector('small').textContent='سهم '+price(shares[i])})
 }
 output.classList.toggle('ok',valid&&remaining===0)
 output.textContent=(!amount?'مبلغ هزینه را وارد کن':remaining===0?'پرداخت کامل':(remaining<0?'اضافه پرداخت · ':'مانده · ')+price(Math.abs(remaining)))+' | '+(equal?fa(n)+' شریک':fa(weights/100)+'٪')
 return rows
 }
 function reset(){tab='home';focused='';group='';render();window.scrollTo(0,0)}
 async function read(book){s=await api(admin?{op:'grants'}:{op:'read',book});reset()}
 async function save(b){
 s=await api({...b,book:s.book,version:s.version});reset()
 const msg=document.createElement('div')
 msg.className='notice';msg.setAttribute('role','status')
 msg.textContent=({expense:'هزینه ثبت شد',pay:'وصول ثبت شد',person:'اطلاعات شخص ذخیره شد',offset:'تهاتر انجام شد',undo:'عملیات لغو شد',grant:'دسترسی به‌روز شد'})[b.op]
 root.append(msg);setTimeout(()=>msg.remove(),2500)
 }
 async function guard(fn){
 if(busy)return;busy=true;root.inert=true;root.setAttribute('aria-busy','true')
 try{await fn()}catch(e){const a=root.querySelector('[role=alert]');if(!a)throw e;if(e.message.includes('دسترسی')){root.textContent=e.message;return}a.textContent=e.message;a.scrollIntoView({block:'nearest'})}
 finally{busy=false;root.inert=false;root.removeAttribute('aria-busy')}
 }
 root.oninput=e=>{root.querySelector('[role=alert]').textContent='';
 const x=e.target
 if(x.name==='amount'||x.classList.contains('paid')){
  const value=num(x.value)
  if(/^\d+$/.test(value)&&value.length<=13)x.value=fa(Number(value))
 }
 if(tab==='expense')update()
 }
 root.onchange=e=>{if(e.target.id==='group'){group=e.target.value;render()}}
 root.onclick=e=>{
 const b=e.target.closest('[data-action]');if(!b)return
 const {action,key}=b.dataset
 guard(async()=>{
 if(action==='mine'){
 const amount=+num(root.querySelector('[name=amount]').value)
 if(!Number.isSafeInteger(amount)||amount<=0)throw Error('اول مبلغ کل را وارد کن.')
 const inputs=[...root.querySelectorAll('.share')]
 if(inputs.some(el=>el.dataset.id!==s.self&&+num(el.querySelector('.paid').value))&&!confirm('پرداخت‌های دیگر با پرداخت کامل شما جایگزین شوند؟'))return
 inputs.forEach(el=>el.querySelector('.paid').value=el.dataset.id===s.self?fa(amount):'')
 root.querySelector('[role=alert]').textContent='';update();return
 }
 if(action==='home')return admin?location.assign('/'):reset()
 if(action==='reload'||action==='own')return read(action==='own'?'':s.book)
 if(action==='toggle'){const x=s.list[key];if(confirm('تغییر دسترسی '+x.name+'؟'))await save({op:'grant',id:x.id,name:x.name,enabled:!x.enabled});return}
 if(action==='undo'){if(confirm('اثر آخرین سند از حساب‌ها برداشته شود؟'))await save({op:'undo',id:key});return}
 group='';tab=action==='focus'?'home':action;focused=key;render();window.scrollTo(0,0)
 })
 }
 root.onsubmit=e=>{
 e.preventDefault();const f=Object.fromEntries(new FormData(e.target))
 guard(async()=>{
 if(admin)return save({op:'grant',id:num(f.id),name:f.name,enabled:true})
 if(tab==='books')return read(num(f.book))
 if(tab==='person'){
 if(f.tg&&!confirm('اطلاعات مرتبط با این شخص برای شناسه '+num(f.tg)+' قابل مشاهده می‌شود. ادامه می‌دهید؟'))return
 return save({op:tab,id:focused,name:f.name,tg:num(f.tg),active:!!f.active})
 }
 const d=f.day?toISO(...num(f.day).split('/').map(Number)):date()
 const b={op:tab,date:d,amount:+num(f.amount||0)}
 if(tab==='expense')Object.assign(b,{title:f.title,group:f.group,equal:!!f.equal,rows:update()})
 if(tab==='pay')[b.from,b.to]=s.debts[focused]
 if(tab==='offset')b.proposal=s.proposal
 await save(b)
 })
 }
 window.Telegram.WebApp.expand?.();const back=window.Telegram.WebApp.BackButton
 back?.onClick(()=>{if(admin)location.assign('/');else if(tab==='home'&&!focused&&auth.finance)location.assign('/?menu=1');else reset()})
 await read()
}
