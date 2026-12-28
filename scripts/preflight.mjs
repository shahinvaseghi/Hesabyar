import * as config from '../tgcloud/lib/config.js';
import {ADMIN_IDS,APP_URL} from '../tgcloud/lib/config.js';
const missing=[];if(!ADMIN_IDS.length)missing.push('Admin ID: send /id after bootstrap deployment, then npm run configure -- --admin ID');if(!APP_URL)missing.push('Mini App URL: use the URL printed by tgcloud push');
if(!config.BOT_USERNAME)missing.push('Set the Telegram bot username with npm run configure -- --bot ExampleBot');
if(missing.length){console.log(missing.join('\n'));process.exitCode=1}else console.log('Public config ready. Login, push, migrate, then verify on Telegram.');
