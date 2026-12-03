import {wikiFields} from './wiki.mjs';
import {config} from './config.mjs';
import {validTime,safeUrl} from './features.mjs';
const norm=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
const str=s=>typeof s==='string'?s:'';
export function projectBroadcast(x){return {id:str(x.id),date:str(x.date),title:str(x.title),membership_label:x.membership_label===true,contents_raw:str(x.contents_raw),notes_raw:str(x.notes_raw),contents:(Array.isArray(x.contents)?x.contents:[]).filter(c=>c&&typeof c.label_raw==='string').map(c=>({label_raw:c.label_raw,catalog_id:str(c.catalog_id)||'manual-'+norm(c.label_raw),timestamp_seconds:validTime(c.timestamp_seconds)?c.timestamp_seconds:null,video_url:safeUrl(c.video_url)?c.video_url:'',aliases:Array.isArray(c.aliases)?c.aliases.filter(a=>typeof a==='string'):[],genre:str(c.genre),play_status:str(c.play_status)})),videos:(Array.isArray(x.videos)?x.videos:[]).filter(v=>v&&safeUrl(v.url)).map(v=>({role:str(v.role),url:v.url}))};}
export function projectWiki(x){return {id:str(x.id),title:str(x.title),body:str(x.body),...wikiFields(x)};}
export function project(db,all=false){const include=x=>x&&!x.deleted&&(all||x.published===true);return {rows:(db.broadcasts||[]).filter(include).map(projectBroadcast).filter(r=>r.id&&/^\d{4}-\d{2}-\d{2}$/.test(r.date)).sort((a,b)=>b.date.localeCompare(a.date)),wikiDocs:(db.wiki||[]).filter(include).map(projectWiki)};}
export async function loadPublic(){ if(!config.supabaseUrl||!config.publicKey)return {rows:[],wikiDocs:[],message:'서버 연결 설정 전입니다. 공개 데이터는 아직 없습니다.'};
 const base=new URL(config.supabaseUrl);if(base.protocol!=='https:')throw Error('HTTPS 서버 주소 필요');const records=[];
 for(let offset=0;;offset+=100){const u=new URL('/rest/v1/rpc/public_archive_page',base);const res=await fetch(u,{method:'POST',headers:{'Content-Type':'application/json',apikey:config.publicKey},body:JSON.stringify({p_offset:offset,p_limit:100})});if(!res.ok)throw Error('서버 응답 '+res.status);const batch=await res.json();if(!Array.isArray(batch))throw Error('잘못된 응답');records.push(...batch);if(batch.length<100)break;}
 const select=kind=>records.filter(r=>r.kind===kind&&r.published===true&&!r.deleted).map(r=>({...r.payload,id:r.id,published:true}));return {...project({broadcasts:select('broadcast'),wiki:select('wiki')}),message:'공개 방송 및 위키'};
}
