import {readFile,writeFile} from 'node:fs/promises';
const args=process.argv.slice(2),arg=k=>args.includes(k)?args[args.indexOf(k)+1]:undefined;
const {ADMIN_IDS,APP_URL,BOT_USERNAME=''}=await import('../tgcloud/lib/config.js');let ids=ADMIN_IDS,url=APP_URL;
const bot=(arg('--bot')??BOT_USERNAME).replace(/^@/,'');
if(bot&&!/^[a-z][a-z0-9_]{1,28}bot$/i.test(bot))throw Error('Invalid bot username');
if(arg('--admin')){ids=arg('--admin').split(',');if(!ids.every(x=>/^\d+$/.test(x)&&Number.isSafeInteger(Number(x))&&Number(x)>0))throw Error('Invalid numeric Telegram IDs');}
if(arg('--url')){url=arg('--url');const u=new URL(url);if(u.protocol!=='https:'||!/^app\d+\.tgcloud\.ai$/.test(u.hostname)||u.search||u.hash)throw Error('Use the HTTPS Mini App URL printed by tgcloud push');url=u.origin;}
if(!args.length)throw Error('Usage: npm run configure -- --bot ExampleBot --admin NUMERIC_ID --url https://appNNN.tgcloud.ai');
await writeFile('tgcloud/lib/config.js',`// Public deployment configuration; no tokens.\nexport const ADMIN_IDS = ${JSON.stringify(ids)};\nexport const BOT_USERNAME = ${JSON.stringify(bot)};\nexport const APP_URL = ${JSON.stringify(url)};\n`);
console.log('Configuration saved. Deploy code again. Existing ledger administrators are managed inside the app.');
