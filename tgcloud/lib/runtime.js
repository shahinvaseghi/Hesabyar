import {db,api,InputFile,EndpointError} from 'sdk';
import {ADMIN_IDS} from './config.js';
import {createStore} from './store.js';
import {createService} from './service.js';
export const store=createStore(db,ADMIN_IDS);
export const service=createService(store,{sendMessage:p=>api.sendMessage(p),document:(id,bytes,name,mime)=>api.sendDocument({chat_id:id,document:new InputFile(bytes,name,{type:mime})})});
export const endpoint=name=>async(input,ctx)=>{try{return await service.perform(name,input,ctx)}catch(e){throw new EndpointError(e.message||'خطای پردازش',{code:'REQUEST_FAILED'})}};
