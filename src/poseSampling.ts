import {clipWeight,type Clip} from './model.ts';
export function poseSamples(clips:Clip[],member:number,time:number){
 const track=clips.filter(c=>c.member===member).sort((a,b)=>a.start-b.start);
 const active=track.filter(c=>time>=c.start&&time<c.start+c.duration);
 if(active.length){const total=active.reduce((n,c)=>n+clipWeight(c,time),0);return active.map(clip=>({clip,time,weight:total>0?clipWeight(clip,time)/total:1/active.length}));}
 const previous=track.filter(c=>c.start+c.duration<=time).sort((a,b)=>(b.start+b.duration)-(a.start+a.duration))[0];
 const clip=previous??track[0];if(!clip)return [];
 return [{clip,time:previous?Math.max(clip.start,clip.start+clip.duration-1e-7):clip.start,weight:1}];
}
