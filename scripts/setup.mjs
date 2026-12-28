import {writeFile} from 'node:fs/promises'
for(const [file,source] of [
 ['config','export const ADMIN_IDS=[]; export const APP_URL=""; export const BOT_USERNAME="";'],
 ['android-release','export const ANDROID_APK="", ANDROID_VERSION="", ANDROID_SHA256="";']
]){
 try{await writeFile(new URL('../tgcloud/lib/'+file+'.js',import.meta.url),source+'\n',{flag:'wx'})}
 catch(e){if(e.code!=='EEXIST')throw e}
}
