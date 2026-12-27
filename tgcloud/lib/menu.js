import {api} from 'sdk';
import {APP_URL} from './config.js';
export async function configureMenu(chatId,both=false){
 if(!APP_URL)throw Error('Mini App URL is not configured');
 await api.setChatMenuButton({...(chatId?{chat_id:Number(chatId)}:{}),menu_button:{type:'web_app',text:both?'برنامه‌ها':'حساب‌یار',web_app:{url:both?APP_URL+'/?menu=1':APP_URL}}});
 return api.getChatMenuButton(chatId?{chat_id:Number(chatId)}:{});
}
