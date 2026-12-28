import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {handleDang} from '../tgcloud/lib/dang-store.js'
import {change,fresh} from '../tgcloud/lib/dang.js'
function setup(){
 const sql=new DatabaseSync(':memory:')
 sql.exec('CREATE TABLE ledger(id INTEGER PRIMARY KEY,data TEXT);CREATE TABLE dang_access(id TEXT PRIMARY KEY,name TEXT,enabled INTEGER);CREATE TABLE dang_books(id TEXT PRIMARY KEY,version INTEGER,data TEXT)')
 sql.prepare('INSERT INTO ledger VALUES(1,?)').run(JSON.stringify({users:[{id:'11',active:true,role:'admin'}]}))
 for(const id of ['22','33','44','55'])sql.prepare('INSERT INTO dang_access VALUES(?,?,1)').run(id,'person'+id)
 const db={get:(q,p={})=>sql.prepare(q).get(p),all:(q,p={})=>sql.prepare(q).all(p),run:(q,p)=>({rowsAffected:sql.prepare(q).run(p).changes})}
 const go=(id,op='read',b={})=>handleDang(db,id,{op,...b},{user:{id:+id,first_name:'User'+id,username:'account'+id},prepare:async()=> 'share-id'})
 const act=async(id,op,b={})=>go(id,op,{version:(await go(id)).version,...b})
 async function link(a,b,target=''){
  const {created:token}=await act(a,'invite',{target})
  const waiting=await act(b,'acceptInvite',{token})
  await act(a,'approve',{id:waiting.requests.find(x=>x.type==='friend').id})
 }
 return {go,act,link,db,sql}
}
const expense=(id,amount=100)=>({date:'2026-12-28',title:'food',amount,equal:true,rows:[{id:'me',weight:1,paid:amount},{id,weight:1,paid:0}]})
test('registration cannot grant finance, create duplicate contact or bypass owner consent',async()=>{
 const {go,act}=setup()
 const {created:token,prepared}=await act('22','invite')
 assert.equal(prepared,'share-id')
 await assert.rejects(go('66'))
 await go('66','register',{token})
 assert.equal((await go('66','access')).dang,false)
 await assert.rejects(go('66','grant',{id:'66',enabled:true,name:'fake'}))
 await go('11','grant',{review:true,id:'66',enabled:true,name:'test'})
 assert.equal((await go('66','access')).finance,false)
 assert.equal((await go('66')).resume,token)
 const x=await act('66','acceptInvite',{token})
 await assert.rejects(act('33','acceptInvite',{token}))
 assert.equal((await go('22')).people.length,1)
 await act('22','approve',{id:x.requests[0].id})
 assert.equal((await go('66')).people.length,2)
 await assert.rejects(go('66','read',{book:'22'}))
 await assert.rejects(act('66','acceptInvite',{token}))
})
test('manual link preserves history, private alias, live profile and cancellation',async()=>{
 const {go,act,link}=setup()
 const p=(await act('22','person',{name:'secret alias'})).people[1]
 await act('22','expense',expense(p.id))
 await link('22','33',p.id)
 await act('33','profile',{display:'new display'})
 const a=await go('22'),b=await go('33')
 assert.equal(a.people[1].card.display,'new display')
 assert.equal(a.people[1].name,'secret alias')
 assert.equal(a.events.length,1)
 assert.equal(b.events.length,0)
 assert.ok(!JSON.stringify(b).includes('secret alias'))
 const {created:token}=await act('22','invite')
 await act('22','cancelInvite',{token})
 await assert.rejects(go('44','preview',{token}))
})
test('shared debt is atomic, scoped and settled after consent',async()=>{
 const {go,act,link}=setup()
 await link('22','33')
 const person=(await go('22')).people[1]
 const x=await act('22','expense',expense(person.id))
 assert.deepEqual(x.debts,[])
 const id=x.requests[0].id
 await assert.rejects(act('44','approve',{id}))
 await assert.rejects(act('22','approve',{id}))
 await act('33','approve',{id})
 await assert.rejects(act('33','approve',{id}))
 const a=await go('22'),b=await go('33')
 assert.deepEqual(a.debts,[[person.id,'me',50]])
 assert.deepEqual(b.debts,[['me',b.people[1].id,50]])
 await assert.rejects(act('33','undo',{id:b.events[0].id}))
 const pay=await act('22','pay',{date:'2026-12-28',amount:50,from:person.id,to:'me'})
 await act('33','approve',{id:pay.requests[0].id})
 assert.deepEqual((await go('22')).debts,[])
 assert.deepEqual((await go('33')).debts,[])
})
test('old linked expenses appear automatically for every eligible user, including before reciprocal registration',async()=>{
 const {go,act,db}=setup()
 for(const [a,b] of [['22','33'],['44','55']]){
  const old=fresh(a,'me')
  change(old,a,{op:'person',tg:b,name:'other'})
  change(old,a,{op:'expense',...expense(old.people[1].id)})
  change(old,a,{op:'expense',...expense('me'),rows:[{id:'me',weight:1,paid:100}],title:'private'})
  db.run('INSERT INTO dang_books VALUES(:id,0,:data)',{':id':a,':data':JSON.stringify(old)})
  const other=await go(b)
  assert.equal(other.shared.length,1)
  assert.equal(other.shared[0].share,50)
  assert.equal(other.shared[0].id,a)
  assert.ok(!JSON.stringify(await go(b,'read',{book:a})).includes('private'))
  const x=await act(a,'expense',expense(old.people[1].id))
  await act(b,'approve',{id:x.requests[0].id})
  assert.equal((await go(b)).events.length,1)
  assert.equal((await go(b)).shared[0].count,1)
 }
})
test('all members must agree, no partial write on a stale book',async()=>{
 const {go,act,link,db,sql}=setup()
 await link('22','33');await link('22','44')
 const a=await go('22')
 const x=await act('22','expense',{...expense('a',120),rows:a.people.map(p=>({id:p.id,weight:1,paid:p.id==='me'?120:0}))})
 const id=x.requests[0].id
 await act('33','approve',{id})
 assert.equal((await go('33')).events.length,0)
 const run=db.run
 db.run=(q,p)=>{if(q.includes('UPDATE dang_books'))sql.exec("UPDATE dang_books SET version=version+1 WHERE id='33'");return run(q,p)}
 await assert.rejects(act('44','approve',{id}))
 db.run=run
 for(const u of ['22','33','44'])assert.equal((await go(u)).events.length,0)
 await act('44','reject',{id})
 for(const u of ['22','33','44'])assert.equal((await go(u)).requests.length,0)
})

