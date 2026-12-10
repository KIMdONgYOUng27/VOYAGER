import {useStudio,notice} from './store.ts';
import {sound} from './assets.ts';
import {allFbxAtPlayhead,rippleDeleteClips,rippleDeleteGap} from './timelineEditing.ts';
export function runPlayheadEdit(command:'Q'|'W'|'G'){
 const s=useStudio.getState();if(s.recording)return 0;
 const copy=structuredClone(s.project),count=allFbxAtPlayhead(copy,s.time,command);
 if(!count){notice('자를 수 있는 FBX 클립이 없습니다. 재생 헤드를 클립 안쪽에 놓고 트랙 잠금을 확인하세요.');return 0;}
 if(s.playing){sound.stop();useStudio.setState({playing:false});}
 s.edit(d=>{d.clips=copy.clips;});notice(command+' · FBX '+count+'개 '+(command==='G'?'분할':'트림')+' 완료 · Ctrl Z 취소');return count;
}

export function runRippleDelete(){
 const s=useStudio.getState();if(s.recording)return;
 const ids=s.clips.length?s.clips:s.clip?[s.clip]:[];
 const copy=structuredClone(s.project);
 try{const count=rippleDeleteClips(copy,ids);if(!count){notice('삭제할 FBX 클립을 선택하세요. 잠긴 트랙은 제외됩니다.');return;}
 if(s.playing){sound.stop();useStudio.setState({playing:false});}
 s.edit(d=>{d.clips=copy.clips;});useStudio.setState({clips:[],clip:null,selectedKey:null});notice('FBX '+count+'개 잔물결 삭제 · Ctrl Z 취소');
 }catch(e){notice((e as Error).message);}
}

export function runGapRippleDelete(member:number,time:number){
 const s=useStudio.getState();if(s.recording)return 0;
 if(s.project.lockedMembers?.[member]){notice('잠긴 트랙입니다. 자물쇠를 눌러 해제하세요.');return 0;}
 try{const copy=structuredClone(s.project),gap=rippleDeleteGap(copy,member,time);if(!gap){notice('뒤에 FBX 클립이 있는 빈 공간을 우클릭하세요.');return 0;}
 if(s.playing){sound.stop();useStudio.setState({playing:false});}
 s.edit(d=>{d.clips=copy.clips;});useStudio.setState({selected:member,clips:[],clip:null,selectedKey:null});notice('공백 '+gap.toFixed(2)+'초 잔물결 삭제 · Ctrl Z 취소');return gap;
 }catch(e){notice((e as Error).message);return 0;}
}
