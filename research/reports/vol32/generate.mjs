// Vol.32: held-out instance generator. New seed; never used by Vol.19-31.
// T3 repeats the Vol.23 distribution (3 intermediate courses, 12 edges, 6 paths).
// T4 is a topology shift (4 intermediate courses, 20 edges, 24 paths).
// Run: node generate.mjs > instances.json
import {solve} from "../vol24/quotient.mjs";
export const SEED=20261223;
export function topology(n){
 const mids=["A","B","C","D"].slice(0,n),edges=[];
 for(const a of ["S",...mids])for(const b of [...mids,"F"])if(a!==b&&!(a==="S"&&b==="F"))edges.push(a+">"+b);
 const paths=[];
 (function perm(rest,seq){
  if(!rest.length){const names=["S",...seq,"F"];paths.push(names.slice(1).map((b,i)=>edges.indexOf(names[i]+">"+b)));return}
  for(const x of rest)perm(rest.filter(y=>y!==x),[...seq,x]);
 })(mids,[]);
 return {edges,paths};
}
export const DESIGN=[{topology:"T3",n:3,ks:[6,8,10,12],each:12},{topology:"T4",n:4,ks:[8,10,12,14],each:8}];
export function generate(){
 let z=SEED;const rnd=()=>{z=(Math.imul(1664525,z)+1013904223)>>>0;return z/4294967296},pick=a=>a[Math.floor(rnd()*a.length)];
 const topologies={},cases=[];
 for(const d of DESIGN){
  const t=topology(d.n);topologies[d.topology]=t;
  for(const k of d.ks)for(let i=0;i<d.each;i++){
   const low=t.edges.map(()=>1+Math.floor(rnd()*9)),high=low.slice(),h=t.edges.map(()=>pick([1,3,9])),p=t.edges.map(()=>pick([.25,.5,.75]));
   const order=t.edges.map((_,e)=>e);for(let j=order.length-1;j>0;j--){const a=Math.floor(rnd()*(j+1));[order[a],order[j]]=[order[j],order[a]]}
   for(const e of order.slice(0,k))high[e]+=pick([2,4,6,8]);
   const instance={low,high,h,p},q=solve(instance,t.paths,"quotient");
   // Independent check of the reference by the unreduced sparse recursion where affordable.
   let sparse=null;if(k<=12){sparse=solve(instance,t.paths,"sparse").value;if(Math.abs(sparse-q.value)>1e-9)throw Error("reference mismatch")}
   cases.push({id:d.topology+"-k"+k+"-"+i,topology:d.topology,k,instance,reference:q.value,referenceStates:q.states,sparseChecked:sparse!==null});
  }
 }
 return {seed:SEED,topologies,cases};
}
if(import.meta.url==="file://"+process.argv[1])console.log(JSON.stringify(generate()));
