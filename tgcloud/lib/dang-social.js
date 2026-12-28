import * as config from './config.js'
const botURL='https://t.me/'+(config.BOT_USERNAME||'')
import {fresh,view,change,balances,insist,telegram} from './dang.js'
export const joinLink=botURL+'?start=dy_join'
export const urlFor=token=>botURL+'?start=dy_'+token
const uuid=()=>globalThis.crypto.randomUUID().replace(/-/g,'')
const clean=(v,n=72)=>String(v||'').trim().slice(0,n)
const conflict='دفتر تغییر کرده است. تازه‌سازی کنید.'
const unavailable='دعوت لغو شده، منقضی شده یا قبلاً استفاده شده است.'
const find=(s,p)=>s.people.find(x=>x.id===p)
const linked=(s,id)=>s.people.find(x=>x.peer===id)
const contact=(s,id)=>linked(s,id)||s.people.find(x=>x.id!=='me'&&x.tg===id)
const pending=s=>s.requests.filter(x=>x.state==='waiting')
const open=i=>i.state==='open'&&i.expires>Date.now()
const publicName=s=>s.profile?.display||s.profile?.full||'عضو دنگ‌یار'
function init(s){
 s.requests??=[];s.invites??=[];s.notices??=[]
 return s
}
function notice(s,text){s.notices.unshift({text,at:Date.now()});s.notices.length=Math.min(15,s.notices.length)}
export function profile(user,old={}){
 const full=clean([user.first_name,user.last_name].filter(Boolean).join(' '))||old.full||'عضو دنگ‌یار'
 const photo=String(user.photo_url||'')
 return {full,display:old.display||'',username:clean(user.username,40),photo:/^https:\/\/(?:[a-z0-9-]+\.)*(?:t\.me|telegram\.org|telegram-cdn\.org)\//i.test(photo)?photo.slice(0,1000):''}
}
async function load(db,id,create=false,user){
 let row=await db.get('SELECT version,data FROM dang_books WHERE id=:id',{':id':id})
 if(!row&&create){
  const state=fresh(id,'خودم')
  if(user)state.profile=profile(user)
  await db.run('INSERT OR IGNORE INTO dang_books(id,version,data) VALUES(:id,0,:data)',{':id':id,':data':JSON.stringify(state)})
  row=await db.get('SELECT version,data FROM dang_books WHERE id=:id',{':id':id})
 }
 insist(row,'دفتر در دسترس نیست')
 return {id,v:row.version,s:init(JSON.parse(row.data))}
}
// One SQLite statement commits every participating book or none.
async function commit(db,records){
 const items=[...new Map(records.map(r=>[r.id,r])).values()]
 const patch=JSON.stringify(items.map(r=>({id:r.id,v:r.v,data:JSON.stringify(r.s)})))
 const result=await db.run(`UPDATE dang_books SET version=version+1,
 data=(SELECT json_extract(j.value,'$.data') FROM json_each(:patch) j WHERE json_extract(j.value,'$.id')=dang_books.id)
 WHERE id IN (SELECT json_extract(value,'$.id') FROM json_each(:patch))
 AND (SELECT count(*) FROM dang_books d JOIN json_each(:patch) p
 ON d.id=json_extract(p.value,'$.id') AND d.version=json_extract(p.value,'$.v'))=json_array_length(:patch)`,{':patch':patch})
 insist(result.rowsAffected===items.length,conflict)
 for(const r of items)r.v++
}
async function tokenBook(db,id,token){
 const m=/^([1-9]\d{0,15})_([0-9a-f]{32})$/.exec(token)
 insist(m,unavailable);insist(m[1]!==id,'این دعوت متعلق به خود شماست.')
 const owner=await load(db,m[1])
 const inv=owner.s.invites.find(i=>i.token===token)
 insist(inv&&open(inv),unavailable)
 insist(!linked(owner.s,id),'شما قبلاً به این شخص متصل شده‌اید.')
 return {owner,inv}
}
function connect(s,other,target){
 insist(!linked(s,other.id),'این شخص از قبل متصل است')
 const legacy=s.people.find(x=>x.tg===other.id)
 const p=target?find(s,target):legacy||{id:uuid(),active:true}
 insist(p&&p.id!=='me'&&p.active&&!p.peer&&!p.external&&(!p.tg||p.tg===other.id)&&(!legacy||legacy===p),'شخص انتخابی برای اتصال معتبر نیست')
 if(!find(s,p.id))s.people.push(p)
 p.alias=p.name||'';p.name=p.alias||publicName(other.s);p.peer=other.id
 // The new connection shares approved activity only, never grants a book login.
 if(!legacy)p.tg=''
}
function personAction(s,b){
 const p=find(s,b.id)
 if(b.op==='person'){
  const name=clean(b.name)
  if(p?.peer){
   insist(!b.tg,'اتصال از طریق دعوت مدیریت می‌شود')
   p.alias=name;p.name=name||p.name
   if(b.active===false)insist(!balances(s).debts.some(e=>e.slice(0,2).includes(p.id)),'اول حساب این شخص را تسویه کنید')
   p.active=b.active!==false;return
  }
  insist(!p?.external&&p?.id!=='me','این شخص قابل ویرایش نیست')
  insist(name,'نام را وارد کنید')
  insist(!s.people.some(x=>x.id!==b.id&&x.name===name),'این نام قبلاً ثبت شده است')
  insist(!b.tg||b.tg===p?.tg,'برای اتصال از دعوت دوست استفاده کنید')
  if(p&&b.active===false)insist(!balances(s).debts.some(e=>e.slice(0,2).includes(p.id)),'اول حساب این شخص را تسویه کنید')
  change(s,s.people[0].tg,{...b,tg:p?.tg||''});return
 }
 insist(p&&p.id!=='me'&&!p.peer&&!p.tg&&!p.external,'فقط شخص دستی قابل حذف یا ادغام است')
 insist(!pending(s).length&&!s.invites.some(i=>i.target===p.id&&(open(i)||i.state==='claimed')),'ابتدا درخواست‌های باز را تعیین تکلیف کنید')
 if(b.op==='remove'){
  insist(!s.events.some(e=>e.rows?.some(r=>r.id===p.id)||e.edges.some(([a,c])=>a===p.id||c===p.id)),'این شخص سابقه دارد. پس از تسویه او را غیرفعال کنید.')
 }else{
  const to=find(s,b.to)
  insist(to&&to!==p&&to.id!=='me'&&to.active&&!to.external&&!p.peer,'مقصد ادغام معتبر نیست')
  const rename=x=>x===p.id?to.id:x
  for(const e of s.events){
   const touched=e.rows?.some(r=>r.id===p.id)||e.edges.some(([a,c])=>a===p.id||c===p.id)
   if(!touched)continue
   insist(!e.shared&&!(to.peer||to.tg),'برای سوابق مشترک از اتصال دعوت استفاده کنید')
   insist(!e.rows?.some(r=>r.id===to.id)&&!e.edges.some(([a,c])=>a===to.id||c===to.id),'این دو شخص سند مشترک دارند. ادغام خودکار ممکن نیست.')
   e.edges=e.edges.map(([a,c,v])=>[rename(a),rename(c),v])
   for(const r of e.rows||[])r.id=rename(r.id)
  }
  notice(s,p.name+' با '+to.name+' ادغام شد.')
 }
 s.people=s.people.filter(x=>x!==p)
}
function preview(s,e,peer){
 const pid=contact(s,peer).id
 const row=e.rows?.find(x=>x.id===pid)
 const label=k=>k==='me'?publicName(s):find(s,k).peer?'عضو مشترک':'طرف دیگر'
 return {title:e.title,kind:e.kind,date:e.date,share:row?.share,paid:row?.paid,
   lines:e.edges.filter(([a,b])=>a===pid||b===pid).map(([a,b,v])=>[a===pid?'شما':label(a),b===pid?'شما':label(b),v])}
}
function echo(source,other,e){
 const who=linked(source.s,other.id),owner=linked(other.s,source.id)
 insist(who?.active&&owner?.active,'اتصال شخص غیرفعال است')
 const map=k=>{
  if(k===who.id)return 'me'
  if(k==='me')return owner.id
  const p=find(source.s,k)
  let contact=p.peer&&linked(other.s,p.peer)
  if(!contact){
   const ext=source.id+'/'+k
   contact=other.s.people.find(x=>x.external===ext)
   if(!contact){contact={id:uuid(),name:'طرف مشترک '+publicName(source.s)+' · '+k.slice(0,4),external:ext,active:false};other.s.people.push(contact)}
  }
  return contact.id
 }
 const edges=e.edges.filter(([a,b])=>a===who.id||b===who.id).map(([a,b,n])=>[map(a),map(b),n])
 const rows=e.rows?.filter(r=>r.id===who.id).map(r=>({...r,id:'me'}))
 const copy={id:uuid(),shared:e.id,source:source.id,kind:e.kind,title:e.title,date:e.date,amount:e.amount,at:e.at,edges,rows,group:''}
 other.s.events.push(copy);balances(other.s)
}
async function propose(db,r,b,records,alerts){
 const s=r.s
 if(b.op==='undo')insist(!s.events.find(e=>e.id===b.id)?.shared,'سند مشترک را نمی‌توان یک‌طرفه لغو کرد')
 if(b.op==='pay')insist(!find(s,b.from)?.external&&!find(s,b.to)?.external,'وصول این بدهی در دفتر ثبت‌کننده انجام می‌شود')
 change(s,r.id,b)
 if(b.op==='undo')return
 const e=s.events.at(-1),ids=new Set([...e.edges.flatMap(([a,c])=>[a,c]),...(e.rows||[]).map(x=>x.id)])
 const peers=s.people.filter(p=>p.id!=='me'&&ids.has(p.id)&&(p.peer||p.tg))
 if(!peers.length)return
 // A payment against a historical local debt must not create inverse debt in a peer's new book.
 if(b.op==='pay'){
  const history=balances({...s,events:s.events.filter(x=>x.shared)}).debts
  const outstanding=history.find(([a,c])=>a===b.from&&c===b.to)?.[2]||0
  if(!outstanding)return
  insist(e.amount<=outstanding,'ابتدا بخش مشترک را جداگانه تسویه کنید: '+outstanding+' تومان')
 }
 if(b.op==='offset'){
  const old=balances({...s,events:s.events.slice(0,-1).filter(x=>!x.shared)}).debts
  insist(!old.some(([a,c])=>peers.some(p=>p.id===a||p.id===c)),'قبل از تهاتر، مانده‌های قدیمی مشترک را تسویه کنید.')
 }
 insist(![...ids].some(k=>find(s,k)?.external),'تهاتر مربوط به شخص مشترک باید در دفتر اصلی انجام شود.')
 insist(peers.length<=20,'حداکثر ۲۰ عضو متصل در هر درخواست')
 s.events.pop()
 const key=uuid(),parties=peers.map(p=>p.peer||p.tg)
 s.requests.push({id:key,type:'money',state:'waiting',out:true,parties,yes:[],event:e,base:s.events.length,op:b.op})
 for(const peer of parties){
  const other=await load(db,peer,true)
  insist(contact(other.s,r.id)?.active!==false,'اتصال یکی از اعضا غیرفعال است')
  other.s.requests.push({id:key,type:'money',state:'waiting',from:r.id,name:publicName(s),info:preview(s,e,peer)})
  records.push(other);alerts.push(peer)
 }
}
async function decision(db,r,b,records,alerts){
 const q=pending(r.s).find(x=>x.id===b.id)
 insist(q,'درخواست قبلاً تعیین تکلیف شده است')
 const own=q.out?r:await load(db,q.from)
 const req=pending(own.s).find(x=>x.out&&x.id===q.id)
 insist(req,conflict)
 const yes=b.op==='approve'
 insist(!yes||!q.out&&!req.yes.includes(r.id),'تأیید تکراری یا غیرمجاز است')
 if(yes)req.yes.push(r.id)
 const complete=req.yes.length===req.parties.length
 records.push(own)
 if(yes&&!complete){q.accepted=true;alerts.push(own.id);return}
 const status=yes?'approved':q.out?'cancelled':'rejected'
 const others=[]
 for(const key of req.parties){
  const other=key===r.id?r:await load(db,key)
  const copy=pending(other.s).find(x=>x.id===req.id)
  insist(copy,conflict)
  copy.state=status;others.push(other);records.push(other)
 }
 req.state=status
 if(req.type==='friend'){
  const invite=others[0].s.invites.find(i=>i.token===req.token)
  insist(invite&&invite.state==='claimed',conflict)
  invite.state=status
  if(yes){
   insist(invite.expires>Date.now(),unavailable)
   connect(own.s,others[0],req.target);connect(others[0].s,own,invite.target||clean(b.target))
  }
 }else if(yes){
  const e=req.event
  if(req.op!=='expense')insist(req.base===own.s.events.length&&!own.s.events.some(x=>x.void&&x.void.at>=e.at),'مانده تغییر کرده؛ درخواست را رد و دوباره ایجاد کنید.')
  e.shared=e.id
  own.s.events.push(e);balances(own.s)
  for(const other of others){
   if(!linked(own.s,other.id))connect(own.s,other,contact(own.s,other.id)?.id)
   if(!linked(other.s,own.id))connect(other.s,own,contact(other.s,own.id)?.id)
   echo(own,other,e)
  }
 }
 for(const rec of [own,...others]){
  notice(rec.s,(req.type==='friend'?'اتصال دوست':req.event.title)+(yes?' تأیید شد':q.out?' لغو شد':' رد شد'))
  if(rec!==r)alerts.push(rec.id)
 }
 delete req.event
}


export async function sharedWithMe(db,id){
 const rows=await db.all(`SELECT d.id,d.data,a.name FROM dang_books d LEFT JOIN dang_access a ON d.id=a.id
 WHERE d.id<>:id AND (a.enabled=1 OR EXISTS(SELECT 1 FROM ledger l, json_each(l.data,'$.users') u WHERE l.id=1 AND json_extract(u.value,'$.id')=d.id AND json_extract(u.value,'$.role')='admin' AND json_extract(u.value,'$.active')=1))
 AND EXISTS (SELECT 1 FROM json_each(d.data,'$.people') p WHERE json_extract(p.value,'$.tg')=:id AND json_extract(p.value,'$.active')=1)`,{':id':id})
 return rows.flatMap(x=>{
  const book=JSON.parse(x.data),member=view(book,id)
  const events=member.events.filter(e=>!e.void&&!e.shared&&e.kind==='expense')
  if(!events.length)return []
  const last=events.at(-1)
  return [{id:x.id,name:book.profile?publicName(book):x.name||'دفتر مشترک',count:events.length,title:last.title,share:last.rows?.[0]?.share,date:last.date}]
 })
}
async function display(db,r){
 const s=r.s,result=view(s,r.id)
 const shared=await sharedWithMe(db,r.id)
 const keys=[...new Set([...s.people.map(p=>p.peer),...pending(s).map(q=>q.from)].filter(Boolean))]
 const profiles=new Map()
 if(keys.length){
  const found=await db.all("SELECT id,json_extract(data,'$.profile') AS profile FROM dang_books WHERE id IN (SELECT value FROM json_each(:keys))",{':keys':JSON.stringify(keys)})
  for(const x of found)if(x.profile)profiles.set(x.id,JSON.parse(x.profile))
 }
 result.people=s.people.map(p=>{
  const card=profiles.get(p.peer)
  const name=p.peer?p.alias||card?.display||card?.full||p.name:p.name
  return {...p,name,card,invited:s.invites.some(i=>i.target===p.id&&(open(i)||i.state==='claimed'))}
 })
 const requests=pending(s).map(q=>({id:q.id,type:q.type,out:q.out,accepted:q.accepted,name:q.name,info:q.info,card:profiles.get(q.from),count:q.yes?.length,total:q.parties?.length,title:q.event?.title}))
 return {...result,shared,version:r.v,book:r.id,profile:s.profile||{},notices:s.notices,requests,
 invites:s.invites.filter(i=>i.state==='open').map(i=>({...i,expired:!open(i),url:urlFor(i.token)})),joinLink}
}
export async function social(db,id,b,auth,env){
 const {user,notify,prepare,allowed}=env
 const token=String(b.token||'')
 if(['preview','register'].includes(b.op)){
  const item=token==='join'?null:await tokenBook(db,id,token)
  if(item)insist(await allowed(item.owner.id),unavailable)
  if(b.op==='preview')return {member:auth.dang,card:item?.owner.s.profile||null,personal:!!item}
  insist(!auth.dang&&user,'عضویت شما فعال است')
  const r=await load(db,id,true,user)
  r.s.profile=profile(user,r.s.profile)
  if(item)r.s.resume=token
  await commit(db,[r])
  const a=await db.run('INSERT OR IGNORE INTO dang_access(id,name,enabled) VALUES(:id,:name,2)',{':id':id,':name':r.s.profile.full})
  if(a.rowsAffected===1)await notify?.('admin','درخواست عضویت دنگ‌یار از '+r.s.profile.full)
  else{
   const status=await db.get('SELECT enabled FROM dang_access WHERE id=:id',{':id':id})
   insist(status?.enabled===2,'دسترسی غیرفعال است. با مدیر تماس بگیرید.')
  }
  return {pending:true}
 }
 insist(auth.dang,'دسترسی دنگ‌یار فعال نیست')
 const book=b.book?telegram(b.book):id
 const r=await load(db,book,book===id,user),s=r.s
 if(book!==id){
  insist(await allowed(book),'این دفتر در دسترس نیست')
  const scoped=view(s,id)
  if(b.op==='pay'){
   insist(b.version===r.v,conflict)
   insist(!find(s,b.from)?.peer&&!find(s,b.to)?.peer,'تسویه مشترک را از صاحب دفتر بخواهید')
   change(s,id,b);await commit(db,[r])
  }else insist(b.op==='read','فقط صاحب دفتر مجاز است')
  return {...(b.op==='read'?scoped:view(s,id)),book,version:r.v,ownerName:publicName(s)}
 }
 const records=[r],alerts=[]
 let dirty=false,created
 if(user){
  const card=profile(user,s.profile)
  if(JSON.stringify(card)!==JSON.stringify(s.profile)){s.profile=card;dirty=true}
 }
 if(b.op!=='read'){
  insist(b.version===r.v,conflict);dirty=true
  if(b.op==='profile'){
   s.profile.display=clean(b.display)
  }else if(b.op==='invite'){
   const target=clean(b.target)
   if(target){
    const p=find(s,target)
    insist(p&&p.active&&p.id!=='me'&&!p.peer&&!p.external,'این شخص قابل دعوت نیست')
    insist(!s.invites.some(i=>i.target===target&&i.state==='claimed'),'دعوت در انتظار تأیید است')
   }
   s.invites=s.invites.filter(i=>i.state==='claimed'||open(i))
   created=s.invites.find(i=>i.target===target&&open(i)&&(target||!b.another))
   if(!created){
    insist(s.invites.length<40,'دعوت‌های قبلی را لغو کنید')
    created={token:id+'_'+uuid(),expires:Date.now()+72*3600000,state:'open',target}
    s.invites.push(created)
   }
  }else if(b.op==='cancelInvite'){
   const i=s.invites.find(i=>i.token===token&&i.state==='open')
   insist(i,unavailable);i.state='cancelled'
  }else if(b.op==='acceptInvite'||b.op==='declineInvite'){
   const {owner,inv}=await tokenBook(db,id,token)
   insist(await allowed(owner.id),unavailable)
   records.push(owner)
   if(b.op==='declineInvite'){inv.state='declined';notice(owner.s,'دعوت رد شد.')}
   else{
    insist(!linked(s,owner.id),'این عضو قبلاً متصل شده است')
    const key=uuid()
    const target=clean(b.target)
    if(target){const p=find(s,target);insist(p&&p.id!=='me'&&!p.external&&!p.peer&&p.active)}
    inv.state='claimed'
    s.requests.push({type:'friend',out:true,id:key,parties:[owner.id],yes:[],token,target,state:'waiting',name:publicName(owner.s)})
    owner.s.requests.push({type:'friend',id:key,from:id,state:'waiting',name:publicName(s),info:{target:find(owner.s,inv.target)?.name}})
    alerts.push(owner.id)
   }
   delete s.resume
  }else if(['approve','reject'].includes(b.op)){
   await decision(db,r,b,records,alerts)
   if(b.op==='approve')for(const x of records)insist(await allowed(x.id),'دسترسی یکی از اعضا غیرفعال است')
  }else if(['person','remove','merge'].includes(b.op)){
   if(b.op==='person'&&b.id&&b.active===false)insist(!pending(s).length,'ابتدا درخواست‌های باز را تعیین تکلیف کنید')
   personAction(s,b)
  }else{
   await propose(db,r,b,records,alerts)
   for(const x of alerts)insist(await allowed(x),'دسترسی یکی از اعضا غیرفعال است')
  }
 }
 if(dirty){
  for(const rec of records)rec.s.requests=rec.s.requests.filter(x=>x.state==='waiting')
  await commit(db,records)
 }
 if(notify)for(const peer of new Set(alerts))await notify(peer,'درخواست‌ها و فعالیت‌های مشترک دنگ‌یار را بررسی کنید.')
 const result=await display(db,r)
 if(created){
  result.created=created.token
  if(prepare)result.prepared=await prepare(urlFor(created.token))
 }
 if(s.resume&&b.op==='read'){try{await tokenBook(db,id,s.resume);result.resume=s.resume}catch{}}
 return result
}
