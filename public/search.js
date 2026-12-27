export const normalizeSearch=v=>String(v??'').normalize('NFKC').replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[\u064b-\u065f\u0670\u200c\u200e\u200f]/g,'').replace(/[,٬]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
export const matchesSearch=(value,query)=>normalizeSearch(query).split(' ').filter(Boolean).every(word=>normalizeSearch(value).includes(word));
const queries=new Map();
export function listSearch(root,key,selector,records,extra=()=>'',placeholder='جست‌وجو…'){
 const items=[...root.querySelectorAll(selector)];if(!items.length)return;
 const toolbar=document.createElement('div');toolbar.className='list-search';const input=document.createElement('input');input.type='search';input.placeholder=placeholder;input.setAttribute('aria-label',placeholder);input.value=queries.get(key)||'';
 const clear=document.createElement('button');clear.type='button';clear.className='ghost';clear.textContent='پاک کردن';const counter=document.createElement('small');counter.setAttribute('aria-live','polite');toolbar.append(input,clear,counter);
 const target=items[0].parentElement===root?items[0]:items[0].parentElement;target.before(toolbar);
 const empty=document.createElement('p');empty.className='hint search-empty';empty.textContent='نتیجه‌ای پیدا نشد؛ عبارت جست‌وجو را تغییر دهید.';toolbar.after(empty);
 const texts=items.map((el,i)=>el.textContent+' '+extra(records[i]||{}));
 const update=()=>{queries.set(key,input.value);let count=0;items.forEach((el,i)=>{el.hidden=!matchesSearch(texts[i],input.value);if(!el.hidden)count++});counter.textContent=count.toLocaleString('fa-IR')+' از '+items.length.toLocaleString('fa-IR')+' مورد';empty.hidden=count!==0;clear.hidden=!input.value;};input.oninput=update;clear.onclick=()=>{input.value='';update();input.focus()};update();
}
export function searchableSelects(root){
 for(const select of root.querySelectorAll('select[name]')){
  if(select.dataset.searchReady||!['partyId','accountId','toAccountId','advanceUserId','userId','loanId'].includes(select.name))continue;
  select.dataset.searchReady='1';const options=[...select.options].map(o=>o.cloneNode(true));if(options.length<5)continue;
  const label=select.closest('label')?.querySelector('span')?.textContent||'فهرست';select.setAttribute('aria-label',label);const input=document.createElement('input');input.type='search';input.className='select-search';input.placeholder='جست‌وجو در '+label;input.setAttribute('aria-label',input.placeholder);select.before(input);
  input.oninput=()=>{const value=select.value,matching=options.filter(o=>!o.value||o.value===value||matchesSearch(o.textContent,input.value));select.replaceChildren(...matching.map(o=>o.cloneNode(true)));select.value=value;};
 }
}
