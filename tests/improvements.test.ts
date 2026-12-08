import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initialProject,formationNames,preset,positionsAt,validateProject} from '../src/model.ts';
import {putFormation,putMemberPosition} from '../src/spatial.ts';
import {prepareProject} from '../src/project.ts';
import {addCamera,removeCamera} from '../src/cameras.ts';
import {cutAt,validateCuts} from '../src/cameraEdit.ts';
import {toBlender,fromBlender,rotationToBlender,rotationFromBlender} from '../src/coordinates.ts';
test('startup is empty and all sixteen formations have five distinct floor positions',()=>{const p=initialProject();assert.equal(p.clips.length,0);assert.equal(p.assets.length,0);assert.equal(p.formations.length,1);assert.equal(formationNames.length,16);for(const name of formationNames){const slots=preset(name);assert.equal(new Set(slots.map(v=>JSON.stringify(v))).size,5);assert.ok(slots.every(v=>v[1]===0));}});
test('member slot swaps preserve individual offset keys while the formation changes',()=>{const p=initialProject();const base=positionsAt(p,0)[0];putMemberPosition(p,0,0,[base[0]+1,base[1]+2,base[2]+3]);const keys=structuredClone(p.memberPositionKeys);putFormation(p,'Straight Line',4,2,false,[2,1,0,3,4]);assert.deepEqual(p.memberPositionKeys,keys);assert.deepEqual(positionsAt(p,6)[0],[1,2,3]);assert.deepEqual(positionsAt(p,6)[2],[-3,0,0]);});
test('Blender XY floor and Z height roundtrip; Z rotation becomes renderer Y rotation',()=>{assert.deepEqual(fromBlender([1,2,3]),[1,3,-2]);assert.deepEqual(toBlender(fromBlender([1,2,3])),[1,2,3]);assert.ok(Math.abs(rotationFromBlender([0,0,360])[1]-360)<1e-6);assert.ok(Math.abs(rotationToBlender([0,360,0])[2]-360)<1e-6);const rotation=rotationFromBlender([0,0,90]);assert.ok(Math.abs(rotation[1]-90)<1e-6);const roundtrip=rotationToBlender(rotation);assert.ok(Math.abs(roundtrip[2]-90)<1e-6);});
test('camera edit repeats cameras, cuts at boundaries, roundtrips and cleans deleted cameras',()=>{const p=prepareProject(initialProject()),a=p.sceneCameras![0].id,b=addCamera(p);const cuts=[{id:'1',camera:a,start:2,end:4},{id:'2',camera:b,start:10,end:13},{id:'3',camera:a,start:5,end:6}];validateCuts(p,cuts);assert.deepEqual(cutAt(cuts,1),{camera:a,time:3});assert.deepEqual(cutAt(cuts,2),{camera:b,time:10});assert.deepEqual(cutAt(cuts,5),{camera:a,time:5});p.cameraCuts=cuts;assert.deepEqual(validateProject(JSON.parse(JSON.stringify(p))).cameraCuts,cuts);assert.throws(()=>validateCuts(p,[{...cuts[0],end:1}]));assert.throws(()=>validateProject({...p,cameraCuts:[{...cuts[0],camera:'missing'}]}));removeCamera(p,b);assert.equal(p.cameraCuts.length,2);});

test('quick swaps, center, mirror and cycle preserve member identities and personal animation',async()=>{
 const {quickFormation}=await import('../src/spatial.ts');const p=initialProject();p.memberPositionKeys=[{id:'own',member:0,time:0,position:[1,0,0],ease:'linear'}];const members=structuredClone(p.members),keys=structuredClone(p.memberPositionKeys),original=structuredClone(p.formations[0].positions);
 quickFormation(p,0,'swap',0,2);assert.deepEqual(p.formations[0].positions[0],original[2]);assert.deepEqual(p.formations[0].positions[2],original[0]);assert.deepEqual(p.members,members);assert.deepEqual(p.memberPositionKeys,keys);
 quickFormation(p,4,'center',4);assert.equal(p.formations.find(k=>k.time===4)!.positions[4][0],0);assert.deepEqual(p.formations.find(k=>k.time===0)!.positions[0],original[2]);
 const before=structuredClone(p.formations.find(k=>k.time===4)!.positions);quickFormation(p,4,'mirror');quickFormation(p,4,'mirror');assert.deepEqual(p.formations.find(k=>k.time===4)!.positions,before);
 for(let i=0;i<5;i++)quickFormation(p,4,'cycle');assert.deepEqual(p.formations.find(k=>k.time===4)!.positions,before);assert.deepEqual(p.memberPositionKeys,keys);
});
