import type {Project} from './model';
export type CameraCut={id:string;camera:string;start:number;end:number};
export function validateCuts(p:Project,cuts:CameraCut[]){
 if(!cuts.length)throw Error('카메라 구간을 추가하세요.');
 for(const c of cuts)if(!p.sceneCameras?.some(cam=>cam.id===c.camera)||!Number.isFinite(c.start)||!Number.isFinite(c.end)||c.start<0||c.end<=c.start||c.end>p.duration)throw Error('카메라 구간의 카메라와 시작·종료 시간을 확인하세요.');
}
export function cutAt(cuts:CameraCut[],time:number){let offset=0;for(const cut of cuts){const duration=cut.end-cut.start;if(time<offset+duration)return {camera:cut.camera,time:cut.start+Math.max(0,time-offset)};offset+=duration;}const last=cuts.at(-1)!;return {camera:last.camera,time:last.end};}
