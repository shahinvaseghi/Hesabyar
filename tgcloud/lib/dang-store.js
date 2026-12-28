import {social,joinLink} from './dang-social.js'
import {telegram,insist} from './dang.js';
export async function rights(db,id){
 const row=await db.get("SELECT (SELECT json_extract(data,'$.users') FROM ledger WHERE id=1) AS members, (SELECT enabled FROM dang_access WHERE id=:id) AS enabled",{':id':id})
 const user=row.members&&JSON.parse(row.members).find(u=>u.id===id&&u.active)
 const admin=user?.role==='admin'
 return {finance:!!user,admin,dang:admin||row.enabled===1}
}
export async function handleDang(db,id,b,env={}){
 return dispatch(db,id,b,await rights(db,id),env)
}
async function dispatch(db,id,b,auth,env){
 if(b.op==='boot'){
  if(auth.dang&&!(auth.finance&&b.menu)&&(!auth.finance||b.dang||auth.admin&&b.grants)){
   return {...auth,initial:await dispatch(db,id,{op:auth.admin&&b.grants?'grants':'read'},auth,env)}
  }
  return auth
 }
 if(b.op==='access')return auth
 if(['grants','grant'].includes(b.op)){
  insist(auth.admin,'فقط مدیر حساب‌یار')
  if(b.op==='grant'){
   const key=telegram(b.id),name=String(b.name||'').trim().slice(0,80)
   insist(name&&typeof b.enabled==='boolean')
   if(b.review){
    const changed=await db.run('UPDATE dang_access SET enabled=:enabled WHERE id=:id AND enabled=2',{':enabled':b.enabled?1:0,':id':key})
    insist(changed.rowsAffected===1,'این درخواست قبلاً بررسی شده است')
    await env.notify?.(key,b.enabled?'عضویت شما در دنگ‌یار تأیید شد.':'درخواست عضویت شما پذیرفته نشد.',!b.enabled)
   }else await db.run('INSERT INTO dang_access(id,name,enabled) VALUES(:id,:name,:enabled) ON CONFLICT(id) DO UPDATE SET name=excluded.name,enabled=excluded.enabled',{':id':key,':name':name,':enabled':b.enabled?1:0})
  }
  return {joinLink,list:await db.all('SELECT id,name,enabled FROM dang_access ORDER BY name')}
 }
 return social(db,id,b,auth,{...env,allowed:async who=>(await rights(db,who)).dang})
}