test('expired invites cannot be used and self invitations fail',async()=>{
 const {go,act,db}=setup()
 const {created:token}=await act('22','invite')
 await assert.rejects(go('22','preview',{token}))
 db.run("UPDATE dang_books SET data=json_set(data,'$.invites[0].expires',0) WHERE id='22'",{})
 await assert.rejects(go('33','preview',{token}))
 await assert.rejects(act('33','acceptInvite',{token}))
})
test('manual-only contact deletion and merging preserve financial history',async()=>{
 const {go,act}=setup()
 const p=(await act('22','person',{name:'old'})).people[1]
 const q=(await act('22','person',{name:'new'})).people[2]
 const t=(await act('22','person',{name:'unused'})).people[3]
 await act('22','remove',{id:t.id})
 await act('22','expense',expense(p.id))
 await assert.rejects(act('22','remove',{id:p.id}))
 await assert.rejects(act('22','person',{id:p.id,name:'old',active:false}))
 await act('22','merge',{id:p.id,to:q.id})
 const s=await go('22')
 assert.equal(s.people.length,2)
 assert.deepEqual(s.debts,[[q.id,'me',50]])
})
test('denied applicant cannot access either product',async()=>{
 const {go}=setup()
 await go('77','register',{token:'join'})
 await go('11','grant',{id:'77',name:'applicant',review:true,enabled:false})
 await assert.rejects(go('77'))
 assert.deepEqual(await go('77','access'),{admin:false,finance:false,dang:false})
})
