import {useEffect,useState} from 'react';
import {useStudio} from './store';
import {quickFormation} from './spatial';
export function QuickFormation(){
 const p=useStudio(s=>s.project),selected=useStudio(s=>s.selected),time=useStudio(s=>s.time),recording=useStudio(s=>s.recording),playing=useStudio(s=>s.playing);
 const [swapping,setSwapping]=useState(false),[first,setFirst]=useState<number|null>(null);
 useEffect(()=>{setFirst(null);},[time,swapping]);
 const locked=recording||playing;
 const apply=(action:'swap'|'center'|'mirror'|'cycle',member=selected,other=0)=>{useStudio.getState().edit(d=>quickFormation(d,time,action,member,other));useStudio.setState({keyframesVisible:true});};
 return <div className="quick-formation"><div className="member-strip">{p.members.map((m,i)=><button key={i} disabled={locked} aria-label={m.name+(swapping?' 자리 교환':' 선택')} aria-pressed={swapping?first===i:selected===i} className={'member-chip '+((swapping?first===i:selected===i)?'selected':'')} onClick={()=>{if(swapping){if(first===null)setFirst(i);else if(first===i)setFirst(null);else{apply('swap',first,i);setFirst(null);}}else useStudio.setState({selected:i,clip:null,clips:[],selectionTarget:'member',selectedKey:null});}}><i style={{background:m.color}}/>{m.name}{swapping&&first===i&&<span>교환 대상 선택 →</span>}</button>)}</div><div className="quick-formation-actions"><button disabled={locked} aria-pressed={swapping} className={swapping?'active':''} onClick={()=>setSwapping(!swapping)}>⇄ 자리 교환 {swapping?'켜짐':''}</button><button disabled={locked} onClick={()=>{apply('center');setFirst(null);}}>◎ {p.members[selected].name} 센터로</button><button disabled={locked} onClick={()=>{apply('mirror');setFirst(null);}}>↔ 좌우 반전</button><button disabled={locked} onClick={()=>{apply('cycle');setFirst(null);}}>↻ 한 칸 순환</button><span role="status">{swapping?(first===null?'교환할 이름 두 개를 차례로 클릭':p.members[first].name+'와 바꿀 이름을 클릭'):'이름 선택 후 센터로 · 현재 '+time.toFixed(2)+'초 대형에 즉시 저장 · Ctrl Z 취소'}</span></div></div>;
}
