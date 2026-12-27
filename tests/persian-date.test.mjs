import {test} from 'node:test';
import assert from 'node:assert/strict';
import {toISO,toPersian,dateFile,dateStamp} from '../public/persian-date.js';
test('Persian dates handle Nowruz and leap Esfand without timezone shifts',()=>{
 assert.equal(toISO(1403,1,1),'2024-03-20');
 assert.equal(toISO(1403,12,30),'2025-03-20');
 assert.equal(toISO(1404,1,1),'2025-03-21');
 assert.throws(()=>toISO(1404,12,30));
 assert.throws(()=>toISO(1405,7,31));
 assert.equal(dateFile('2026-11-17'),'1405-08-26');
});
test('dates round trip across seasons and preserve financial day values',()=>{
 for(let y=1390;y<=1455;y++)for(let m=1;m<=12;m++)for(const d of [1,29])assert.deepEqual(toPersian(toISO(y,m,d)),{year:y,month:m,day:d});
 assert.match(dateStamp('2026-11-17T22:00:00Z'),/۲۷/);
});
