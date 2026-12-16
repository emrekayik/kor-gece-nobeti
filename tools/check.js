import {fromSubject} from './asf.js'
import {Vector3 as V} from 'three'
for(const name of ['23_12','90_16','90_18']){
 const frames=fromSubject(name.slice(0,2))(name+'.amc')
 console.log(name,frames.length)
 const s=v=>v.toArray().map(x=>Math.round(x*100)).join(',')
 for(let i=0;i<frames.length;i+=20){
 const {p,q,root}=frames[i]
 console.log(i,s(root),s(p.head),s(new V(0,0,1).applyQuaternion(q.root)),s(p.rwrist),s(p.rtibia))
 }
}
