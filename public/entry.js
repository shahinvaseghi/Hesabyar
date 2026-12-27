import {createTransport} from './transport.js'
const tg=window.Telegram?.WebApp,root=document.querySelector('#app')
async function boot(){
 tg?.ready()
 if(!tg?.initData){root.textContent='برنامه را از داخل تلگرام باز کنید';return}
 const {call}=createTransport(tg.Serverless)
 const auth=await call('dang',{op:'access'})
 const q=new URLSearchParams(location.search)
 if(auth.finance&&auth.dang&&q.has('menu')){
  const {icon}=await import('./icons.js')
  const css=document.createElement('link');css.rel='stylesheet';css.href='/dang.css?v=26';document.head.append(css)
  root.id='dang';document.title='دفترهای من'
  root.innerHTML=`<main class="chooser"><h1>دفترهای من</h1><a href="/"><i>${icon('wallet')}</i><span>حساب‌یار<small>حساب‌ها، تنخواه و اقساط</small></span>${icon('chevron')}</a><a href="/?dang=1"><i>${icon('parties')}</i><span>دنگ‌یار<small>هزینه‌های مشترک و تسویه</small></span>${icon('chevron')}</a></main>`
  return
 }
 if(auth.dang&&(!auth.finance||q.has('dang')||auth.admin&&q.has('grants'))){
  const {startDang}=await import('./dang.js?v=26')
  return startDang(call,auth,q)
 }
 if(!auth.finance)throw Error('دسترسی فعال ندارید. برای دریافت شناسه، /id را به بات بفرستید.')
 window.dangAllowed=auth.dang
 document.title='حساب‌یار'
 await import('./app.js?v=27')
}
boot().catch(e=>{root.textContent=e.message})
