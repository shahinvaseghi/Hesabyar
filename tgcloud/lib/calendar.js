const parts=d=>Object.fromEntries(new Intl.DateTimeFormat('en-US-u-ca-persian',{timeZone:'UTC',year:'numeric',month:'numeric',day:'numeric'}).formatToParts(d).filter(p=>['year','month','day'].includes(p.type)).map(p=>[p.type,Number(p.value)]));
export const persianDay=value=>parts(new Date(value+'T12:00:00Z')).day;
export function nextPersianMonth(value,wantedDay=persianDay(value)){
 const d=new Date(value+'T12:00:00Z'),origin=parts(d);let target=null,last=null;
 for(let i=0;i<65;i++){d.setUTCDate(d.getUTCDate()+1);const p=parts(d),key=`${p.year}-${p.month}`;if(!target&&p.month===origin.month&&p.year===origin.year)continue;if(!target)target=key;if(key!==target)return last;if(p.day===wantedDay)return d.toISOString().slice(0,10);last=d.toISOString().slice(0,10);}
 throw new Error('محاسبه تاریخ ممکن نشد');
}
