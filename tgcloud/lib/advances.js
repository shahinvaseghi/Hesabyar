// A separate, minimal view shares employee cash custody, never admin bank details.
export function advanceTotals(s,userId,excludeId){
 const rows=s.transactions.filter(t=>t.advanceUserId===userId&&t.id!==excludeId);
 const total=kind=>rows.filter(t=>t.kind===kind&&t.status==='approved').reduce((n,t)=>n+t.amount,0);
 const funded=total('advance_fund'),spent=total('advance_expense'),returned=total('advance_return');
 const pending=rows.filter(t=>t.kind==='advance_expense'&&t.status==='pending').reduce((n,t)=>n+t.amount,0);
 return {funded,spent,returned,pending,balance:funded-spent-returned,available:funded-spent-returned-pending};
}
export function advanceViews(s,u,canSee){
 const ids=new Set(s.transactions.map(t=>t.advanceUserId).filter(Boolean));
 return s.users.filter(x=>(x.role!=='admin'||ids.has(x.id))&&(u.role!=='employee'||x.id===u.id)).map(person=>({
  userId:person.id,name:person.name,active:person.active,role:person.role,...advanceTotals(s,person.id),
  records:s.transactions.filter(t=>t.advanceUserId===person.id&&(t.status!=='draft'||u.role==='admin'||t.ownerId===u.id)).map(t=>({
   id:t.id,kind:t.kind,amount:t.amount,date:t.date,status:t.status,
   category:t.kind==='advance_expense'?t.category:'',note:t.kind==='advance_expense'?t.note:'',partyName:t.kind==='advance_expense'?(s.parties.find(p=>p.id===t.partyId)?.name||''):'',
   reason:t.kind==='advance_expense'?t.reason||'':'',receiptCount:t.receipts.length,canOpen:canSee(u,t)
  }))
 }));
}
export function checkAdvanceAccess(s,u,t,b){
 if(!['advance_fund','advance_return','advance_expense'].includes(t.kind)){
  if(b.advanceUserId)throw Error('اتصال تنخواه برای این عملیات مجاز نیست');return;
 }
 // Untagged admin records remain historical records until explicitly imported.
 if(!b.advanceUserId&&t.kind==='advance_expense'&&u.role==='admin')return;
 const target=String(b.advanceUserId||u.id),person=s.users.find(x=>x.id===target);
 if(!person||(!person.active&&u.role!=='admin')||person.role==='admin')throw Error('کارمند مجاز را انتخاب کنید');
 if(u.role!=='admin'&&(t.kind!=='advance_expense'||target!==u.id))throw Error('فقط ثبت هزینه تنخواه خودتان مجاز است');
 if(t.settlementId||b.loanId||b.opening)throw Error('عملیات تنخواه نمی‌تواند تسویه تعهد یا وام باشد');
 t.advanceUserId=target;if(t.kind!=='advance_expense')t.partyId='';t.method=t.kind==='advance_expense'?'تنخواه':t.method;
 if(t.kind==='advance_expense'){
  if(!t.note)throw Error('توضیح دهید این هزینه بابت چه کاری بوده است');
  t.instrument='';t.counterpartyBank='';
 }
}
export function checkAdvanceFunds(s,t){
 if(!t.advanceUserId||t.kind!=='advance_return')return;
 if(t.amount>Math.max(0,advanceTotals(s,t.advanceUserId,t.id).available))throw Error('مبلغ برگشت بیشتر از مانده قابل برگشت است؛ هزینه‌های منتظر تأیید هم در نظر گرفته شده‌اند');
}
