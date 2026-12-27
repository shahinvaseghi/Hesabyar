const formatter=new Intl.DateTimeFormat('en-US-u-ca-persian',{timeZone:'UTC',year:'numeric',month:'numeric',day:'numeric'});
export function toPersian(iso){const p=Object.fromEntries(formatter.formatToParts(new Date(iso+'T12:00:00Z')).map(x=>[x.type,x.value]));return {year:+p.year,month:+p.month,day:+p.day};}
export function toISO(year,month,day){
 if(!Number.isInteger(year)||year<1200||year>1600||month<1||month>12||day<1||day>31)throw Error('تاریخ شمسی معتبر نیست');
 let lo=Math.floor(Date.UTC(year+621,0,1)/86400000),hi=lo+730;const target=year*10000+month*100+day;
 while(lo<=hi){const mid=Math.floor((lo+hi)/2),iso=new Date(mid*86400000).toISOString().slice(0,10),p=toPersian(iso),key=p.year*10000+p.month*100+p.day;if(key===target)return iso;if(key<target)lo=mid+1;else hi=mid-1;}
 throw Error('این روز در ماه انتخاب‌شده وجود ندارد');
}
export function dateStamp(value){if(!value)return '—';const d=new Date(value);if(Number.isNaN(d.getTime()))return '—';return new Intl.DateTimeFormat('fa-IR-u-ca-persian',{timeZone:'Asia/Tehran',year:'numeric',month:'long',day:'numeric',hour:'2-digit',minute:'2-digit'}).format(d);}
export function dateFile(iso){const p=toPersian(iso);return `${p.year}-${String(p.month).padStart(2,'0')}-${String(p.day).padStart(2,'0')}`;}
