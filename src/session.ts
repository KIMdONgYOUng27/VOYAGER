import {get,set} from 'idb-keyval';
import {activate,resources} from './assets.ts';
import {useStudio,notice} from './store.ts';
import {validateProject,type Project} from './model.ts';
type SavedSession={project:Project;files:{id:string;file:File}[];time?:number;selected?:number;savedAt?:number};
const key='voyager-autosave-v1';
export async function restoreSession(){
 try{const saved=await get<SavedSession>(key)??await get<SavedSession>('voyager-project');if(!saved)return;
 await activate(validateProject(saved.project),saved.files);useStudio.setState({time:Math.max(0,Math.min(saved.project.duration,Number.isFinite(saved.time)?saved.time!:0)),selected:Number.isInteger(saved.selected)&&saved.selected!>=0&&saved.selected!<5?saved.selected!:2,autosaveStatus:'saved'});notice('이전 작업과 FBX·음악을 자동 복원했습니다.');
 }catch(e){useStudio.setState({autosaveStatus:'error'});notice('이전 작업 복원 실패: '+(e as Error).message+' · 저장 데이터는 유지됩니다.');}
}
export function startSessionAutosave(){
 let timer:ReturnType<typeof setTimeout>|undefined,dirty=false,queue=Promise.resolve();
 const flush=()=>{clearTimeout(timer);if(!dirty)return;const s=useStudio.getState();if(s.editSession){timer=setTimeout(flush,400);return;}dirty=false;
 const snapshot:SavedSession={project:s.project,files:[...resources.values()].filter(r=>s.project.assets.some(a=>a.id===r.info.id)).map(r=>({id:r.info.id,file:r.file})),time:s.time,selected:s.selected,savedAt:Date.now()};
 queue=queue.then(async()=>{useStudio.setState({autosaveStatus:'saving'});try{await set(key,snapshot);useStudio.setState({savedProject:snapshot.project,autosaveStatus:dirty?'pending':'saved'});}catch{useStudio.setState({autosaveStatus:'error'});notice('자동 저장 실패 · 브라우저 저장 공간을 확인하고 프로젝트 ZIP으로 백업하세요.');}});
 };
 const unsubscribe=useStudio.subscribe((s,previous)=>{if(s.project===previous.project)return;dirty=true;useStudio.setState({autosaveStatus:'pending'});clearTimeout(timer);timer=setTimeout(flush,800);});
 const hidden=()=>{if(document.visibilityState==='hidden')flush();};document.addEventListener('visibilitychange',hidden);window.addEventListener('pagehide',flush);
 return ()=>{flush();unsubscribe();document.removeEventListener('visibilitychange',hidden);window.removeEventListener('pagehide',flush);};
}
