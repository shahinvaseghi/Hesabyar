import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,mutate,paid,balance} from '../tgcloud/lib/domain.js';
test('unknown loan principal stays null and does not prevent installment tracking',()=>{
 const s=initial(['1']),u=s.users[0];
 mutate(s,u,'loan.save',{name:'unknown principal',principal:'',installments:[{date:'2026-12-01',amount:94076000,openingPaid:0}]},'unknown');
 assert.equal(s.loans[0].principal,null);assert.equal(s.loans[0].installments[0].amount,94076000);assert.equal(s.transactions.length,0);
 assert.throws(()=>mutate(s,u,'loan.save',{name:'invalid',principal:-1,installments:[{date:'2026-12-01',amount:100}]},'invalid'));
});
test('single installment entry spills into following installments and subsequent payment completes the partial one',()=>{
 const s=initial(['1']),u=s.users[0],run=(action,b)=>mutate(s,u,action,b,crypto.randomUUID());
 run('account.save',{name:'bank',opening:1000,openingDate:'2026-01-01'});const accountId=s.accounts[0].id;
 run('loan.save',{name:'loan',principal:300,installments:[{date:'2026-01-01',amount:100,openingPaid:40},{date:'2026-02-01',amount:100},{date:'2026-03-01',amount:100}]});const l=s.loans[0];
 const pay=amount=>run('transaction.save',{kind:'loan_payment',accountId,loanId:l.id,amount,installmentIds:[l.installments[0].id],date:'2026-01-02'});
 pay(190);assert.deepEqual(l.installments.map(i=>paid(s,l.id,i.id)),[100,100,30]);assert.equal(balance(s,accountId),810);
 pay(20);assert.deepEqual(l.installments.map(i=>paid(s,l.id,i.id)),[100,100,50]);
 assert.throws(()=>pay(51));assert.equal(balance(s,accountId),790);
 run('transaction.reverse',{id:s.transactions[1].id,reason:'test'});assert.equal(paid(s,l.id,l.installments[2].id),30);
});
