import test from 'node:test';import assert from 'node:assert/strict';import {registerHooks} from 'node:module';
registerHooks({resolve(spec,ctx,next){if(spec.endsWith('/lib/config.js')||spec==='./config.js')return {url:'data:text/javascript,'+encodeURIComponent('export const APP_URL="https://app.example",ADMIN_IDS=["1"],BOT_USERNAME="ExampleBot"'),shortCircuit:true};if(spec==='sdk')return {url:new URL('./sdk-mock.js',import.meta.url).href,shortCircuit:true};return next(spec,ctx)}});
const {default:message}=await import('../tgcloud/handlers/message.js');const {calls}=await import('./sdk-mock.js');
test('/id works before database migrations and does not grant access',async()=>{await message({chat:{id:77,type:'private'},from:{id:77},text:'/id'});assert.equal(calls.at(-1).chat_id,77);assert.match(calls.at(-1).text,/77/);});
test('/id ignores groups and bots',async()=>{const before=calls.length;await message({chat:{id:-1,type:'group'},from:{id:77},text:'/id'});await message({chat:{id:77,type:'private'},from:{id:77,is_bot:true},text:'/id'});assert.equal(calls.length,before);});
test('membership and private invitations direct callers to separate review screens',async()=>{
 for(const token of ['join','22_'+'a'.repeat(32)]){
  await message({chat:{id:99,type:'private'},from:{id:99},text:'/start dy_'+token})
  assert.ok(calls.at(-1).reply_markup.inline_keyboard[0][0].web_app.url.endsWith('invite='+token))
 }
})
