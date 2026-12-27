import {fresh,view,change,telegram,insist} from './dang.js';
export async function rights(db,id){
 const row=await db.get('SELECT data FROM ledger WHERE id=1')
 const user=row&&JSON.parse(row.data).users.find(u=>u.id===id&&u.active)
 const admin=user?.role==='admin'
 const grant=await db.get('SELECT name,enabled FROM dang_access WHERE id=:id',{':id':id})
 return {finance:!!user,admin,dang:admin||grant?.enabled===1}
}
export async function handleDang(db,id,b){
 const auth=await rights(db,id)
 if(b.op==='access')return auth
 if(['grants','grant'].includes(b.op)){
  insist(auth.admin,'فقط مدیر حساب‌یار')
  if(b.op==='grant'){
   const key=telegram(b.id),name=String(b.name||'').trim().slice(0,80)
   insist(name&&typeof b.enabled==='boolean')
   await db.run('INSERT INTO dang_access(id,name,enabled) VALUES(:id,:name,:enabled) ON CONFLICT(id) DO UPDATE SET name=excluded.name,enabled=excluded.enabled',{':id':key,':name':name,':enabled':b.enabled?1:0})
  }
  return {list:await db.all('SELECT id,name,enabled FROM dang_access ORDER BY name')}
 }
 insist(auth.dang,'دسترسی دنگ‌یار فعال نیست')
 const key=b.book?telegram(b.book):id,params={':id':key}
 let row=await db.get('SELECT version,data FROM dang_books WHERE id=:id',params)
 if(!row&&key===id){
  await db.run('INSERT OR IGNORE INTO dang_books(id,version,data) VALUES(:id,0,:data)',{...params,':data':JSON.stringify(fresh(id,'خودم'))})
  row=await db.get('SELECT version,data FROM dang_books WHERE id=:id',params)
 }
 insist(row,'دسترسی به این دفتر ندارید')
 const s=JSON.parse(row.data)
 if(b.op!=='read'){
  const conflict='دفتر تغییر کرده، ابتدا تازه‌سازی کنید'
  insist(row.version===b.version,conflict)
  change(s,id,b)
  const updated=await db.run('UPDATE dang_books SET data=:data,version=version+1 WHERE id=:id AND version=:v',{...params,':data':JSON.stringify(s),':v':row.version})
  insist(updated.rowsAffected===1,conflict);row.version++
 }
 return {...view(s,id),book:key,version:row.version}
}
