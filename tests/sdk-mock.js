export const calls=[];
export const api={sendMessage:async p=>{calls.push(p)},sendDocument:async p=>{calls.push(p)}};
export const db={get:async()=>{throw Error('No database in handler bootstrap test')}};
export class InputFile{constructor(bytes,name,options){Object.assign(this,{bytes,name,options})}}
export class EndpointError extends Error{}
