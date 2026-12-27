// Serialize reads: a refresh after a mutation must never reuse an older read.
export function createLiveSync({read,apply,status=()=>{},active=()=>true,schedule=setTimeout,cancel=clearTimeout,interval=5000}){
 let tail=Promise.resolve(),busy=0,timer,stopped=true,failures=0,generation=0;
 function refresh(background=false){
  if(background&&(busy||!active()))return Promise.resolve();
  busy++;
  const task=tail.catch(()=>{}).then(async()=>{try{const data=await read();apply(data,background);failures=0;status('connected');return data;}catch(e){failures++;status('error');throw e;}finally{busy--;}});
  tail=task;return task;
 }
 function queue(token=generation){if(stopped||token!==generation)return;timer=schedule(async()=>{try{await refresh(true);}catch{}queue(token);},Math.min(30000,interval*2**Math.min(failures,3)));}
 return {refresh,start(){if(!stopped)return;stopped=false;queue();},stop(){stopped=true;generation++;cancel(timer);},wake(){cancel(timer);if(stopped)return;const token=++generation;refresh(true).catch(()=>{}).finally(()=>queue(token));}};
}
