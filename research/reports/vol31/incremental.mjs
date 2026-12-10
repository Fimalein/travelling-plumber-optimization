// Vol.31: incremental occupancy and periodic exact directional ranking.
export function search(instance,paths,budgets=[0,1000,5000,20000],variant="local",metric="work"){
 const mode="quotient",strongL=false,strongU=false,lazyL=false,lazyU=false;
 const {low,high,h,p}=instance,edges=low.map((_,i)=>i).filter(i=>high[i]>low[i]),k=edges.length;
 if(k>15||paths.length>30)throw Error("small-instance implementation");
 const M=1<<k,mask=M-1,b=edges.map(i=>high[i]-low[i]),cost=edges.map(i=>h[i]),prob=edges.map(i=>p[i]),bits=paths.map(path=>edges.reduce((v,e,j)=>v|(path.includes(e)?1<<j:0),0)),base=paths.map(path=>path.reduce((v,e)=>v+low[e],0));
 const w=new Float64Array(M),sum=new Float64Array(M),size=new Uint8Array(M),cheap=new Float64Array(M);cheap[0]=Infinity;
 for(let u=1;u<M;u++){const bit=u&-u,j=31-Math.clz32(bit),v=u^bit;w[u]=w[v]+b[j];sum[u]=sum[v]+cost[j];size[u]=size[v]+1;cheap[u]=Math.min(cheap[v],cost[j])}
 const memo=new Map();let expansions=0,actions=0,backups=0,refineL=0,refineU=0,work=0,selectionWork=0,zeroFallback=0,derivativeSteps=0,incrementalUpdates=0;const dirty=new Set();const start=Date.now();
 function canon(ids,c,u,z){
  work+=1;
  if(mode==="quotient"){
   const D=(i,j)=>{work++;return c[i]-c[j]+w[bits[ids[i]]&~bits[ids[j]]&u]};
   const keep=ids.map((_,i)=>i).filter(i=>!ids.some((id,j)=>i!==j&&D(j,i)<=0&&(D(i,j)>0||id<ids[i])));
   ids=keep.map(i=>ids[i]);c=keep.map(i=>c[i]);
   let union=0,inter=mask;for(const id of ids){union|=bits[id];inter&=bits[id]}
   u&=union&~inter;const shift=c[0];c=c.map(x=>x-shift);
  }
  const terminal=ids.some((id,i)=>ids.every((jd,j)=>{work++;return c[i]-c[j]+w[bits[id]&~bits[jd]&u]<=0}));
  return {ids,c,u,z,terminal,key:mode==="sparse"?u+","+z:ids.join(".")+"|"+u+"|"+c.join(".")};
 }
 // Fractional relaxation of each necessary certificate inequality, then
 // max over rivals, min over the possible certified winner.
 const order=b.map((_,i)=>i).sort((i,j)=>cost[i]*b[j]-cost[j]*b[i]||i-j);
 const coverCache=new Map();
 function cover(u,d){
  work++;
  if(d<=0)return 0;
  if(w[u]<d)return Infinity;
  const key=u+":"+d;if(coverCache.has(key))return coverCache.get(key);
  let h=0;
  for(const j of order){work++;if(u&(1<<j)){
   if(d<=b[j]){h+=cost[j]*d/b[j];break}
   h+=cost[j];d-=b[j];
  }}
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
 function leaf(s,enable=strongU){
  if(s.terminal)return {upper:0,j:null};
  let upper=sum[s.u],j=null;
  if(enable)for(let v=s.u;v;v&=v-1){
   const e=31-Math.clz32(v&-v),a=child(s,e,false),b=child(s,e,true);
   const q=cost[e]+(1-prob[e])*(a.terminal?0:sum[a.u])+prob[e]*(b.terminal?0:sum[b.u]);
   if(q<upper||j===null&&q===upper){upper=q;j=e}
  }
  return {upper,j};
 }
 function intern(s){
  if(memo.has(s.key))return memo.get(s.key);
  const f=leaf(s);const n={...s,L:strongL?lower(s):s.terminal?0:cheap[s.u],U:f.upper,fallback:f.j,doneL:strongL,doneU:strongU,arcs:null,parents:new Set(),lo:null,hi:null};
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
  for(const a of n.arcs){work++;const l=q(a,"L"),u=q(a,"U");if(l<L){L=l;lo=a}if(u<U){U=u;hi=a}}
  L=Math.max(L,n.L);if(U>n.U+1e-10||L>U+1e-10)throw Error("nonmonotone backup");
  const changed=L!==n.L||U!==n.U;if(n.lo!==lo||n.hi!==hi)dirty.add(n);n.L=L;n.U=U;n.lo=lo;n.hi=hi;backups++;return changed;
 }
 function propagate(n,leafChanged=false){
  const buckets=Array.from({length:k+1},()=>new Set());if(leafChanged){for(const p of n.parents)buckets[size[p.u]].add(p)}else buckets[size[n.u]].add(n);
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
   work++;const a=s.lo,ga=(1-prob[a.j])*(a.a.U-a.a.L),gb=prob[a.j]*(a.b.U-a.b.L);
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
 // Maintain exact selected-policy flow. All arcs descend in residual size.
 // Dirty nodes are newly expanded or have changed selected actions.
 const flows={L:{m:new Map([[root,1]]),sent:new Map()},U:{m:new Map([[root,1]]),sent:new Map()}};
 dirty.add(root);
 function incrementalMass(field){
  const {m,sent}=flows[field],layers=Array.from({length:k+1},()=>new Set());
  for(const n of dirty){work++;layers[size[n.u]].add(n)}
  function add(t,delta){
   if(delta===0)return;
   const v=(m.get(t)||0)+delta;
   if(v<0)throw Error("negative mass");
   if(v===0)m.delete(t);else m.set(t,v);
   layers[size[t.u]].add(t);work++;
  }
  for(let i=k;i>=0;i--)for(const n of layers[i]){
   work++;incrementalUpdates++;
   const old=sent.get(n)||[],v=m.get(n)||0,a=n.arcs?(field==="L"?n.lo:n.hi):null;
   const next=a&&v?[[a.a,v*(1-prob[a.j])],[a.b,v*prob[a.j]]]:[];
   const diff=new Map();
   for(const [t,x] of old)diff.set(t,(diff.get(t)||0)-x);
   for(const [t,x] of next)diff.set(t,(diff.get(t)||0)+x);
   for(const [t,x] of diff){work++;add(t,x)}
   if(next.length)sent.set(n,next);else sent.delete(n);
  }
  return m;
 }
 function globalFrontier(){
  const startWork=work;
  function mass(field){
   const layers=Array.from({length:k+1},()=>new Set()),m=new Map([[root,1]]);
   layers[size[root.u]].add(root);
   for(let i=k;i>=0;i--)for(const n of layers[i]){
    work++;
    if(!n.arcs)continue;
    const a=field==="L"?n.lo:n.hi,v=m.get(n);
    for(const [t,p] of [[a.a,1-prob[a.j]],[a.b,prob[a.j]]]){
     work++;m.set(t,(m.get(t)||0)+p*v);layers[size[t.u]].add(t);
    }
   }
   return m;
  }
  const inc=variant.startsWith("inc");const l=inc?incrementalMass("L"):mass("L"),u=inc?incrementalMass("U"):mass("U");dirty.clear();
  const candidates=[...new Set([...l.keys(),...u.keys()])].filter(n=>!n.arcs&&!n.terminal&&n.U-n.L>1e-10);
  work+=l.size+u.size;
  const scale=n=>(n.U-n.L)/Math.max(1,size[n.u]);
  const approx=n=>scale(n)*((l.get(n)||0)+(u.get(n)||0));
  candidates.sort((a,b)=>approx(b)-approx(a)||a.key.localeCompare(b.key));
  let best=candidates[0];
  const interval=variant==="directional"||variant==="inc1"?1:variant==="inc4"?4:variant==="inc16"?16:0;
  if(interval&&expansions%interval===0){derivativeSteps++;
   // Exact one-leaf direction on active actions. Restrict ranking to four
   // candidates shortlisted by a single chosen policy for each bound.
   let score=-Infinity;
   function derivative(leaf,field){
    const cache=new Map();
    function go(n){
     if(cache.has(n))return cache.get(n);
     work++;
     if(!n.arcs)return n===leaf?1:0;
     let d=field==="L"?Infinity:-Infinity;
     for(const a of n.arcs){
      work++;
      if(Math.abs(q(a,field)-n[field])>1e-10)continue;
      const v=(1-prob[a.j])*go(a.a)+prob[a.j]*go(a.b);
      d=field==="L"?Math.min(d,v):Math.max(d,v);
     }
     if(!Number.isFinite(d))throw Error("missing active action");
     cache.set(n,d);return d;
    }
    return go(root);
   }
   for(const n of candidates.slice(0,4)){
    const v=scale(n)*(derivative(n,"L")+derivative(n,"U"));
    if(v>score){score=v;best=n}
   }
   if(!(score>0)){zeroFallback++;best=frontier()}
  }
  if(!best)throw Error("no frontier");
  selectionWork+=work-startWork;return best;
 }
 function step(){
  const n=variant==="local"?frontier():globalFrontier();
  if(lazyL&&!n.doneL){
   n.doneL=true;refineL++;n.L=Math.max(n.L,lower(n));propagate(n,true);
  }else if(lazyU&&!n.doneU){
   n.doneU=true;refineU++;const f=leaf(n,true);if(f.upper<n.U){n.U=f.upper;n.fallback=f.j}propagate(n,true);
  }else expand(n);
  if(n.L>n.U+1e-10)throw Error("leaf invalid");
 }
 const rows=[];let lastL=0,lastU=Infinity,searchMs=Date.now()-start;
 for(const budget of budgets){
  const t=Date.now();
  while((metric==='work'?work:metric==='time'?searchMs+Date.now()-t:expansions)<budget&&root.U-root.L>1e-10)step();
  searchMs+=Date.now()-t;
  if(root.L<lastL-1e-10||root.U>lastU+1e-10)throw Error("root monotonicity");
  lastL=root.L;lastU=root.U;
  const savedWork=work;const audit=evaluate();work=savedWork;if(audit.value>root.U+1e-9)throw Error("policy above upper");
  rows.push({budget,metric,work,selectionWork,zeroFallback,derivativeSteps,incrementalUpdates,refineL,refineU,expansions,states:memo.size,actions,backups,lower:root.L,upper:root.U,policy:audit.value,auditStates:audit.auditStates,searchMs,initMs,coverEntries:coverCache.size,certified:root.U-root.L<=1e-10});
 }
 return rows;
}




export function benchmark(input,extra){
 const cases=[...input.out.map(x=>({group:"vol23",case:x.case,instance:x,reference:x.optimal})),...extra.map(x=>({group:"vol24",case:x.case,instance:x.instance,reference:x.quotient.value}))];
 const modes=["local","occupancy","incOcc","directional","inc1","inc4","inc16"];
 return cases.map((r,i)=>{const out={group:r.group,case:r.case,k:r.instance.low.filter((x,j)=>x<r.instance.high[j]).length,reference:r.reference};
 for(const metric of ["expansions","work"]){
  out[metric]={};
  for(const mode of modes.map((_,j)=>modes[(i+j)%modes.length])){
   const x=search(r.instance,input.paths,metric==="expansions"?[50,200]:[20000,100000],mode,metric);
   for(const v of x)if(v.lower>r.reference+1e-9||v.upper<r.reference-1e-9||v.policy<r.reference-1e-9||v.certified&&Math.abs(v.policy-r.reference)>1e-9)throw Error("reference mismatch");
   out[metric][mode]=x;
  }
 }
 // Incremental and full recomputation should give the same decisions at equal
 // expansion checkpoints. Work and time are deliberately excluded.
 for(const [full,inc] of [["occupancy","incOcc"],["directional","inc1"]])for(let j=0;j<2;j++)for(const key of ["lower","upper","policy","states","expansions","actions","backups","zeroFallback","certified"]){
  if(out.expansions[full][j][key]!==out.expansions[inc][j][key])throw Error("incremental mismatch "+r.group+r.case+key);
 }
 return out;});
}