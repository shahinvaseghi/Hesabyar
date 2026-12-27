export function parseSmsImport(payload){
 const m=/^sms2?_([rp])_([0-9a-z]{1,10})_(\d{8})_([0-9a-f]{24})$/.exec(String(payload||''));if(!m)throw Error('پیوند پیامک معتبر نیست');
 const amount=parseInt(m[2],36)*(String(payload).startsWith('sms2_')?1:10),date=`${m[3].slice(0,4)}-${m[3].slice(4,6)}-${m[3].slice(6,8)}`;
 if(!Number.isSafeInteger(amount)||amount<1||amount>1e14||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date||date<'2000-01-01'||date>'2100-12-31')throw Error('مبلغ یا تاریخ پیامک معتبر نیست');
 return {kind:m[1]==='r'?'receipt':'payment',amount,date,sourceImportId:m[4],note:'بر اساس پیامک بانکی؛ جزئیات بررسی شود',accountId:''};
}
