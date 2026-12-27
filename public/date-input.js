import {toPersian,toISO} from './persian-date.js';
const months=['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
const digits=n=>n.toLocaleString('fa-IR',{useGrouping:false});
export function mountDates(root=document){
 for(const input of root.querySelectorAll('input[type=date]')){
  const required=input.required,p=input.value?toPersian(input.value):null;
  const group=document.createElement('span');group.className='persian-date';group.setAttribute('role','group');
  const title=input.closest('label')?.querySelector('span')?.textContent||'تاریخ شمسی';group.setAttribute('aria-label',title);
  input.type='hidden';input.required=false;input.after(group);
  const fields={};
  for(const [key,label,options] of [['day','روز',Array.from({length:31},(_,i)=>[i+1,digits(i+1)])],['month','ماه',months.map((m,i)=>[i+1,m])],['year','سال',Array.from({length:401},(_,i)=>[1200+i,digits(1200+i)])]]){
   const select=document.createElement('select');select.setAttribute('aria-label',title+' · '+label);select.required=required;select.innerHTML=`<option value="">${label}</option>`+options.map(([v,text])=>`<option value="${v}">${text}</option>`).join('');select.value=p?String(p[key]):'';group.append(select);fields[key]=select;
  }
  const error=document.createElement('small');error.className='date-error';error.setAttribute('aria-live','polite');group.after(error);
  const sync=()=>{
   const values=Object.values(fields).map(s=>s.value);for(const s of Object.values(fields))s.setCustomValidity('');error.textContent='';
   if(values.every(v=>!v)){input.value='';input.dispatchEvent(new Event('change',{bubbles:true}));return;}
   if(values.some(v=>!v)){fields.day.setCustomValidity('روز، ماه و سال را کامل انتخاب کنید');input.value='';return;}
   try{input.value=toISO(+fields.year.value,+fields.month.value,+fields.day.value);input.dispatchEvent(new Event('change',{bubbles:true}));}catch(e){input.value='';fields.day.setCustomValidity(e.message);error.textContent=e.message;}
  };
  for(const select of Object.values(fields))select.addEventListener('change',e=>{e.stopPropagation();sync();});
  if(!required){const clear=document.createElement('button');clear.type='button';clear.className='date-clear';clear.textContent='پاک کردن تاریخ';clear.onclick=()=>{for(const s of Object.values(fields))s.value='';sync();};group.after(clear);}
 }
}
