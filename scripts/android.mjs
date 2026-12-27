import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
const [, ,path,version]=process.argv
if(!path||!/^\d+\.\d+\.\d+$/.test(version))throw Error('Usage: npm run android -- path/to/signed.apk 1.2.1')
const bytes=await readFile(path)
if(bytes.readUInt32LE(0)!==0x04034b50)throw Error('Invalid APK header')
const data={ANDROID_APK:bytes.toString('base64'),ANDROID_VERSION:version,ANDROID_SHA256:createHash('sha256').update(bytes).digest('hex')}
await writeFile('tgcloud/lib/android-release.js',Object.entries(data).map(([k,v])=>'export const '+k+'='+JSON.stringify(v)+';').join('\n')+'\n')
