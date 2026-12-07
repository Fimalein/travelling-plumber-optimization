// Vol.27: covering lower bounds and one-query upper bounds.
export function search(instance,paths,budgets=[0,10,50,200,1000],variant="both"){
 const mode="quotient",strongL=variant==="lower"||variant==="both",strongU=variant==="upper"||variant==="both";
 const {low,high,h,p}=instance,edges=low.map((_,i)=>i).filter(i=>high[i]>low[i]),k=edges.length;
 if(k>15||paths.length>30)throw Error("small-instance implementation");
 const M=1<<k,mask=M-1,b=edges.map(i=>high[i]-low[i]),cost=edges.map(i=>h[i]),prob=edges.map(i=>p[i]),bits=paths.map(path=>edges.reduce((v,e,j)=>v|(path.includes(e)?1<<j:0),0)),base=paths.map(path=>path.reduce((v,e)=>v+low[e],0));
 const w=new Float64Array(M),sum=new Float64Array(M),size=new Uint8Array(M),cheap=new Float64Array(M);cheap[0]=Infinity;
 for(let u=1;u<M;u++){const bit=u&-u,j=31-Math.clz32(bit),v=u^bit;w[u]=w[v]+b[j];sum[u]=sum[v]+cost[j];size[u]=size[v]+1;cheap[u]=Math.min(cheap[v],cost[j])}
 const memo=new Map();let expansions=0,actions=0,backups=0;
 function canon(ids,c,u,z){
  if(mode==="quotient"){
   const D=(i,j)=>c[i]-c[j]+w[bits[ids[i]]&~bits[ids[j]]&u];
   const keep=ids.map((_,i)=>i).filter(i=>!ids.some((id,j)=>i!==j&&D(j,i)<=0&&(D(i,j)>0||id<ids[i])));
   ids=keep.map(i=>ids[i]);c=keep.map(i=>c[i]);
   let union=0,inter=mask;for(const id of ids){union|=bits[id];inter&=bits[id]}
   u&=union&~inter;const shift=c[0];c=c.map(x=>x-shift);
  }
  const terminal=ids.some((id,i)=>ids.every((jd,j)=>c[i]-c[j]+w[bits[id]&~bits[jd]&u]<=0));
  return {ids,c,u,z,terminal,key:mode==="sparse"?u+","+z:ids.join(".")+"|"+u+"|"+c.join(".")};
 }
 // Fractional relaxation of each necessary certificate inequality, then
 // max over rivals, min over the possible certified winner.
 const order=b.map((_,i)=>i).sort((i,j)=>cost[i]*b[j]-cost[j]*b[i]||i-j);
 const coverCache=new Map();
 function cover(u,d){
  if(d<=0)return 0;
  if(w[u]<d)return Infinity;
  const key=u+":"+d;if(coverCache.has(key))return coverCache.get(key);
  let h=0;
  for(const j of order)if(u&(1<<j)){
   if(d<=b[j]){h+=cost[j]*d/b[j];break}
   h+=cost[j];d-=b[j];
  }
  coverCache.set(key,h);return h;
 }
 function lower(s){
  if(s.terminal)return 0;
  let ans=Infinity;
  for(let i=0;i<s.ids.length;i++){
   let z=0;const x=bits[s.ids[i]];
   for(let j=0;j<s.ids.length;j++)if(i!==j){
    const y=bits[s.ids[j]],d=s.c[i]-s.c[j]+w[x&~y&s.u];
    z=Math.max(z,cover((x^y)&s.u,d));
   }
   ans=Math.min(ans,z);
  }
  // Integer query costs on the benchmark; round safely upward.
  return Math.max(cheap[s.u],Math.ceil(ans-1e-10));
 }
 function leaf(s){
  if(s.terminal)return {upper:0,j:null};
  let upper=sum[s.u],j=null;
  if(strongU)for(let v=s.u;v;v&=v-1){
   const e=31-Math.clz32(v&-v),a=child(s,e,false),b=child(s,e,true);
   const q=cost[e]+(1-prob[e])*(a.terminal?0:sum[a.u])+prob[e]*(b.terminal?0:sum[b.u]);
   if(q<upper||j===null&&q===upper){upper=q;j=e}
  }
  return {upper,j};
 }
 function intern(s){
  if(memo.has(s.key))return memo.get(s.key);
  const f=leaf(s);const n={...s,L:strongL?lower(s):s.terminal?0:cheap[s.u],U:f.upper,fallback:f.j,arcs:null,parents:new Set(),lo:null,hi:null};
  if(!Number.isFinite(n.L)||n.L>n.U)throw Error("invalid leaf");
  memo.set(s.key,n);return n;
 }
 function child(s,j,high){
  const bit=1<<j;return canon(s.ids,s.c.map((x,i)=>x+(high&&(bits[s.ids[i]]&bit)?b[j]:0)),s.u^bit,s.z|(high?bit:0));
 }
 function q(a,field){return cost[a.j]+(1-prob[a.j])*a.a[field]+prob[a.j]*a.b[field]}
 function backup(n){
  if(!n.arcs)return false;
  let L=Infinity,U=Infinity,lo=null,hi=null;
  for(const a of n.arcs){const l=q(a,"L"),u=q(a,"U");if(l<L){L=l;lo=a}if(u<U){U=u;hi=a}}
  L=Math.max(L,n.L);if(U>n.U+1e-10||L>U+1e-10)throw Error("nonmonotone backup");
  const changed=L!==n.L||U!==n.U;n.L=L;n.U=U;n.lo=lo;n.hi=hi;backups++;return changed;
 }
 function propagate(n){
  const buckets=Array.from({length:k+1},()=>new Set());buckets[size[n.u]].add(n);
  for(let i=0;i<=k;i++)for(const s of buckets[i])if(backup(s))for(const parent of s.parents)buckets[size[parent.u]].add(parent);
 }
 function expand(n){
  if(n.terminal||n.arcs)throw Error("bad expansion");
  n.arcs=[];
  for(let v=n.u;v;v&=v-1){
   const j=31-Math.clz32(v&-v),a=intern(child(n,j,false)),b=intern(child(n,j,true));
   n.arcs.push({j,a,b});a.parents.add(n);b.parents.add(n);actions++;
  }
  expansions++;propagate(n);
 }
 const initStart=Date.now();const root=intern(canon(paths.map((_,i)=>i),base,mask,0));const initMs=Date.now()-initStart;
 function frontier(){
  let s=root;
  while(s.arcs){
   const a=s.lo,ga=(1-prob[a.j])*(a.a.U-a.a.L),gb=prob[a.j]*(a.b.U-a.b.L);
   s=ga>=gb?a.a:a.b;
   if(s.U-s.L<=0)throw Error("zero gap selected");
  }
  return s;
 }
 // Evaluate the fixed extracted upper policy with an independent full-support recursion.
 // At a missing/unexpanded node, query cheapest remaining edge; stop at any certificate.
 function evaluate(){
  const cache=new Map();
  function go(s){
   if(s.terminal)return 0;
   if(cache.has(s.key))return cache.get(s.key);
   const node=memo.get(s.key);let j=node?.hi?.j??node?.fallback??undefined;
   if(j===undefined){let min=Infinity;for(let v=s.u;v;v&=v-1){const i=31-Math.clz32(v&-v);if(cost[i]<min){min=cost[i];j=i}}}
   if(j===undefined||!(s.u&(1<<j)))throw Error("invalid policy");
   const ans=cost[j]+(1-prob[j])*go(child(s,j,false))+prob[j]*go(child(s,j,true));cache.set(s.key,ans);return ans;
  }
  return {value:go(root),auditStates:cache.size};
 }
 const rows=[];let lastL=0,lastU=Infinity,searchMs=0;
 for(const budget of budgets){
  const t=Date.now();
  while(expansions<budget&&root.U-root.L>1e-10)expand(frontier());
  searchMs+=Date.now()-t;
  if(root.L<lastL-1e-10||root.U>lastU+1e-10)throw Error("root monotonicity");
  lastL=root.L;lastU=root.U;
  const audit=evaluate();if(audit.value>root.U+1e-9)throw Error("policy above upper");
  rows.push({budget,expansions,states:memo.size,actions,backups,lower:root.L,upper:root.U,policy:audit.value,auditStates:audit.auditStates,searchMs,initMs,coverEntries:coverCache.size,certified:root.U-root.L<=1e-10});
 }
 return rows;
}

export function benchmark(input,extra){
 const cases=[...input.out.map(x=>({group:"vol23",case:x.case,instance:x,reference:x.optimal})),...extra.map(x=>({group:"vol24",case:x.case,instance:x.instance,reference:x.quotient.value}))];
 return cases.map(r=>{const result={group:r.group,case:r.case,k:r.instance.low.filter((x,i)=>x<r.instance.high[i]).length,reference:r.reference};
 for(const variant of ["base","lower","upper","both"]){result[variant]=search(r.instance,input.paths,undefined,variant);for(const x of result[variant])if(x.lower>r.reference+1e-9||x.upper<r.reference-1e-9||x.policy<r.reference-1e-9||x.expansions>x.budget||x.certified&&Math.abs(x.policy-r.reference)>1e-9)throw Error("reference mismatch "+r.group+r.case+variant)}
 return result;});
}
