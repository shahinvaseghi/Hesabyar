import {createTransport} from './transport.js'
import {icon} from './icons.js'
const tg=window.Telegram?.WebApp,root=document.querySelector('#app')
const {call}=createTransport(tg?.Serverless)
const preloaded=new Set()
function warm(dang){
 if(!dang)document.querySelectorAll('link[data-finance]').forEach(link=>{link.media='all'})
 const assets=dang?['dang.js?v=30','friends.js','persian-date.js']:['app.js?v=28','money-input.js','sms-import.js','reports-ui.js','live.js','search.js','actions.js','advances-ui.js','date-input.js','persian-date.js','xlsx.js','calendar.js','reports.js','statements-ui.js','statements.js']
 for(const file of assets){
  if(preloaded.has(file))continue
  preloaded.add(file)
  const link=document.createElement('link')
  link.rel='modulepreload';link.href='/'+file;document.head.append(link)
 }
}
function fail(e){
 root.removeAttribute('aria-busy')
 root.textContent=e.message||'اتصال برقرار نشد'
 const retry=document.createElement('button')
 retry.textContent='تلاش دوباره';retry.onclick=()=>location.reload()
 root.append(document.createElement('br'),retry)
}
function menu(){
 root.id='dang';document.title='دفترهای من'
  root.innerHTML=`<main class="chooser"><h1>دفترهای من</h1><a href="/"><i>${icon('wallet')}</i><span>حساب‌یار<small>حساب‌ها، تنخواه و اقساط</small></span>${icon('chevron')}</a><a href="/?dang=1"><i>${icon('parties')}</i><span>دنگ‌یار<small>هزینه‌های مشترک و تسویه</small></span>${icon('chevron')}</a></main>`
 const chooser=root.querySelector('.chooser')
 chooser.addEventListener('click',e=>{
  const link=e.target.closest('a')
  if(!link||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
  e.preventDefault()
  if(root.hasAttribute('aria-busy'))return
  root.setAttribute('aria-busy','true')
  link.classList.add('opening')
  link.querySelector('small').textContent='در حال باز کردن دفتر…'
  const url=new URL(link.href)
  url.hash=location.hash
  try{history.replaceState(history.state,'',url)}catch{location.assign(url);return}
  launch(url.searchParams).catch(fail)
 })
 // Only static modules, never request either ledger until a selection.
 warm(true);warm(false)
}
async function launch(q){
 const options={op:'boot',menu:q.has('menu'),dang:q.has('dang'),grants:q.has('grants')}
 if(q.has('invite')){
  const {invitePage}=await import('./friends.js')
  return invitePage(root,call,q.get('invite'))
 }
 const pending=call('dang',options)
 if(!options.menu)warm(options.dang||options.grants)
 const auth=await pending
 if(auth.finance&&auth.dang&&options.menu)return menu()

 if(auth.dang&&(!auth.finance||options.dang||auth.admin&&options.grants)){
  const {startDang}=await import('./dang.js?v=30')
  root.removeAttribute('aria-busy');root.id='app'
  return startDang(call,auth,q)
 }
 if(!auth.finance)throw Error('دسترسی فعال ندارید. برای دریافت شناسه، /id را به بات بفرستید.')
 warm(false)
 window.dangAllowed=auth.dang;window.initialLedger=auth.ledger;delete auth.ledger
 document.title='حساب‌یار'
 root.removeAttribute('aria-busy');root.id='app'
 await import('./app.js?v=28')
}
tg?.ready()
if(!tg?.initData)root.textContent='برنامه را از داخل تلگرام باز کنید'
else launch(new URLSearchParams(location.search)).catch(fail)
