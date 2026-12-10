import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {poseSamples} from '../src/poseSampling.ts';
import {StudioEngine} from '../src/engine.ts';
import {resources} from '../src/assets.ts';
import {useStudio} from '../src/store.ts';
import {initialProject} from '../src/model.ts';
test('FBX repeated paused evaluation keeps the animated pose, including fades and gaps',()=>{
 const root=new T.Group(),hips=new T.Bone(),arm=new T.Bone();hips.name='Hips';arm.name='LeftArm';arm.position.y=1;hips.add(arm);root.add(hips);root.add(new T.Mesh(new T.BoxGeometry(.3,1.8,.3),new T.MeshStandardMaterial()));
 const end=new T.Quaternion().setFromEuler(new T.Euler(0,0,1));const clip=new T.AnimationClip('pose',2,[new T.QuaternionKeyframeTrack('LeftArm.quaternion',[0,2],[0,0,0,1,...end.toArray()])]);
 const id='pose-regression';resources.set(id,{info:{id,name:id,kind:'fbx',duration:2},object:root,clip,file:new File([],id+'.fbx')});
 const p=initialProject();p.baseRig=id;p.assets=[resources.get(id)!.info];p.clips=[{id:'pose',member:0,asset:id,start:1,duration:2,offset:0,speed:1,loop:false,fade:.5}];useStudio.setState({project:p});
 const engine=Object.create(StudioEngine.prototype) as StudioEngine;Object.assign(engine,{scene:new T.Scene(),stageRoot:new T.Group(),actors:[],lastBase:'',grid:new T.GridHelper(),renderer:{render:(scene:T.Scene)=>scene.updateMatrixWorld(true)}});
 try{const angle=()=>engine.actors[0].bones.get('leftarm')!.quaternion.angleTo(new T.Quaternion());engine.evaluate(2);const animated=angle();assert.ok(animated>.4);for(let i=0;i<10;i++){engine.evaluate(2);assert.ok(Math.abs(angle()-animated)<1e-6);}engine.evaluate(1.1);assert.ok(Math.abs(angle()-.05)<1e-5);engine.evaluate(4);assert.ok(angle()>.99);engine.evaluate(2);assert.ok(Math.abs(angle()-animated)<1e-6);}finally{engine.clearActors();resources.delete(id);}
});
test('pose samples hold nearest clip without mixing in the rest pose',()=>{const c={id:'a',member:0,asset:'a',start:1,duration:2,offset:0,speed:1,loop:false,fade:.5};assert.equal(poseSamples([c],0,1)[0].weight,1);assert.equal(poseSamples([c],0,1.1)[0].weight,1);assert.ok(poseSamples([c],0,4)[0].time<3);assert.equal(poseSamples([c],0,0)[0].time,1);assert.equal(poseSamples([c],1,2).length,0);});
