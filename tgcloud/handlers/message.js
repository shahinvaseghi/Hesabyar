import {api,db} from 'sdk';
import {store,service} from '../lib/runtime.js';
import {APP_URL} from '../lib/config.js';
import {configureMenu} from '../lib/menu.js';
import {smsImportLink} from '../lib/sms-import.js';
export default async function(message){
 if(message.chat?.type!=='private'||!message.from?.id||message.from.is_bot)return;
 if(/^\/id(?:@\w+)?(?:\s|$)/.test(message.text||'')){await api.sendMessage({chat_id:message.chat.id,text:`شناسه عددی تلگرام شما: ${message.from.id}`});return;}
 const link=/^\/start(?:@\w+)?\s+dy_(join|[1-9]\d{0,15}_[a-f0-9]{32})$/.exec((message.text||'').trim())
 if(link&&APP_URL){
  const join=link[1]==='join'
  await api.sendMessage({chat_id:message.chat.id,text:join?'عضویت در دنگ‌یار و ساخت دفتر شخصی':'دعوت به حساب مشترک دنگ‌یار؛ جزئیات را قبل از پذیرش بررسی کنید.',reply_markup:{inline_keyboard:[[{text:join?'درخواست عضویت':'بررسی دعوت',web_app:{url:APP_URL+'/?dang=1&invite='+link[1]}}]]}})
  return
 }
 let state;try{({state}=await store.load())}catch{await api.sendMessage({chat_id:message.chat.id,text:'برنامه در حال راه‌اندازی است. برای دریافت شناسه خود /id را بفرستید.'});return;}
 const u=state.users.find(u=>u.id===String(message.from.id)&&u.active);if(!u||/^\/dang(?:@\w+)?(?:\s|$)/.test(message.text||'')){
 const grant=await db.get('SELECT enabled FROM dang_access WHERE id=:id',{':id':String(message.from.id)});
 if((grant?.enabled===1||u?.role==='admin')&&APP_URL){
 const web_app={url:APP_URL+'/?dang=1'};
 if(u)await configureMenu(message.chat.id,true);else await api.setChatMenuButton({chat_id:message.chat.id,menu_button:{type:'web_app',text:'دنگ‌یار',web_app}});
 await api.sendMessage({chat_id:message.chat.id,text:'دنگ‌یار | دفتر شخصی شما',reply_markup:{inline_keyboard:[[{text:'ورود به دنگ‌یار',web_app}]]}});
 }return;
}
 if(/^\/android(?:@\w+)?(?:\s|$)/.test(message.text||'')||/^\/start(?:@\w+)?\s+android$/.test((message.text||'').trim())){try{await service.perform('androidDownload',{}, {initData:{user:message.from}});}catch{await api.sendMessage({chat_id:message.chat.id,text:'ارسال فایل انجام نشد؛ کمی بعد /android را دوباره بفرستید.'});}return;}
 const sms=APP_URL?smsImportLink(message.text,APP_URL):null;
 if(sms){await api.sendMessage({chat_id:message.chat.id,...sms});return;}
 if(/^\/(start|help)(?:@\w+)?(?:\s|$)/.test(message.text||'')){
  const both=u.role==='admin'||(await db.get('SELECT enabled FROM dang_access WHERE id=:id',{':id':u.id}))?.enabled===1;
  if(APP_URL)await configureMenu(message.chat.id,both);
  const buttons=[{text:'حساب‌یار',web_app:{url:APP_URL}}];
  if(both)buttons.push({text:'دنگ‌یار',web_app:{url:APP_URL+'/?dang=1'}});
  await api.sendMessage({chat_id:message.chat.id,text:both?'کدام دفتر را باز می‌کنید؟':'حساب‌یار | دفتر مالی شما\nدریافت اپ اندروید: /android',...(APP_URL?{reply_markup:{inline_keyboard:[buttons]}}:{})});
 }
 await service.perform('state',{}, {initData:{user:message.from}});
 await service.perform('maintenance',{}, {initData:{user:message.from}});
}
