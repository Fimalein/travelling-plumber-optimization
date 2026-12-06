// Vol.23: finite independent binary edge costs, exact Bellman recursion.
// Run with Node.js: node bellman.mjs > results.json
function evaluate(low,high,h,p,paths) {
  const m=low.length,n=paths.length,unc=low.map((v,e)=>e).filter(e=>high[e]>low[e]),k=unc.length;
  const pow=unc.map((_,i)=>3**i),N=3**k,term=new Uint8Array(N),regret=new Float64Array(N),mid=new Int16Array(N),L=[],U=[],avail=[];
  const incidence=paths.map(path=>low.map((_,e)=>path.includes(e)?1:0));
  for(let s=0;s<N;s++){
    const l=low.slice(),u=high.slice(),a=[];
    unc.forEach((e,j)=>{const z=Math.floor(s/pow[j])%3;if(z===1)u[e]=l[e];else if(z===2)l[e]=u[e];else a.push(j);});
    L[s]=l;U[s]=u;avail[s]=a;
    const rr=incidence.map(x=>Math.max(...incidence.map(y=>x.reduce((v,z,e)=>v+(z-y[e])*(z>y[e]?u[e]:l[e]),0))));
    regret[s]=Math.min(...rr);term[s]=regret[s]===0?1:0;
    const mc=paths.map(path=>path.reduce((v,e)=>v+(a.includes(unc.indexOf(e))?l[e]+(u[e]-l[e])*p[e]:l[e]),0));
    mid[s]=mc.indexOf(Math.min(...mc));
  }
  const methods=["optimal","gain_cost","regret_cost","cheapest","unit_gain"],V=Object.fromEntries(methods.map(x=>[x,new Float64Array(N)])),act=Object.fromEntries(methods.map(x=>[x,new Int16Array(N).fill(-1)]));
  function next(s,j){return [s+pow[j],s+2*pow[j]]}
  function expectation(arr,s,j){const [a,b]=next(s,j),prob=p[unc[j]];return (1-prob)*arr[a]+prob*arr[b]}
  for(let s=N-1;s>=0;s--){
    if(term[s])continue;
    const x=incidence[mid[s]],l=L[s],u=U[s],width=l.map((v,e)=>u[e]-v);
    const ds=incidence.map(y=>x.reduce((v,z,e)=>v+(z-y[e])*(z>y[e]?u[e]:l[e]),0));
    const gains=avail[s].map(j=>{const e=unc[j],b=width[e];return ds.reduce((v,d,i)=>{
      if(d<=0||x[e]===incidence[i][e])return v;
      return v+Math.min(1,b/d)*(x[e]===1?1-p[e]:p[e]);
    },0)});
    const score=(name,j,i)=>name==="gain_cost"?gains[i]/h[unc[j]]:name==="unit_gain"?gains[i]:name==="regret_cost"?(regret[s]-expectation(regret,s,j))/h[unc[j]]:-h[unc[j]];
    for(const name of methods){
      let best=-1,criterion=-Infinity;
      avail[s].forEach((j,i)=>{const v=name==="optimal"?-h[unc[j]]-expectation(V[name],s,j):score(name,j,i);if(v>criterion+1e-12){criterion=v;best=j}});
      if(best<0)throw Error("nonterminal without query");
      act[name][s]=best;V[name][s]=h[unc[best]]+expectation(V[name],s,best);
    }
  }
  let hindsight=0,worldCheck=0,policyCheck=0;
  const worlds=[];
  for(let mask=0;mask<2**k;mask++){
    const c=low.slice();let prob=1,state=0;
    unc.forEach((e,j)=>{const b=(mask>>j)&1;c[e]=b?high[e]:low[e];prob*=b?p[e]:1-p[e];state+=(1+b)*pow[j]});
    const costs=paths.map(path=>path.reduce((v,e)=>v+c[e],0)),best=Math.min(...costs);
    let winners=0;costs.forEach((v,i)=>{if(v===best)winners|=1<<i});
    worlds.push({mask,prob,winners,state});
    let hc=Infinity;
    for(let S=0;S<2**k;S++){let s=0,cost=0;unc.forEach((e,j)=>{if((S>>j)&1){s+=(1+((mask>>j)&1))*pow[j];cost+=h[e]}});if(term[s])hc=Math.min(hc,cost)}
    hindsight+=prob*hc;
  }
  for(let s=0;s<N;s++){
    let mask=0,bits=0;unc.forEach((e,j)=>{const z=Math.floor(s/pow[j])%3;if(z){mask|=1<<j;if(z===2)bits|=1<<j}});
    let common=(1<<n)-1;for(const w of worlds)if((w.mask&mask)===bits)common&=w.winners;
    if(Boolean(common)!==Boolean(term[s]))throw Error("terminal mismatch");
    worldCheck++;
  }
  const sums=Object.fromEntries(methods.map(x=>[x,0]));
  for(const w of worlds)for(const name of methods){
    let s=0,cost=0;
    while(!term[s]){const j=act[name][s];if(j<0||!avail[s].includes(j))throw Error("invalid action");cost+=h[unc[j]];s+=(1+((w.mask>>j)&1))*pow[j]}
    sums[name]+=w.prob*cost;policyCheck++;
  }
  for(const name of methods)if(Math.abs(sums[name]-V[name][0])>1e-8||V[name][0]+1e-8<V.optimal[0]||V[name][0]+1e-8<hindsight)throw Error("expectation mismatch");
  return {k,states:N,worlds:worlds.length,worldCheck,policyCheck,hindsight,...Object.fromEntries(methods.map(name=>[name,V[name][0]])),initialRegret:regret[0],first:act.optimal[0]<0?null:unc[act.optimal[0]]};
}
function run(){
  let z=20261206;const rnd=()=>{z=(Math.imul(1664525,z)+1013904223)>>>0;return z/4294967296};const pick=a=>a[Math.floor(rnd()*a.length)];
  const edges=[];for(const a of ["S","A","B","C"])for(const b of ["A","B","C","F"])if(a!==b&&!(a==="S"&&b==="F"))edges.push(a+">"+b);
  const paths=[];for(const a of ["A","B","C"])for(const b of ["A","B","C"])if(a!==b){const c=["A","B","C"].find(v=>v!==a&&v!==b);paths.push(["S>"+a,a+">"+b,b+">"+c,c+">F"].map(e=>edges.indexOf(e)))}
  const out=[];
  for(let i=0;i<40;i++){
    const low=edges.map(()=>1+Math.floor(rnd()*9)),high=low.slice(),h=edges.map(()=>pick([1,3,9])),p=edges.map(()=>pick([.25,.5,.75]));
    const shuffled=edges.map((_,e)=>e);for(let j=shuffled.length-1;j>0;j--){const a=Math.floor(rnd()*(j+1));[shuffled[a],shuffled[j]]=[shuffled[j],shuffled[a]]}
    for(const e of shuffled.slice(0,i<20?6:8))high[e]+=pick([2,4,6,8]);
    const r=evaluate(low,high,h,p,paths);
    out.push({case:i,low,high,h,p,...r});
  }
  return {edges,paths,out};
}
function counterexample(){
  // S-A-B-F costs 1+a+b, S-B-A-F costs 6.
  const outcomes=[[1,1],[1,3],[3,1],[3,3]];
  function value(obs){
    const ws=outcomes.filter(w=>obs.every((v,i)=>v===null||w[i]===v));
    const a=ws.map(w=>1+w[0]+w[1]),b=6;
    const R=Math.min(Math.max(0,...a.map(x=>x-b)),Math.max(0,...a.map(x=>b-x)));
    return {certain:R===0?1:0,R};
  }
  const empty=value([null,null]),high=value([3,null]),lowB=value([null,1]),highB=value([null,3]);
  const highLow=value([3,1]),highHigh=value([3,3]);
  const marginal=(base,l,h,key)=>key==="certain"?(l[key]+h[key])/2-base[key]:base[key]-(l[key]+h[key])/2;
  const certBefore=marginal(empty,lowB,highB,"certain"),certAfter=marginal(high,highLow,highHigh,"certain");
  const regretBefore=marginal(empty,lowB,highB,"R"),regretAfter=marginal(high,highLow,highHigh,"R");
  if(certBefore!==.5||certAfter!==1||regretBefore!==.5||regretAfter!==1)throw Error("counterexample");
  return {empty,high,lowB,highB,highLow,highHigh,certBefore,certAfter,regretBefore,regretAfter};
}
console.log(JSON.stringify({...run(),counterexample:counterexample()},null,2));
