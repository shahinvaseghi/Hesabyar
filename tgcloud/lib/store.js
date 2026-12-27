import {migrateToRial} from './currency.js';
import {initial,uid,today} from './domain.js';
export function createStore(db,adminIds){return {db,
 async load(){let row=await db.get('SELECT version,data FROM ledger WHERE id=1');if(!row){if(!adminIds.length)throw Error('ادمین هنوز تنظیم نشده است؛ فرمان /id را بفرستید');await db.run('INSERT OR IGNORE INTO ledger(id,version,data) VALUES(1,0,:data)',{':data':JSON.stringify(initial(adminIds))});row=await db.get('SELECT version,data FROM ledger WHERE id=1');}const original=JSON.parse(row.data),migration=migrateToRial(original);if(migration.changed){await db.run('INSERT OR IGNORE INTO ledger_backups(id,created_at,data) VALUES(:id,:at,:data)',{':id':'currency-IRR-v2:'+row.version,':at':new Date().toISOString(),':data':row.data});const saved=await db.run('UPDATE ledger SET data=:data,version=version+1 WHERE id=1 AND version=:version',{':data':JSON.stringify(migration.state),':version':row.version});if(saved.rowsAffected!==1)return this.load();return {version:row.version+1,state:migration.state};}return {version:row.version,state:original};},
 async update(fn){for(let retry=0;retry<8;retry++){const {state,version}=await this.load(),before=JSON.stringify(state),result=await fn(state),data=JSON.stringify(state);if(data===before)return result;
  await db.run('INSERT OR IGNORE INTO ledger_backups(id,created_at,data) VALUES(:id,:at,:data)',{':id':'daily:'+today(),':at':new Date().toISOString(),':data':before});
  const r=await db.run('UPDATE ledger SET data=:data,version=version+1 WHERE id=1 AND version=:version',{':data':data,':version':version});if(r.rowsAffected===1)return result;
 }throw Error('ثبت هم‌زمان انجام شد؛ دوباره تلاش کنید');},
 async snapshot(){const {state}=await this.load(),id='manual:'+uid();await db.run('INSERT INTO ledger_backups(id,created_at,data) VALUES(:id,:at,:data)',{':id':id,':at':new Date().toISOString(),':data':JSON.stringify(state)});return id;}
};}
