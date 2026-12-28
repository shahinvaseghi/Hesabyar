import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {fresh,view,change,split,balances} from '../tgcloud/lib/dang.js'
import {handleDang} from '../tgcloud/lib/dang-store.js'
const date='2026-12-26'
test('rounding, payer outside participants, partial collection, isolated member and reversal',()=>{
 assert.deepEqual(split(100,[1,1,1]),[34,33,33])
 const s=fresh('11','A')
 for(const tg of ['22','33'])change(s,'11',{op:'person',tg,name:tg})
 const [,b,c]=s.people.map(p=>p.id)
 const rows=[{id:'me',paid:60,weight:0},{id:b,paid:40,weight:3000},{id:c,paid:0,weight:7000}]
 change(s,'11',{op:'expense',date,title:'a',amount:100,rows})
 assert.equal(view(s,'22').debts.length,1)
 assert.equal(view(s,'22').events[0].rows.length,1)
 assert.throws(()=>change(s,'33',{op:'pay',from:c,to:b,amount:2,date}))
 change(s,'22',{op:'pay',from:c,to:b,amount:2,date})
 assert.equal(view(s,'22').debts[0][2],8)
 assert.throws(()=>change(s,'22',{op:'undo',id:s.events.at(-1).id}))
 change(s,'11',{op:'undo',id:s.events.at(-1).id})
 assert.equal(view(s,'22').debts[0][2],10)
 assert.throws(()=>change(s,'11',{op:'expense',date,title:'a',amount:101,rows}))
})
test('cycle requires explicit approval',()=>{
 const s=fresh('11','A')
 s.events=[{edges:[['a','b',3],['b','c',3],['c','a',3]]}]
 assert.deepEqual(balances(s).proposal,[])
 assert.equal(balances(s).debts.length,3)
 change(s,'11',{op:'offset',date,proposal:[]})
 assert.deepEqual(balances(s).debts,[])
})
test('SQL separation, access control, revocation, CAS',async()=>{
 const sql=new DatabaseSync(':memory:')
 sql.exec('CREATE TABLE ledger(id INTEGER PRIMARY KEY,data TEXT);CREATE TABLE dang_access(id TEXT PRIMARY KEY,name TEXT,enabled INTEGER);CREATE TABLE dang_books(id TEXT PRIMARY KEY,version INTEGER,data TEXT)')
 const original=JSON.stringify({users:[{id:'11',active:true,role:'admin'},{id:'44',active:true,role:'employee'}]})
 sql.prepare('INSERT INTO ledger VALUES(1,?)').run(original)
 const db={get:(q,p={})=>sql.prepare(q).get(p),all:q=>sql.prepare(q).all(),run:(q,p)=>({rowsAffected:sql.prepare(q).run(p).changes})}
 const go=(id,op,b={})=>handleDang(db,id,{op,...b})
 await assert.rejects(go('44','read'))
 await assert.rejects(go('44','grant',{id:'22',enabled:true,name:'X'}))
 const grant={id:'22',name:'X',enabled:true}
 await go('11','grant',grant)
 assert.equal((await go('22','access')).finance,false)
 const boot=await go('22','boot');assert.equal(boot.initial.book,'22');assert.equal(boot.finance,false);assert.equal(boot.ledger,undefined);assert.equal((await go('11','boot',{menu:true})).initial,undefined);assert.equal((await go('11','boot',{dang:true})).initial.book,'11')
 await assert.rejects(go('11','read',{book:'22'}))
 await go('22','person',{version:0,name:'a'})
 await assert.rejects(go('22','person',{version:0,name:'b'}))
 await go('11','grant',{...grant,enabled:false})
 await assert.rejects(go('22','read'))
 assert.equal(db.get('select data from ledger').data,original)
})
