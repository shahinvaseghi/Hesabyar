export function createActionRunner(api,uuid=()=>crypto.randomUUID()){
 const pending=new Map();
 return async(name,data={},requestId)=>{
  const key=JSON.stringify({name,data});const id=requestId||pending.get(key)||uuid();pending.set(key,id);
  const result=await api('action',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:name,data,requestId:id})});
  pending.delete(key);return result;
 };
}
