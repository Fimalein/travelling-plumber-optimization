// Vol.25: exact-tail rollout and admissible finite-depth lower bounds.
export function study(instance,paths,depths=[0,1,2,3]){
 const {low,high,h,p}=instance,edges=low.map((_,e)=>e).filter(e=>high[e]>low[e]),k=edges.length,M=1<<k,mask=M-1;
 if(k>15)throw Error("small-instance implementation only");
 const b=edges.map(e=>high[e]-low[e]),cost=edges.map(e=>h[e]),prob=edges.map(e=>p[e]);
 const bits=paths.map(path=>edges.reduce((v,e,j)=>v|(path.includes(e)?1<<j:0),0)),base=paths.map(path=>path.reduce((v,e)=>v+low[e],0));
 const width=new Float64Array(M);
 for(let s=1;s<M;s++){const bit=s&-s;width[s]=width[s^bit]+b[31-Math.clz32(bit)]}
 const key=(u,z)=>u+M*z;
 const regretMemo=new Map(),greedyMemo=new Map(),upper=depths.map(()=>new Map()),lower=depths.map(()=>new Map());
 const counter={regret:0,greedy:0,upper:depths.map(()=>0),lower:depths.map(()=>0),actions:depths.map(()=>0),pruned:depths.map(()=>0)};
 function R(u,z){
  const s=key(u,z);if(regretMemo.has(s))return regretMemo.get(s);
  const c=base.map((v,i)=>v+width[bits[i]&z]);let r=Infinity;
  for(let i=0;i<bits.length;i++){let m=0;for(let j=0;j<bits.length;j++)m=Math.max(m,c[i]-c[j]+width[bits[i]&~bits[j]&u]);r=Math.min(r,m)}
  regretMemo.set(s,r);counter.regret++;return r;
 }
 function greedy(u,z){
  const s=key(u,z);if(greedyMemo.has(s))return greedyMemo.get(s);
  let best=-1,score=-Infinity;const r=R(u,z);
  for(let v=u;v;v&=v-1){const bit=v&-v,j=31-Math.clz32(bit),n=u^bit,sc=(r-(1-prob[j])*R(n,z)-prob[j]*R(n,z|bit))/cost[j];if(sc>score+1e-12){score=sc;best=j}}
  greedyMemo.set(s,best);counter.greedy++;return best;
 }
 function q(fn,u,z,j,d){const bit=1<<j,n=u^bit;return cost[j]+(1-prob[j])*fn(n,z,d)+prob[j]*fn(n,z|bit,d)}
 function LB(u,z,d){
  if(R(u,z)===0)return 0;
  const s=key(u,z),mem=lower[d];if(mem.has(s))return mem.get(s);
  counter.lower[d]++;
  let val=Infinity;
  for(let v=u;v;v&=v-1){const j=31-Math.clz32(v&-v);val=Math.min(val,d===0?cost[j]:q(LB,u,z,j,d-1))}
  mem.set(s,val);return val;
 }
 function UB(u,z,d){
  if(R(u,z)===0)return {value:0,action:-1};
  const s=key(u,z),mem=upper[d];if(mem.has(s))return mem.get(s);
  counter.upper[d]++;
  const j0=greedy(u,z);if(j0<0)throw Error("no action");
  const child=(a,b,c)=>UB(a,b,c).value;
  let action=j0,val=q(child,u,z,j0,Math.max(0,d-1));
  if(d>0)for(let v=u;v;v&=v-1){
   const j=31-Math.clz32(v&-v);if(j===j0)continue;
   if(q(LB,u,z,j,d-1)>=val){counter.pruned[d]++;continue}
   counter.actions[d]++;const a=q(child,u,z,j,d-1);
   if(a<val){action=j;val=a}
  }
  const result={value:val,action};mem.set(s,result);return result;
 }
 const results=[];
 // Independent caches per depth: otherwise deeper methods unfairly inherit earlier work.
 for(const d of depths){
  regretMemo.clear();greedyMemo.clear();upper.forEach(m=>m.clear());lower.forEach(m=>m.clear());
  counter.regret=counter.greedy=0;counter.upper.fill(0);counter.lower.fill(0);counter.actions.fill(0);counter.pruned.fill(0);
  const start=Date.now(),u0=UB(mask,0,d).value,l0=LB(mask,0,d);
  const rootStats={regret:counter.regret,greedy:counter.greedy,upper:counter.upper.reduce((a,b)=>a+b,0),lower:counter.lower.reduce((a,b)=>a+b,0),actions:counter.actions.reduce((a,b)=>a+b,0),pruned:counter.pruned.reduce((a,b)=>a+b,0)};
  const policyMemo=new Map();
  function actual(u,z){
   if(R(u,z)===0)return 0;
   const s=key(u,z);if(policyMemo.has(s))return policyMemo.get(s);
   const j=UB(u,z,d).action;if(j<0||!(u&(1<<j)))throw Error("bad action");
   const v=q(actual,u,z,j,0);policyMemo.set(s,v);return v;
  }
  const value=actual(mask,0);
  if(l0>value+1e-9||value>u0+1e-9)throw Error("bound mismatch");
  const elapsedMs=Date.now()-start;
  results.push({d,value,upper:u0,lower:l0,rootStats,regretStates:counter.regret,greedyStates:counter.greedy,upperEntries:counter.upper.reduce((a,b)=>a+b,0),lowerEntries:counter.lower.reduce((a,b)=>a+b,0),evaluatedAlternatives:counter.actions.reduce((a,b)=>a+b,0),prunedAlternatives:counter.pruned.reduce((a,b)=>a+b,0),policyStates:policyMemo.size,elapsedMs});
 }
 return results;
}
export function benchmark(input,extra){
 return [...input.out.map(r=>({group:"vol23",case:r.case,instance:r,reference:r.optimal})),...extra.map(r=>({group:"vol24",case:r.case,instance:r.instance,reference:r.quotient.value}))].map(r=>{
  const out=study(r.instance,input.paths);const eps=1e-9;
  if(out.some(x=>x.lower>r.reference+eps||x.value<r.reference-eps||x.upper<r.reference-eps||x.value>out[0].value+eps)||out.some((x,i)=>i&&(x.upper>out[i-1].upper+eps||x.lower<out[i-1].lower-eps)))throw Error("benchmark bound "+r.group+r.case);
  if(r.group==="vol23"&&Math.abs(out[0].value-r.instance.regret_cost)>eps)throw Error("baseline mismatch");
  return {group:r.group,case:r.case,k:r.instance.low.filter((x,i)=>x<r.instance.high[i]).length,reference:r.reference,out};
 });
}
