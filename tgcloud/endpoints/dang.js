import {db,EndpointError} from 'sdk';
import {identity} from '../lib/service.js';
import {handleDang} from '../lib/dang-store.js';
export default async function(input,ctx){
 try{return await handleDang(db,identity(ctx),input||{})}
 catch(e){throw new EndpointError(/[؀-ۿ]/.test(e.message)?e.message:'درخواست دنگ‌یار انجام نشد',{code:'REQUEST_FAILED'})}
}
