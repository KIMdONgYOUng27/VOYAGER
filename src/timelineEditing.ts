import {trimClip,uid,type Clip,type Project} from './model.ts';
const epsilon=1e-7;
export const overlaps=(a:Clip,b:Clip)=>a.member===b.member&&a.start<b.start+b.duration-epsilon&&b.start<a.start+a.duration-epsilon;

/** Keep a whole selection together, stopping at its first neighbour or boundary. */
export function moveClips(p:Project,ids:string[],requested:number){
 const selected=p.clips.filter(c=>ids.includes(c.id)&&!p.lockedMembers?.[c.member]),others=p.clips.filter(c=>!selected.some(item=>item.id===c.id));
 let low=-Infinity,high=Infinity;
 for(const c of selected){
  low=Math.max(low,-c.start);high=Math.min(high,p.duration-c.start-c.duration);
  for(const other of others.filter(o=>o.member===c.member)){
   if(other.start+other.duration<=c.start+epsilon)low=Math.max(low,other.start+other.duration-c.start);
   if(other.start>=c.start+c.duration-epsilon)high=Math.min(high,other.start-c.start-c.duration);
  }
 }
 const delta=Math.max(low,Math.min(high,requested));
 if(!Number.isFinite(delta))return 0;
 for(const c of selected)c.start+=delta;
 return delta;
}
export function trimWithoutOverlap(p:Project,id:string,edge:'left'|'right',time:number){
 const c=p.clips.find(c=>c.id===id);if(!c||p.lockedMembers?.[c.member])return;
 const neighbours=p.clips.filter(o=>o.id!==id&&o.member===c.member);
 const low=Math.max(0,...neighbours.filter(o=>o.start<c.start).map(o=>o.start+o.duration));
 const high=Math.min(p.duration,...neighbours.filter(o=>o.start>=c.start+c.duration-epsilon).map(o=>o.start));
 const asset=p.assets.find(a=>a.id===c.asset);if(!asset)return;
 Object.assign(c,trimClip(c,edge,Math.max(low,Math.min(high,time)),asset.duration,p.duration,p.output.fps));
}
/** Find the first available space at or after the requested time. Never overwrite a clip. */
export function insertClip(p:Project,asset:string,member:number,time:number):string|null{
 if(p.lockedMembers?.[member])return null;
 const a=p.assets.find(a=>a.id===asset&&a.kind!=='audio');if(!a||p.baseRig&&a.kind==='demo')return null;
 const track=p.clips.filter(c=>c.member===member).sort((a,b)=>a.start-b.start);
 const frame=1/p.output.fps;let start=Math.max(0,Math.round(time*p.output.fps)/p.output.fps);
 for(const c of track){if(c.start+c.duration<=start+epsilon)continue;if(c.start-start>=Math.min(a.duration,p.duration-start)-epsilon)break;start=c.start+c.duration;}
 const next=track.find(c=>c.start>=start-epsilon),duration=Math.min(a.duration,p.duration-start,(next?.start??p.duration)-start);
 if(duration<frame-epsilon)return null;
 const id=uid();p.clips.push({id,member,asset,start,duration,offset:0,speed:1,loop:true,fade:0});return id;
}
/** Old overlapping projects are laid out in source order, preserving source phase. */
export function normalizeTracks(p:Project){
 const normalized:Clip[]=[];
 for(let member=0;member<5;member++){
  let end=0;
  for(const original of p.clips.filter(c=>c.member===member).sort((a,b)=>a.start-b.start)){
   const c={...original,start:Math.max(end,original.start)};
   c.duration=Math.min(c.duration,p.duration-c.start);
   if(c.duration<1/p.output.fps-epsilon)continue;
   normalized.push(c);end=c.start+c.duration;
  }
 }
 p.clips=normalized;
}
export function selectionInRect(p:Project,rect:{left:number;right:number;top:number;bottom:number},px:number,rows:{member:number;top:number;bottom:number}[]){
 return p.clips.filter(c=>{const row=rows.find(r=>r.member===c.member);return row&&row.top<rect.bottom&&row.bottom>rect.top&&c.start*px<rect.right&&(c.start+c.duration)*px>rect.left;}).map(c=>c.id);
}

/** Q/W trim at the playhead; G splits without moving other clips or tracks. */
export function editAtPlayhead(p:Project,ids:string[],member:number,time:number,command:'Q'|'W'|'G'){
 const t=Math.round(time*p.output.fps)/p.output.fps,frame=1/p.output.fps;
 const targets=p.clips.filter(c=>!p.lockedMembers?.[c.member]&&(ids.length?ids.includes(c.id):c.member===member)&&t-c.start>=frame-epsilon&&c.start+c.duration-t>=frame-epsilon);
 for(const clip of targets){
  if(command!=='G'){trimWithoutOverlap(p,clip.id,command==='Q'?'left':'right',t);continue;}
  const asset=p.assets.find(a=>a.id===clip.asset);if(!asset)continue;
  const right=trimClip(clip,'left',t,asset.duration,p.duration,p.output.fps);right.id=uid();right.fade=0;right.positionKeys=right.positionKeys?.map(k=>({...k,id:uid()}));
  Object.assign(clip,trimClip(clip,'right',t,asset.duration,p.duration,p.output.fps));clip.fade=0;p.clips.push(right);
 }
 return targets.length;
}

