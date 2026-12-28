import {APP_URL} from '../lib/config.js'
import {api,db,EndpointError} from 'sdk';
import {service} from '../lib/runtime.js';
import {identity} from '../lib/service.js';
import {handleDang} from '../lib/dang-store.js';
export default async function(input,ctx){
 try{
  const id=identity(ctx)
  async function notify(target,text,noLink=false){
   try{
    const admin=target==='admin'
    const recipients=admin?JSON.parse((await db.get("SELECT json_extract(data,'$.users') AS users FROM ledger WHERE id=1")).users).filter(u=>u.active&&u.role==='admin').map(u=>u.id):[target]
    for(const to of recipients){
     try{await api.sendMessage({chat_id:Number(to),text,...(noLink?{}:{reply_markup:{inline_keyboard:[[{text:admin?'بررسی عضویت':'باز کردن دنگ‌یار',web_app:{url:APP_URL+(admin?'/?grants=1':'/?dang=1&inbox=1')}}]]}})})}catch{}
    }
   }catch{}
  }
  async function prepare(url){
   try{
    const msg=await api.savePreparedInlineMessage({user_id:Number(id),allow_user_chats:true,allow_bot_chats:false,allow_group_chats:false,allow_channel_chats:false,result:{type:'article',id:globalThis.crypto.randomUUID(),title:'دعوت به دنگ‌یار',input_message_content:{message_text:'دعوت به حساب مشترک در دنگ‌یار\n'+url},reply_markup:{inline_keyboard:[[{text:'بررسی دعوت',url}]]}}})
    return msg.id
   }catch{return ''}
  }
  const result=await handleDang(db,id,input||{},{user:ctx.initData.user,notify,prepare})
  if(input?.op==='boot'&&result.finance&&!result.initial&&!(result.dang&&input.menu)){
   result.ledger=await service.perform('state',{},ctx)
  }
  return result
 }
 catch(e){throw new EndpointError(/[؀-ۿ]/.test(e.message)?e.message:'درخواست دنگ‌یار انجام نشد',{code:'REQUEST_FAILED'})}
}
