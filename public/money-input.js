const digits=s=>s.replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));
const separator=/[,٬\s]/g;
export function formatMoneyInput(value,caret=value.length){
 const text=digits(value),raw=text.replace(separator,'');
 if(!/^\d*$/.test(raw))return {value,caret,valid:false};
 const formatted=raw.replace(/\B(?=(\d{3})+(?!\d))/g,'٬');
 const before=text.slice(0,caret).replace(separator,'').length;
 let position=0,count=0;while(position<formatted.length&&count<before){if(/\d/.test(formatted[position]))count++;position++;}
 return {value:formatted,caret:position,valid:true};
}
export function mountMoneyInputs(root){
 for(const input of root.querySelectorAll('input[name]')){
  if(!/^(amount|fee|principal|opening|installmentAmount|amount\d+|paid\d+)$/.test(input.name)||!['text','number'].includes(input.type)||input.dataset.moneyReady)continue;
  input.dataset.moneyReady='1';input.type='text';input.inputMode='numeric';input.dir='ltr';input.style.textAlign='right';input.style.fontVariantNumeric='tabular-nums';
  const update=()=>{const result=formatMoneyInput(input.value,input.selectionStart??input.value.length);input.setCustomValidity(result.valid?'':'مبلغ را با رقم صحیح وارد کنید؛ اعشار مجاز نیست.');if(result.value!==input.value){input.value=result.value;if(document.activeElement===input)input.setSelectionRange(result.caret,result.caret);}};
  input.addEventListener('input',e=>{if(!e.isComposing)update();});input.addEventListener('compositionend',update);
  // Deleting a grouping mark must also delete the adjacent digit, not recreate it forever.
  input.addEventListener('beforeinput',e=>{const start=input.selectionStart,end=input.selectionEnd;if(start!==end||start===null)return;let a,b;
   if(e.inputType==='deleteContentBackward'&&/[,٬]/.test(input.value[start-1]||'')){a=Math.max(0,start-2);b=start;}
   else if(e.inputType==='deleteContentForward'&&/[,٬]/.test(input.value[start]||'')){a=start;b=Math.min(input.value.length,start+2);}else return;
   e.preventDefault();input.setRangeText('',a,b,'start');input.dispatchEvent(new Event('input',{bubbles:true}));
  });update();
 }
}
