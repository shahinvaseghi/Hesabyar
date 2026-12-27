export function createTransport(serverless){
function call(name,input={}){return new Promise((resolve,reject)=>{if(!serverless?.call)return reject(Error('تلگرام را به‌روز کنید و برنامه را از داخل بات باز کنید'));serverless.call(name,{...input,currency:'IRR'},(err,result)=>err?reject(Error(err.message||'ارتباط ناموفق بود')):resolve(result));});}
async function api(path,options={}){
 if(path==='health')return {demo:false,ready:true};
 if(path.startsWith('receipt?')){const query=new URLSearchParams(path.split('?')[1]),file=options.body;if(options.method!=='POST')throw Error('مسیر رسید معتبر نیست');if(file.size>5*1024*1024)throw Error('حداکثر حجم ۵ مگابایت');const session=await call('uploadStart',{transactionId:query.get('id'),name:file.name,mime:file.type,size:file.size});const bytes=new Uint8Array(await file.arrayBuffer());for(let offset=0,part=0;offset<bytes.length;offset+=session.chunkBytes,part++){const chunk=bytes.subarray(offset,offset+session.chunkBytes);let raw='';for(const b of chunk)raw+=String.fromCharCode(b);await call('uploadChunk',{id:session.id,part,data:btoa(raw)});}return call('uploadFinish',{id:session.id});}
 return call(path,options.body?JSON.parse(options.body):{});
}
return {call,api};
}
