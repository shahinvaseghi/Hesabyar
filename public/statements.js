// Compute chronological balances before applying presentation/search filters.
export function statement(records,{type='account',account,from='',to='',full=true}={}){
 const openingValue=type==='account'?(account?.opening||0):0;
 const openingDate=type==='account'?(account?.openingDate||''):'';
 const source=records.map((t,index)=>({t,index})).filter(({t})=>type==='advance'||t.accountId===account.id||t.toAccountId===account.id||(t.entries||[]).some(e=>e.key===`bank:${account.id}`))
  .sort((a,b)=>a.t.date.localeCompare(b.t.date)||String(a.t.createdAt||'').localeCompare(String(b.t.createdAt||''))||a.index-b.index);
 let balance=openingValue,opening=(!from||from>=openingDate)?openingValue:0,closing=(!to||to>=openingDate)?openingValue:0,incoming=0,outgoing=0,spent=0,returned=0,pending=0;
 const rows=[];
 for(const {t} of source){let debit=0,credit=0;
  if(type==='advance'){debit=t.kind==='advance_fund'?t.amount:0;credit=['advance_expense','advance_return'].includes(t.kind)?t.amount:0;}
  else for(const e of t.entries||[]){if(e.key===`bank:${account.id}`){debit+=e.debit||0;credit+=e.credit||0;}}
  const approved=t.status==='approved',before=balance;if(approved)balance+=debit-credit;
  if(from&&t.date<from){if(approved)opening=balance;continue;}
  if(to&&t.date>to)continue;
  if(approved){incoming+=debit;outgoing+=credit;closing=balance;if(t.kind==='advance_expense')spent+=t.amount;if(t.kind==='advance_return')returned+=t.amount;}
  if(t.status==='pending')pending+=t.amount;
  rows.push({t,incoming:debit,outgoing:credit,before:full?before:null,after:full?balance:null,affectsBalance:approved});
 }
 // A period without approved movements still carries its opening balance.
 closing=opening+incoming-outgoing;
 if(openingDate&&to&&to<openingDate)closing=0;
 return {rows,opening:full?opening:null,closing:full?closing:null,incoming,outgoing,spent,returned,pending};
}
