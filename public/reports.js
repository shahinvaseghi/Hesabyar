// Cash-paid expenses: include actual settlements, never the obligation a second time.
export function paidExpenseCategories(transactions,allTransactions=transactions){
 const parents=new Map(allTransactions.map(t=>[t.id,t])),totals={};
 for(const t of transactions){
  if(t.status!=='approved')continue;
  if(t.kind!=='advance_expense'&&t.kind!=='payment')continue;
  if(t.kind==='payment'&&t.category==='تنخواه'&&!t.settlementId)continue;
  const category=(t.settlementId?parents.get(t.settlementId)?.category:null)||t.category||'سایر';
  totals[category]=(totals[category]||0)+t.amount;
 }
 return totals;
}

export function reportTotals(transactions,allTransactions=transactions,accountId=''){
 const rows=transactions.filter(t=>t.status==='approved'),categories=paidExpenseCategories(rows,allTransactions);
 let incoming=0,outgoing=0,fees=0,transfers=0;
 const months={};
 for(const t of rows){
  let received=0,paid=0;
  // Transfers cancel across the whole ledger; in an account report they are real movements.
  for(const e of t.entries||[]){if(!e.key.startsWith('bank:')||(accountId&&e.key!==`bank:${accountId}`))continue;
   if(!accountId&&t.kind==='transfer')continue;
   received+=e.debit||0;paid+=e.credit||0;
  }
  if(t.kind==='transfer'){transfers+=t.amount;if(!accountId)paid+=t.fee||0;}
  incoming+=received;outgoing+=paid;
  if(!accountId||t.accountId===accountId)fees+=t.fee||0;
  // Group by Persian calendar month, not Gregorian month.
  const parts=Object.fromEntries(new Intl.DateTimeFormat('en-US-u-ca-persian',{timeZone:'UTC',year:'numeric',month:'2-digit'}).formatToParts(new Date(t.date+'T12:00:00Z')).map(p=>[p.type,p.value]));
  const key=parts.year+'/'+parts.month;
  const month=months[key]||= {key,incoming:0,outgoing:0};month.incoming+=received;month.outgoing+=paid;
 }
 return {rows,categories,incoming,outgoing,net:incoming-outgoing,fees,transfers,expenses:Object.values(categories).reduce((n,v)=>n+v,0)+fees,months:Object.values(months).sort((a,b)=>a.key.localeCompare(b.key))};
}
