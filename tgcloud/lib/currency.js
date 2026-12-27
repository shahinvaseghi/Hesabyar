export function migrateToRial(original){
 if(original.settings?.currencyCode==='IRR'&&original.settings?.currencyRevision===2)return {state:original,changed:false};
 if(original.settings?.currency!=='تومان')throw Error('واحد داده قدیمی مشخص نیست؛ تبدیل متوقف شد');
 const s=JSON.parse(JSON.stringify(original));
 function scale(o,key){if(o[key]===undefined)return;const n=Number(String(o[key]).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[,٬\s]/g,''));if(!Number.isSafeInteger(n)||!Number.isSafeInteger(n*10))throw Error('مبلغ برای تبدیل دقیق معتبر نیست: '+key);o[key]=n*10;}
 function transaction(t){scale(t,'amount');scale(t,'fee');for(const e of t.entries||[]){scale(e,'debit');scale(e,'credit');}for(const a of t.allocations||[])scale(a,'amount');}
 for(const a of s.accounts||[])scale(a,'opening');
 for(const t of s.transactions||[])transaction(t);
 for(const l of s.loans||[]){scale(l,'principal');for(const i of l.installments||[]){scale(i,'amount');scale(i,'openingPaid');}}
 for(const t of s.templates||[])transaction(t.payload);
 for(const r of s.recurring||[])transaction(r.payload);
 // loanRecords.amountsRial/scheduleRial are already IRR. IDs, notes and receipts stay untouched.
 s.settings={...s.settings,currency:'ریال',currencyCode:'IRR',currencyRevision:2};
 s.currencyMigration={from:'IRT',to:'IRR',factor:10,revision:2,at:new Date().toISOString()};
 return {state:s,changed:true};
}
