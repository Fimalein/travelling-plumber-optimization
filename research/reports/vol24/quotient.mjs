// Vol.24: exact dominance and quotient-state Bellman recursion for binary costs.
export function solve(instance,paths,mode="quotient"){
 const {low,high,h,p}=instance,edges=low.map((v,e)=>e).filter(e=>high[e]>low[e]),k=edges.length;
 if(k>24||paths.length>30)throw Error("bitmask limit");
 const widths=edges.map(e=>high[e]-low[e]),mask=2**k-1;
 const bits=paths.map(path=>edges.reduce((m,e,j)=>m|(path.includes(e)?1<<j:0),0));
 const base=paths.map(path=>path.reduce((s,e)=>s+low[e],0));
 const memo=new Map(),stats={calls:0,hits:0,states:0,terminal:0,dominated:0,irrelevant:0,actions:0};
 function maxDiff(i,j,ci,cj,u){
  let val=ci-cj,bs=bits[i]&~bits[j]&u;
  while(bs){const b=bs&-bs;val+=widths[31-Math.clz32(b)];bs^=b;}
  return val;
 }
 function rec(ids,cost,u,observedHigh=0){
  stats.calls++;
  if(mode==="quotient"){
   const keep=ids.map((id,i)=>i).filter(i=>!ids.some((id,j)=>i!==j&&maxDiff(id,ids[i],cost[j],cost[i],u)<=0&&(maxDiff(ids[i],id,cost[i],cost[j],u)>0||id<ids[i])));
   stats.dominated+=ids.length-keep.length;
   ids=keep.map(i=>ids[i]);cost=keep.map(i=>cost[i]);
  }
  if(mode!=="sparse"){
   let union=0,intersection=mask;
   for(const id of ids){union|=bits[id];intersection&=bits[id];}
   const relevant=union&~intersection;
   let removed=u&~relevant;
   while(removed){stats.irrelevant++;removed&=removed-1;}
   u&=relevant;
   const shift=cost[0];cost=cost.map(x=>x-shift);
  }
  const key=mode==="sparse"?u+","+observedHigh:ids.join(".")+"|"+u+"|"+cost.join(".");
  if(memo.has(key)){stats.hits++;return memo.get(key);}
  stats.states++;
  const terminal=ids.some((id,i)=>ids.every((jd,j)=>maxDiff(id,jd,cost[i],cost[j],u)<=0));
  if(terminal){stats.terminal++;memo.set(key,0);return 0;}
  if(!u)throw Error("nonterminal without unknown edges");
  let best=Infinity;
  for(let v=u;v;v&=v-1){
   const b=v&-v,j=31-Math.clz32(b),e=edges[j],next=u^b;
   stats.actions++;
   const a=rec(ids,cost,next,observedHigh);
   const c=rec(ids,cost.map((x,i)=>x+((bits[ids[i]]&b)?widths[j]:0)),next,observedHigh|b);
   best=Math.min(best,h[e]+(1-p[e])*a+p[e]*c);
  }
  memo.set(key,best);return best;
 }
 const t=Date.now(),value=rec(paths.map((_,i)=>i),base,mask);
 return {value,k,fullStates:3**k,...stats,elapsedMs:Date.now()-t};
}
export function benchmark(input){
 return input.out.map(r=>{
  const sparse=solve(r,input.paths,"sparse"),common=solve(r,input.paths,"common"),quotient=solve(r,input.paths,"quotient");
  if([sparse,common,quotient].some(x=>Math.abs(x.value-r.optimal)>1e-9))throw Error("Vol23 mismatch: "+r.case);
  return {case:r.case,k:r.k,reference:r.optimal,sparse,common,quotient};
 });
}
