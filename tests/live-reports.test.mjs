import test from 'node:test';
import assert from 'node:assert/strict';
import {createLiveSync} from '../public/live.js';
import {reportTotals} from '../public/reports.js';
const bank=(id,debit=0,credit=0)=>({key:'bank:'+id,debit,credit});
const tx=(kind,amount,entries,extra={})=>({id:kind,kind,amount,entries,fee:0,status:'approved',date:'2026-11-18',...extra});
test('reports distinguish cash movement, costs, transfers and obligations',()=>{
 const rows=[tx('receipt',1000,[bank('a',1000)]),tx('advance_fund',300,[bank('a',0,300)]),tx('advance_expense',200,[],{category:'دفتر'}),tx('loan_payment',100,[bank('a',0,100)]),tx('transfer',400,[bank('a',0,400),bank('b',400),bank('a',0,10)],{fee:10,accountId:'a',toAccountId:'b'}),tx('payable',600,[]),tx('payment',50,[bank('a',0,50)],{status:'pending'})];
 const all=reportTotals(rows);assert.equal(all.incoming,1000);assert.equal(all.outgoing,410);assert.equal(all.net,590);assert.equal(all.expenses,210);assert.equal(all.transfers,400);assert.equal(all.rows.length,6);assert.equal(all.months[0].key,'1405/08');
 const a=reportTotals(rows,rows,'a');assert.equal(a.outgoing,810);assert.equal(a.net,190);
 const b=reportTotals(rows,rows,'b');assert.equal(b.incoming,400);assert.equal(b.outgoing,0);assert.equal(b.fees,0);
});
test('settlements count as paid costs once and inherit the parent category',()=>{
 const parent=tx('payable',500,[],{id:'p',category:'حقوق'}),payment=tx('payment',200,[bank('a',0,203)],{settlementId:'p',fee:3});
 const r=reportTotals([parent,payment],[parent,payment]);assert.equal(r.expenses,203);assert.deepEqual(r.categories,{'حقوق':200});
});
test('manual post-mutation read waits for old read then fetches fresh data',async()=>{
 let release,calls=0;const seen=[];
 const live=createLiveSync({read:()=>++calls===1?new Promise(r=>release=r):Promise.resolve('new'),apply:v=>seen.push(v)});
 const first=live.refresh(true);await Promise.resolve();const second=live.refresh();await Promise.resolve();release('old');await Promise.all([first,second]);assert.deepEqual(seen,['old','new']);assert.equal(calls,2);
});
test('polls pause when hidden, retry after errors and avoid duplicate wake timers',async()=>{
 let visible=false,calls=0,id=0;const timers=new Map(),status=[];
 const live=createLiveSync({read:async()=>{calls++;if(calls===1)throw Error('offline');return {};},apply:()=>{},active:()=>visible,status:s=>status.push(s),schedule:(fn,delay)=>{timers.set(++id,{fn,delay});return id;},cancel:i=>timers.delete(i)});
 const tick=async()=>{const [id,t]=timers.entries().next().value;timers.delete(id);await t.fn();};
 live.start();await tick();assert.equal(calls,0);visible=true;await tick();assert.equal(calls,1);assert.equal([...timers.values()][0].delay,10000);await tick();assert.equal(calls,2);assert.equal(status.at(-1),'connected');
 live.wake();live.wake();await new Promise(r=>setImmediate(r));assert.equal(timers.size,1);live.stop();assert.equal(timers.size,0);
});
