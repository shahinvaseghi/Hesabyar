import {EndpointError} from 'sdk';
import {store} from '../lib/runtime.js';
import {identity} from '../lib/service.js';
import {configureMenu} from '../lib/menu.js';
export default async function(input,ctx){
 const id=identity(ctx),{state}=await store.load();
 if(!state.users.some(u=>u.id===id&&u.active&&u.role==='admin'))throw new EndpointError('فقط ادمین');
 const defaultMenu=await configureMenu();
 const personalMenu=await configureMenu(id);
 return {defaultMenu,personalMenu};
}
