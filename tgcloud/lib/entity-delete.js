export function deleteEntity(s,u,b){
 if(u.role!=='admin')throw Error('فقط ادمین مجاز است');
 const key=b.collection;if(!['accounts','parties','users','loans','recurring'].includes(key))throw Error('نوع مورد معتبر نیست');
 const item=s[key].find(x=>x.id===b.id);if(!item)throw Error('مورد پیدا نشد');
 if(b.confirm!=='حذف'||b.confirmId!==item.id||!String(b.reason||'').trim())throw Error('دلیل و تأیید حذف لازم است');
 // Derived UI balances and installment paid totals are deliberately not part of the comparison.
 const clean=x=>{const copy=JSON.parse(JSON.stringify(x));delete copy.balance;delete copy.allowed;if(copy.installments)for(const i of copy.installments)delete i.paid;return copy};
 if(JSON.stringify(clean(item))!==JSON.stringify(clean(b.expected)))throw Error('اطلاعات تغییر کرده است؛ مورد را دوباره باز کنید');
 const payloads=[...s.templates.map(x=>x.payload),...s.recurring.filter(x=>x.id!==item.id).map(x=>x.payload)];
 let used=false;
 if(key==='accounts')used=s.transactions.some(t=>t.accountId===item.id||t.toAccountId===item.id)||payloads.some(t=>t.accountId===item.id||t.toAccountId===item.id);
 if(key==='parties')used=s.transactions.some(t=>t.partyId===item.id)||s.users.some(t=>t.partyId===item.id)||s.loans.some(t=>t.partyId===item.id)||payloads.some(t=>t.partyId===item.id);
 if(key==='loans')used=s.transactions.some(t=>t.loanId===item.id)||payloads.some(t=>t.loanId===item.id);
 if(key==='users'){
  if(item.id===u.id)throw Error('حذف کاربر فعلی مجاز نیست');
  used=s.transactions.some(t=>t.ownerId===item.id||t.advanceUserId===item.id||t.approvedBy===item.id||t.reversedBy===item.id)||[...s.parties,...s.loans,...s.templates,...s.recurring].some(t=>t.ownerId===item.id)||s.audit.some(t=>t.userId===item.id);
 }
 if(used)throw Error('این مورد در اسناد یا اطلاعات دیگر استفاده شده و قابل حذف نیست. برای حساب یا کاربر، دسترسی را غیرفعال کنید؛ برای سایر موارد ابتدا وابستگی‌ها را بررسی کنید.');
 s[key]=s[key].filter(x=>x.id!==item.id);
 if(key==='accounts')for(const user of s.users)user.accountIds=(user.accountIds||[]).filter(id=>id!==item.id);
 if(key==='users')for(const party of s.parties)if(Array.isArray(party.allowedUserIds))party.allowedUserIds=party.allowedUserIds.filter(id=>id!==item.id);
 return item.id;
}
