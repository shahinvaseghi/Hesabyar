import {icon} from './icons.js'
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const price=x=>Number(x||0).toLocaleString('fa-IR')+' تومان'
const btn=(a,t,k='',cls='')=>`<button type="button" class="${cls}" data-action="${a}" data-key="${esc(k)}">${t}</button>`
const title=p=>p?.display||p?.full||'عضو دنگ‌یار'
const user=p=>p?.username?'@'+esc(p.username):''
const photo=p=>p?.photo&&p.photo.startsWith('https://')?`<img class="face" alt="" referrerpolicy="no-referrer" src="${esc(p.photo)}">`:''
export const picture=photo
function card(p){
 return `<div class="pair">${photo(p)||'<i>'+icon('parties')+'</i>'}<span><b>${esc(title(p))}</b><small>${p?.display?esc(p.full)+' ':''}<bdi dir="ltr">${user(p)}</bdi></small></span></div>`
}
export function share(url,prepared,join=false){
 const tg=window.Telegram.WebApp
 if(prepared&&tg.shareMessage&&tg.isVersionAtLeast?.('8.0')){
  try{tg.shareMessage(prepared);return}catch{}
 }
 const href='https://t.me/share/url?url='+encodeURIComponent(url)+'&text='+encodeURIComponent(join?'عضویت در دنگ‌یار و ساخت دفتر شخصی':'دعوت به حساب مشترک دنگ‌یار')
 if(tg.openTelegramLink)tg.openTelegramLink(href);else window.open(href,'_blank','noopener')
}
export async function invitePage(root,call,token){
 root.id='dang';document.title='دعوت دنگ‌یار'
 const api=b=>call('dang',{...b,token})
 const go=()=>{location.replace('/?dang=1'+location.hash)}
 const item=await api({op:'preview'})
 if(item.member&&!item.personal){go();return}
 const book=item.member?await call('dang',{op:'read'}):null
 const choices=book?.people.filter(p=>p.active&&p.id!=='me'&&!p.peer&&!p.external&&!p.tg)||[]
 root.innerHTML=`<section class="invite-page"><h2>${item.personal?'دعوت به حساب مشترک':'عضویت در دنگ‌یار'}</h2>
 ${item.personal?card(item.card):''}
 <p>${item.member?'با پذیرش دعوت، درخواست اتصال برای دعوت‌کننده ارسال می‌شود. فقط هزینه‌های مشترک تأییدشده بین شما ثبت خواهند شد.':item.personal?'ابتدا برای دفتر شخصی‌ات درخواست عضویت بده. بعد از تأیید مدیر، همین دعوت برای بررسی نمایش داده می‌شود.':'دفتر شخصی خودت را بساز. عضویت با تأیید مدیر انجام می‌شود و دسترسی به حساب‌یار نمی‌دهد.'}</p>
 ${choices.length?`<label>اتصال به شخص قبلی (اختیاری)<select><option value="">شخص جدید یا اتصال موجود</option>${choices.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></label>`:''}
 <div class="quick">${btn('accept',item.member?'قبول دعوت':'درخواست عضویت','','main')}${btn('decline',item.member?'رد دعوت':'انصراف')}</div><p role="alert"></p></section>`
 root.onclick=async e=>{
  const action=e.target.closest('button')?.dataset.action
  if(!action||root.inert)return
  if(action==='return'){go();return}
  if(!item.member&&action==='decline'){window.Telegram.WebApp.close();return}
  root.inert=true
  try{
   if(!item.member){
    await api({op:'register'})
    root.innerHTML='<section><h2>در انتظار تأیید مدیر</h2><p>نتیجه از طریق همین بات به تو اعلام می‌شود.</p></section>'
   }else{
    await api({op:action==='accept'?'acceptInvite':'declineInvite',version:book.version,target:root.querySelector('select')?.value||''})
    root.innerHTML='<section><h2>'+(action==='accept'?'در انتظار تأیید دعوت‌کننده':'دعوت رد شد')+'</h2>'+btn('return','دفتر من')+'</section>'
   }
  }catch(err){root.querySelector('[role=alert]').textContent=err.message}finally{root.inert=false}
 }
}
export function membership(s){
 const pending=s.list.filter(x=>x.enabled===2)
 return `<section><h2>عضویت در دنگ‌یار</h2><p>این لینک فقط برای درخواست دفتر شخصی است و کسی را به طرف‌حساب‌هایت اضافه نمی‌کند.</p>
 ${linkBox(s.joinLink,'join')}</section>
 <section><h2>درخواست عضویت · ${pending.length.toLocaleString('fa-IR')}</h2>
 ${pending.map(p=>`<div class="line"><b>${esc(p.name)}</b><div>${btn('allow','تأیید',p.id,'main')}${btn('deny','رد',p.id)}</div></div>`).join('')||'<p>درخواستی در انتظار بررسی نیست.</p>'}</section>
 <section><h2>دسترسی‌ها</h2>${s.list.map((p,i)=>p.enabled===2?'':`<div class="line"><span>${esc(p.name)}<small>${p.enabled?'فعال':'غیرفعال'}</small></span>${btn('toggle',p.enabled?'قطع دسترسی':'فعال کردن',i)}</div>`).join('')}</section>`
}
function linkBox(url,key){
 return `<div class="linksD"><input dir="ltr" readonly aria-label="لینک دعوت" value="${esc(url)}"><div class="quick">${btn('sendInvite','ارسال در تلگرام',key,'main')}${btn('copy','کپی',key)}${btn('qr','QR',key)}</div><canvas hidden></canvas></div>`
}
export function shared(s){
 if(!s.owner)return btn('own','بازگشت به دفتر خودم')
 return `<div class="quick socialD">${btn('invite',icon('parties')+'دعوت دوست') }${btn('inbox',icon('bell')+'درخواست‌ها'+(s.requests?.length?' ('+s.requests.length.toLocaleString('fa-IR')+')':''))}</div>
 ${s.shared?.length?`<section><h2>مشترک با من</h2>${s.shared.map(x=>`<div class="line"><span><b>${esc(x.name)}</b><small>${esc(x.title)} · ${x.count.toLocaleString('fa-IR')} هزینه</small>${x.share!=null?'سهم آخرین هزینه '+price(x.share):''}</span>${btn('shared','مشاهده',x.id)}</div>`).join('')}<small>سوابق پیشین در دفتر ثبت‌کننده‌اند و دوباره به ماندهٔ شخصی اضافه نمی‌شوند.</small></section>`:''}
 ${s.resume?`<section>${btn('resume','بررسی دعوت قبلی',s.resume)}</section>`:''}`
}
export function inbox(s){
 const requests=s.requests||[]
 const candidates=s.people.filter(p=>p.id!=='me'&&p.active&&!p.tg&&!p.peer&&!p.external)
 const review=requests.map(x=>{
  const info=x.info
  return `<section>${x.card?card(x.card):''}<h2>${x.type==='friend'?'اتصال به '+esc(x.name):esc(info?.title||x.title)}</h2>
  ${info?.target?`<p>اتصال به شخص موجود · ${esc(info.target)}</p>`:''}
  ${x.type==='friend'&&!x.out?'<p>فقط اگر این شخص را می‌شناسی تأیید کن. نام مستعار و اطلاعات خصوصی دفترت به اشتراک گذاشته نمی‌شود.</p>':''}
  ${x.type==='friend'&&!x.out&&!info?.target&&candidates.length?`<label>اتصال به شخص قبلی (اختیاری)<select><option value="">شخص جدید یا اتصال موجود</option>${candidates.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></label>`:''}
  ${info?.date?`<small>${new Date(info.date+'T12:00Z').toLocaleDateString('fa-IR')}</small>`:''}
  ${info?.share!=null?`<p>سهم شما ${price(info.share)} · پرداخت شما ${price(info.paid)}</p>`:''}
  ${(info?.lines||[]).map(([a,b,v])=>`<p>${esc(a)} به ${esc(b)} · ${price(v)}</p>`).join('')}
  ${x.out||x.accepted?`<p>منتظر پاسخ دیگران ${x.out?' · '+x.count+' از '+x.total:''}</p>`:''}
  <div class="quick">${!x.out&&!x.accepted?btn('approve','تأیید',x.id,'main'):''}${btn('reject',x.out?'لغو درخواست':'رد',x.id)}</div></section>`
 }).join('')
 return `<section><h2>درخواست‌ها</h2><p>${requests.length?'تا تأیید همهٔ افراد، مبالغ وارد مانده نمی‌شوند.':'درخواست بازی نداری.'}</p>${btn('refreshInbox','به‌روزرسانی')}</section>${review}
 <section><h2>دعوت‌های من</h2>${(s.invites||[]).map(i=>`<details><summary>${esc(s.people.find(p=>p.id===i.target)?.name||'دعوت دوست')} · ${i.expired?'منقضی':new Date(i.expires).toLocaleString('fa-IR')}</summary>${i.expired?'':linkBox(i.url,i.token)}${btn('cancelInvite','لغو دعوت',i.token)}</details>`).join('')||'<p>لینک بازی نداری.</p>'}${btn('another','دعوت جدید')}</section>
 <section><h2>فعالیت‌های اخیر</h2>${(s.notices||[]).map(n=>`<p>${esc(n.text)}<small>${new Date(n.at).toLocaleString('fa-IR')}</small></p>`).join('')||'<p>هنوز فعالیتی ثبت نشده.</p>'}</section>`
}
export function myProfile(s){
 const link=s.invites?.find(i=>!i.target&&!i.expired)
 return `<form><h2>پروفایل من</h2>${card(s.profile)}<label>نام نمایشی<input name="display" maxlength="72" value="${esc(s.profile?.display)}" placeholder="نام تلگرام"></label><p>نام و تصویر تلگرام هنگام ورود به‌روز می‌شوند. هر کاربر می‌تواند برای شما یک نام خصوصی انتخاب کند.</p><footer><button class="main">ذخیره</button>${btn('home','بازگشت')}</footer></form>
 <section><h2>لینک شخصی</h2><p>دعوت یک‌بارمصرف است و تا ۷۲ ساعت اعتبار دارد. هر اتصال را خودت تأیید می‌کنی.</p>${link?linkBox(link.url,link.token):btn('createLink','ساخت لینک و QR')}</section>
 <section><h2>لینک عمومی عضویت</h2>${linkBox(s.joinLink,'join')}</section>`
}
export function personTools(p,s){
 if(!p)return ''
 const choices=s.people.filter(x=>x.active&&x.id!=='me'&&x.id!==p.id&&!x.peer&&!x.tg&&!x.external)
 return `<section>${p.peer?card(p.card):p.active?btn('invite','دعوت و اتصال همین شخص',p.id):''}
 ${!p.peer&&!p.tg?`<p>حذف فقط برای افراد بدون سابقه است.</p>${btn('remove','حذف شخص',p.id)}
 ${choices.length?`<details><summary>ادغام با شخص دستی دیگر</summary><select id="mergeTarget">${choices.map(x=>`<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select>${btn('merge','ادغام و حفظ سوابق',p.id)}</details>`:''}`:''}</section>`
}
