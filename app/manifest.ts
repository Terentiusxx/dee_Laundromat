import type {MetadataRoute} from 'next';
import {existsSync} from 'node:fs';
import {join} from 'node:path';
export default function manifest():MetadataRoute.Manifest{return {name:'Pressly Laundry',short_name:'Pressly',start_url:'/',display:'standalone',background_color:'#faf9f6',theme_color:'#233548',icons:existsSync(join(process.cwd(),'public/images/pressly-logo.png'))?[{src:'/images/pressly-logo.png',type:'image/png',sizes:'any'}]:[]}}
