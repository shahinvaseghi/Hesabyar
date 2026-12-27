import {readFile,writeFile} from 'node:fs/promises';
const args=process.argv.slice(2),arg=k=>args.includes(k)?args[args.indexOf(k)+1]:undefined;
const {ADMIN_IDS,APP_URL}=await import('../tgcloud/lib/config.js');let ids=ADMIN_IDS,url=APP_URL;
if(arg('--admin')){ids=arg('--admin').split(',');if(!ids.every(x=>/^\d+$/.test(x)&&Number.isSafeInteger(Number(x))&&Number(x)>0))throw Error('Invalid numeric Telegram IDs');}
if(arg('--url')){url=arg('--url');const u=new URL(url);if(u.protocol!=='https:'||!/^app\d+\.tgcloud\.ai$/.test(u.hostname)||u.search||u.hash)throw Error('Use the HTTPS Mini App URL printed by tgcloud push');url=u.origin;}
if(!args.length)throw Error('Usage: npm run configure -- --admin NUMERIC_ID --url https://appNNN.tgcloud.ai');
await writeFile('tgcloud/lib/config.js',`// Public deployment configuration; no tokens.\nexport const ADMIN_IDS = ${JSON.stringify(ids)};\nexport const APP_URL = ${JSON.stringify(url)};\n`);
console.log('Configuration saved. Deploy code again. Existing ledger administrators are managed inside the app.');
