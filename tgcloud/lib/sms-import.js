// Untrusted prefill only: this link never creates a financial record.
export function smsImportLink(text,appUrl){
 const match=/^\/start(?:@\w+)?\s+(sms2?_([rp])_([0-9a-z]{1,10})_(\d{8})_([0-9a-f]{24}))$/.exec(text||'');if(!match)return null;
 const amount=parseInt(match[3],36)*(match[1].startsWith('sms2_')?1:10),date=`${match[4].slice(0,4)}-${match[4].slice(4,6)}-${match[4].slice(6,8)}`;
 if(!Number.isSafeInteger(amount)||amount<1||amount>1e14||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date||date<'2000-01-01'||date>'2100-12-31')return null;
 return {text:`پیامک برای بررسی آماده است: ${match[2]==='r'?'دریافت':'پرداخت'} ${amount.toLocaleString('fa-IR')} ریال.\nهنوز سندی ثبت نشده؛ حساب، مبلغ، تاریخ و طرف‌حساب را در فرم بررسی کنید.`,reply_markup:{inline_keyboard:[[{text:'بررسی و ثبت پیامک',web_app:{url:appUrl+'/?sms='+match[1]}}]]}};
}