export function allFbxAtPlayhead(p:Project,time:number,command:'Q'|'W'|'G'){
 const ids=p.clips.filter(c=>!p.lockedMembers?.[c.member]&&p.assets.some(a=>a.id===c.asset&&a.kind==='fbx')).map(c=>c.id);
 if(!ids.length)return 0;return editAtPlayhead(p,ids,-1,time,command);
}

/** Close only the removed intervals on each affected unlocked FBX track. */
export function rippleDeleteClips(p:Project,ids:string[]){
 const isFbx=(c:Clip)=>p.assets.some(a=>a.id===c.asset&&a.kind==='fbx');
 const removed=p.clips.filter(c=>ids.includes(c.id)&&!p.lockedMembers?.[c.member]&&isFbx(c));if(!removed.length)return 0;
 const removedIds=new Set(removed.map(c=>c.id));
 const next=p.clips.filter(c=>!removedIds.has(c.id)).map(c=>{
  if(p.lockedMembers?.[c.member]||!isFbx(c))return c;
  const shift=removed.filter(r=>r.member===c.member&&r.start+r.duration<=c.start+epsilon).reduce((n,r)=>n+r.duration,0);
  return {...c,start:Math.max(0,c.start-shift)};
 });
 for(let i=0;i<next.length;i++)for(let j=i+1;j<next.length;j++)if(overlaps(next[i],next[j]))throw Error('다른 클립과 겹쳐 잔물결 삭제할 수 없습니다.');
 p.clips=next;return removed.length;
}

/** Remove the bounded empty interval under the pointer on this member's track. */
export function rippleDeleteGap(p:Project,member:number,time:number){
 if(p.lockedMembers?.[member]||!Number.isFinite(time)||time<0||time>=p.duration)return 0;
 const track=p.clips.filter(c=>c.member===member).sort((a,b)=>a.start-b.start);
 if(track.some(c=>time>=c.start-epsilon&&time<c.start+c.duration-epsilon))return 0;
 const next=track.find(c=>c.start>time);if(!next)return 0;
 const start=Math.max(0,...track.filter(c=>c.start+c.duration<=time+epsilon).map(c=>c.start+c.duration)),gap=next.start-start;
 if(gap<epsilon)return 0;
 const shifted=p.clips.map(c=>c.member===member&&c.start>=next.start-epsilon&&p.assets.some(a=>a.id===c.asset&&a.kind==='fbx')?{...c,start:c.start-gap}:c);
 if(!shifted.some((c,i)=>c.start!==p.clips[i].start))return 0;
 for(let i=0;i<shifted.length;i++)for(let j=i+1;j<shifted.length;j++)if(overlaps(shifted[i],shifted[j]))throw Error('다른 클립과 겹쳐 공백을 삭제할 수 없습니다.');
 p.clips=shifted;return gap;
}

/** Magnetic snapping uses screen pixels so its reach stays predictable at any zoom. */
export function magneticDelta(p:Project,ids:string[],anchors:number[],delta:number,playhead:number,pixelsPerSecond:number){
 const targets=[playhead,0,p.duration,...p.clips.filter(c=>!ids.includes(c.id)).flatMap(c=>[c.start,c.start+c.duration])];
 let correction=Infinity,line:number|undefined;
 for(const anchor of anchors)for(const target of targets){const distance=target-(anchor+delta);if(Math.abs(distance)*pixelsPerSecond<=8&&Math.abs(distance)<Math.abs(correction)){correction=distance;line=target;}}
 return {delta:line===undefined?delta:delta+correction,line};
}
/** Apply the same edge delta to all selected clips, clamped by the tightest constraint. */
export function trimClipsTogether(p:Project,ids:string[],edge:'left'|'right',requested:number){
 const clips=p.clips.filter(c=>ids.includes(c.id)&&!p.lockedMembers?.[c.member]);
 let delta=requested;
 for(const clip of clips){const copy=structuredClone(p),before=edge==='left'?clip.start:clip.start+clip.duration;trimWithoutOverlap(copy,clip.id,edge,before+requested);const result=copy.clips.find(c=>c.id===clip.id)!;const allowed=(edge==='left'?result.start:result.start+result.duration)-before;delta=requested>=0?Math.min(delta,allowed):Math.max(delta,allowed);}
 const baseline=structuredClone(p);
 for(const clip of clips){const source=baseline.clips.find(c=>c.id===clip.id)!,copy=structuredClone(baseline);trimWithoutOverlap(copy,clip.id,edge,(edge==='left'?source.start:source.start+source.duration)+delta);Object.assign(clip,copy.clips.find(c=>c.id===clip.id)!);}
 return clips.length?delta:0;
}
