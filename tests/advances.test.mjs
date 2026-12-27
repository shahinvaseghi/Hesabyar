import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,mutate,visible,balance} from '../tgcloud/lib/domain.js';
import {advanceTotals} from '../tgcloud/lib/advances.js';
test('advance expenses select permitted counterparties independently of notes without rewriting old transactions',()=>{
 const {s,admin,staff,exec,expense}=setup();const old=expense(10),before=JSON.stringify(s.transactions.find(t=>t.id===old.id));const shared=exec(admin,'party.save',{name:'پرداخت بین‌الملل',shared:true,bankDetails:'bank info'});const privateParty=exec(admin,'party.save',{name:'خصوصی',shared:false});
 const created=expense(30,{partyId:shared.id,note:'بابت خرید اشتراک'});const t=s.transactions.find(t=>t.id===created.id);assert.equal(t.partyId,shared.id);assert.equal(t.note,'بابت خرید اشتراک');assert.equal(visible(s,staff).advances[0].records.find(r=>r.id===created.id).partyName,'پرداخت بین‌الملل');
 assert.equal(JSON.stringify(s.transactions.find(t=>t.id===old.id)),before);assert.throws(()=>expense(20,{partyId:privateParty.id}));assert.throws(()=>expense(20,{partyId:'missing'}));
 const onBehalf=exec(admin,'transaction.save',{kind:'advance_expense',advanceUserId:staff.id,partyId:privateParty.id,amount:5,note:'ثبت مدیر'});const summary=visible(s,staff).advances[0].records.find(r=>r.id===onBehalf.id);assert.equal(summary.partyName,'خصوصی');assert.equal(summary.canOpen,false);assert.equal(summary.bankDetails,undefined);
});
test('overspending creates employee receivable only after approval; later payments settle it first',()=>{
 const {s,admin,staff,exec,accountId,fund,expense}=setup();fund(100);const exp=expense(120);
 assert.equal(advanceTotals(s,staff.id).balance,100);assert.equal(advanceTotals(s,staff.id).available,-20);
 exec(admin,'transaction.approve',{id:exp.id});assert.equal(advanceTotals(s,staff.id).balance,-20);assert.equal(balance(s,accountId),900);
 assert.throws(()=>exec(admin,'transaction.save',{kind:'advance_return',amount:1,accountId,advanceUserId:staff.id}));
 fund(10);assert.equal(advanceTotals(s,staff.id).balance,-10);fund(30);assert.equal(advanceTotals(s,staff.id).balance,20);assert.equal(balance(s,accountId),860);
 exec(admin,'transaction.reverse',{id:exp.id,reason:'اصلاح هزینه'});assert.equal(advanceTotals(s,staff.id).balance,140);
});
function setup(){const s=initial(['1']),admin=s.users[0];s.users.push({id:'2',name:'کارمند',role:'employee',active:true,accountIds:[]},{id:'3',name:'دیگری',role:'employee',active:true,accountIds:[]},{id:'4',name:'مسئول مالی',role:'finance',active:true,accountIds:[]});const [_,staff,other,finance]=s.users;const exec=(u,a,b={},key=crypto.randomUUID())=>mutate(s,u,a,b,key);exec(admin,'account.save',{name:'بانک خصوصی',opening:1000});const accountId=s.accounts[0].id;const fund=(amount=500)=>exec(admin,'transaction.save',{kind:'advance_fund',amount,accountId,advanceUserId:staff.id,note:'private bank note',instrument:'private card'});const expense=(amount=100,extra={})=>exec(staff,'transaction.save',{kind:'advance_expense',amount,note:'خرید لوازم',category:'خرید',...extra});return {s,admin,staff,other,finance,exec,accountId,fund,expense};}
test('cash custody lifecycle: repeated funding, reserved pending costs, approval, return and reversal',()=>{
 const {s,admin,staff,exec,accountId,fund,expense}=setup();fund(500);fund(100);const exp=expense(120);
 assert.equal(balance(s,accountId),400);assert.deepEqual(advanceTotals(s,staff.id),{funded:600,spent:0,returned:0,pending:120,balance:600,available:480});
 exec(admin,'transaction.approve',{id:exp.id});assert.equal(balance(s,accountId),400);assert.equal(advanceTotals(s,staff.id).spent,120);
 const back=exec(admin,'transaction.save',{kind:'advance_return',advanceUserId:staff.id,amount:80,accountId});assert.equal(balance(s,accountId),480);assert.equal(advanceTotals(s,staff.id).available,400);
 exec(admin,'transaction.reverse',{id:back.id,reason:'اصلاح'});assert.equal(balance(s,accountId),400);assert.equal(advanceTotals(s,staff.id).available,480);
 exec(admin,'transaction.reverse',{id:exp.id,reason:'اصلاح'});assert.equal(advanceTotals(s,staff.id).available,600);
});
test('employee sees only own redacted funding summary and cannot expose admin details',()=>{
 const {s,staff,other,finance,fund,expense}=setup();fund();expense();const v=visible(s,staff),a=v.advances[0];assert.equal(v.accounts.length,0);assert.equal(v.transactions.length,1);assert.equal(v.advances.length,1);assert.equal(a.userId,staff.id);assert.equal(a.funded,500);assert.equal(a.records[0].canOpen,false);
 const serialized=JSON.stringify(v);for(const secret of ['private bank note','private card','بانک خصوصی','accountId":"'+s.accounts[0].id])assert.ok(!serialized.includes(secret));
 assert.equal(visible(s,other).advances[0].funded,0);assert.equal(visible(s,other).advances.length,1);assert.ok(visible(s,finance).advances.some(x=>x.userId===staff.id));assert.equal(visible(s,finance).transactions.length,1);
});
test('server rejects spoofed employee, funding by staff, manager self-approval and excessive cash returns',()=>{
 const {s,admin,staff,other,finance,exec,accountId,fund,expense}=setup();const f=fund(200);const e=expense(150);
 assert.throws(()=>expense(1,{advanceUserId:other.id}));assert.throws(()=>exec(staff,'transaction.save',{kind:'advance_fund',amount:10,advanceUserId:staff.id,accountId}));
 assert.throws(()=>exec(finance,'transaction.approve',{id:e.id}));assert.throws(()=>exec(admin,'transaction.save',{kind:'advance_return',amount:51,advanceUserId:staff.id,accountId}));
 exec(admin,'transaction.reject',{id:e.id,reason:'رسید نامعتبر'});assert.equal(advanceTotals(s,staff.id).available,200);
 assert.throws(()=>expense(1,{note:''}));assert.throws(()=>expense(1,{settlementId:'fake'}));assert.throws(()=>exec(admin,'transaction.save',{kind:'receipt',amount:10,accountId,advanceUserId:staff.id}));
});
test('draft reserves nothing, submission records costs, idempotent retries do not duplicate',()=>{
 const {s,staff,admin,exec,fund,expense}=setup();fund(200);const d=expense(180,{draft:true});assert.equal(advanceTotals(s,staff.id).available,200);expense(100);
 expense(50,{id:d.id,draft:false});assert.equal(advanceTotals(s,staff.id).available,50);
 const body={kind:'advance_expense',amount:20,note:'کرایه'};const a=exec(staff,'transaction.save',body,'retry'),b=exec(staff,'transaction.save',body,'retry');assert.equal(a.id,b.id);assert.equal(advanceTotals(s,staff.id).pending,170);
 exec(admin,'transaction.approve',{id:a.id});assert.equal(advanceTotals(s,staff.id).available,30);
});
test('finance own expenses require admin approval and work without bank or counterparty access',()=>{
 const {s,admin,finance,exec,accountId}=setup();exec(admin,'transaction.save',{kind:'advance_fund',amount:100,accountId,advanceUserId:finance.id});const r=exec(finance,'transaction.save',{kind:'advance_expense',amount:10,note:'کرایه'});assert.equal(s.transactions.at(-1).status,'pending');assert.throws(()=>exec(finance,'transaction.approve',{id:r.id}));exec(admin,'transaction.approve',{id:r.id});assert.equal(advanceTotals(s,finance.id).spent,10);
});
test('legacy import preserves cash and accounting balance; no automatic disclosure or duplicate import',()=>{
 const {s,admin,staff,exec,accountId}=setup();exec(admin,'party.save',{name:'قدیمی'});const partyId=s.parties[0].id;const f=exec(admin,'transaction.save',{kind:'payment',category:'تنخواه',amount:300,accountId,partyId,note:'private'});const e=exec(admin,'transaction.save',{kind:'advance_expense',amount:50,partyId,category:'خرید',note:'هزینه قبلی'});
 assert.equal(advanceTotals(s,staff.id).funded,0);const before=balance(s,accountId);exec(admin,'advance.import',{userId:staff.id,ids:[f.id,e.id]});assert.equal(balance(s,accountId),before);assert.equal(advanceTotals(s,staff.id).available,250);assert.ok(s.transactions.every(t=>t.entries.reduce((n,e)=>n+e.debit-e.credit,0)===0));assert.throws(()=>exec(admin,'advance.import',{userId:staff.id,ids:[f.id]}));assert.throws(()=>exec(staff,'advance.import',{userId:staff.id,ids:[e.id]}));assert.equal(visible(s,staff).advances[0].records[0].note,'');
});
test('existing withdrawal converts once without bank changes and preserves source, fees and privacy',()=>{
 const {s,admin,staff,exec,accountId}=setup();
 const id=exec(admin,'transaction.save',{kind:'payment',amount:100,fee:5,accountId,note:'private bank note',reference:'bank-ref',sourceImportId:'123456789012345678901234'}).id;
 const t=s.transactions.find(t=>t.id===id),before=balance(s,accountId),count=s.transactions.length,b={id,userId:staff.id,expected:JSON.stringify(t)};
 exec(admin,'advance.linkPayment',b,'retry-link');exec(admin,'advance.linkPayment',b,'retry-link');
 assert.equal(balance(s,accountId),before);assert.equal(s.transactions.length,count);assert.equal(advanceTotals(s,staff.id).funded,100);
 assert.equal(t.fee,5);assert.equal(t.sourceImportId,'123456789012345678901234');assert.equal(t.reference,'bank-ref');
 assert.equal(t.entries.filter(e=>e.key.startsWith('expense:')).reduce((n,e)=>n+e.debit,0),5);
 assert.ok(!JSON.stringify(visible(s,staff)).includes('private bank note'));assert.throws(()=>exec(admin,'advance.linkPayment',b));
 exec(admin,'transaction.reverse',{id,reason:'اصلاح'});assert.equal(advanceTotals(s,staff.id).funded,0);assert.equal(balance(s,accountId),1000);
});
test('funding conversion guards access, concurrency, wrong employee and already classified documents',()=>{
 const {s,admin,staff,finance,exec,accountId}=setup();
 const id=exec(admin,'transaction.save',{kind:'payment',amount:100,accountId}).id,t=s.transactions.find(t=>t.id===id),b={id,userId:staff.id,expected:JSON.stringify(t)};
 for(const u of [staff,finance])assert.throws(()=>exec(u,'advance.linkPayment',b));
 assert.throws(()=>exec(admin,'advance.linkPayment',{...b,userId:admin.id}));assert.throws(()=>exec(admin,'advance.linkPayment',{...b,expected:'old'}));
 staff.active=false;assert.throws(()=>exec(admin,'advance.linkPayment',b));staff.active=true;
 for(const field of ['settlementId','loanId','toAccountId','advanceUserId']){t[field]='existing';assert.throws(()=>exec(admin,'advance.linkPayment',{...b,expected:JSON.stringify(t)}));t[field]='';}
 for(const status of ['draft','pending','reversed','rejected']){t.status=status;assert.throws(()=>exec(admin,'advance.linkPayment',{...b,expected:JSON.stringify(t)}));}t.status='approved';
 for(const kind of ['transfer','receipt','loan_payment','advance_fund']){t.kind=kind;assert.throws(()=>exec(admin,'advance.linkPayment',{...b,expected:JSON.stringify(t)}));}t.kind='payment';
 assert.equal(advanceTotals(s,staff.id).funded,0);assert.equal(balance(s,accountId),900);
});
