// Bank statements retain exact integer rial values. They are not payment journals.
export function saveLoanRecord(s,u,b,uid){
 if(u.role!=='admin')throw Error('فقط ادمین مجاز است');
 if(!/^[a-z0-9-]{3,80}$/.test(b.sourceKey||'')||typeof b.name!=='string'||!b.name.trim()||b.name.length>100)throw Error('مشخصات وام معتبر نیست');
 const records=s.loanRecords||[];const old=records.find(r=>r.ownerId===u.id&&r.sourceKey===b.sourceKey);if(old)return {id:old.id,alreadyImported:true};
 if(!Array.isArray(b.facts)||b.facts.length>40||!b.facts.every(f=>typeof f.label==='string'&&f.label.length<=100&&typeof f.value==='string'&&f.value.length<=1000))throw Error('جزئیات وام معتبر نیست');
 const amounts={};for(const [k,v] of Object.entries(b.amountsRial||{})){if(!['principal','total','bankRemaining','scheduledRemaining','paid'].includes(k)||!Number.isSafeInteger(v)||v<0)throw Error('مبلغ ریالی معتبر نیست');amounts[k]=v;}
 const schedule=b.scheduleRial||[];if(!Array.isArray(schedule)||schedule.length>600||!schedule.every(i=>/^\d{4}\/\d{2}\/\d{2}$/.test(i.date)&&Number.isSafeInteger(i.amount)&&i.amount>0&&Number.isSafeInteger(i.paid)&&i.paid>=0&&i.paid<=i.amount))throw Error('جدول ریالی معتبر نیست');
 const r={id:uid(),ownerId:u.id,ownerRole:u.role,sourceKey:b.sourceKey,name:b.name.trim(),facts:b.facts.map(f=>({...f})),amountsRial:amounts,scheduleRial:schedule.map(i=>({...i})),note:String(b.note||'').slice(0,3000),createdAt:new Date().toISOString(),status:'needs_review'};
 if(!s.loanRecords)s.loanRecords=[];s.loanRecords.push(r);return {id:r.id};
}
