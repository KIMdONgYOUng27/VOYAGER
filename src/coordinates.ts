import {Euler,Quaternion} from 'three';
import type {Vec3} from './model';
// Blender X right, Y depth, Z up; renderer X right, Y up, Z forward.
export const toBlender=(v:Vec3):Vec3=>[v[0],-v[2],v[1]];
export const fromBlender=(v:Vec3):Vec3=>[v[0],v[2],-v[1]];
export const swapScale=(v:Vec3):Vec3=>[v[0],v[2],v[1]];
const unwrap=(angles:Vec3,reference:Vec3):Vec3=>angles.map((n,i)=>n+360*Math.round((reference[i]-n)/360)) as Vec3;
const basis=new Quaternion().setFromEuler(new Euler(-Math.PI/2,0,0));
export function rotationToBlender(v:Vec3,order:'XYZ'|'YXZ'='XYZ'):Vec3{
 const q=new Quaternion().setFromEuler(new Euler(v[0]*Math.PI/180,v[1]*Math.PI/180,v[2]*Math.PI/180,order));
 q.premultiply(basis.clone().invert()).multiply(basis);
 const e=new Euler().setFromQuaternion(q,'XYZ');return unwrap([e.x,e.y,e.z].map(n=>n*180/Math.PI) as Vec3,[v[0],-v[2],v[1]]);
}
export function rotationFromBlender(v:Vec3,order:'XYZ'|'YXZ'='XYZ'):Vec3{
 const q=new Quaternion().setFromEuler(new Euler(v[0]*Math.PI/180,v[1]*Math.PI/180,v[2]*Math.PI/180,'XYZ'));
 q.premultiply(basis).multiply(basis.clone().invert());
 const e=new Euler().setFromQuaternion(q,order);return unwrap([e.x,e.y,e.z].map(n=>n*180/Math.PI) as Vec3,[v[0],v[2],-v[1]]);
}
