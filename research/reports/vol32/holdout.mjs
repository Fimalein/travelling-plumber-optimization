// Vol.32: held-out and wall-clock validation of the Vol.31 leaf-selection rules.
// The search itself is imported unchanged from Vol.31. Only the clock is replaced
// (Date.now -> performance.now) so that its internal timer has sub-millisecond resolution.
import {performance} from "node:perf_hooks";
import {search} from "../vol31/incremental.mjs";

export const MODES=["local","occupancy","incOcc","directional","inc1","inc4","inc16"];
export const BUDGETS={expansions:[50,200,800],work:[20000,100000,500000],time:[5,20,80]};
export const REPS={expansions:3,work:3,time:5};

// Decision rule, fixed and committed before any method was run on the held-out set.
export const CRITERION={
 primary:"root interval width U-L at the largest wall-clock budget (80 ms), per-instance median over 5 repetitions, all 80 held-out instances",
 candidates:MODES.slice(1),
 promising:"some candidate has mean paired difference (candidate - local) < 0 with the Bonferroni-corrected (6 candidates) 95% paired bootstrap interval entirely below 0",
 notPromising:"no candidate has a negative point estimate on both the full set and the k>=12 stratum",
 otherwise:"undecided",
 bootstrap:{resamples:10000,seed:32,level:1-0.05/6},
};

const median=a=>{const s=[...a].sort((x,y)=>x-y),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2};
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
const KEYS=["lower","upper","policy","states","expansions","actions","backups","zeroFallback","certified","work"];

export function runAll(data,log=()=>{}){
 const now=Date.now;Date.now=()=>performance.now();
 try{
  // JIT warm-up on the first instance of every stratum; results discarded.
  const seen=new Set();
  for(const c of data.cases){const g=c.topology+c.k;if(seen.has(g))continue;seen.add(g);for(const m of MODES)search(c.instance,data.topologies[c.topology].paths,[200],m,"expansions")}
  return data.cases.map((c,i)=>{
   const paths=data.topologies[c.topology].paths,out={id:c.id,topology:c.topology,k:c.k,reference:c.reference};
   for(const metric of ["expansions","work","time"]){
    out[metric]={};
    for(let rep=0;rep<REPS[metric];rep++)for(const mode of MODES.map((_,j)=>MODES[(i+rep+j)%MODES.length])){
     const rows=search(c.instance,paths,BUDGETS[metric],mode,metric);
     for(const v of rows)if(v.lower>c.reference+1e-9||v.upper<c.reference-1e-9||v.policy<c.reference-1e-9||v.policy>v.upper+1e-9||v.certified&&Math.abs(v.policy-c.reference)>1e-9)throw Error("reference mismatch "+c.id+mode);
     (out[metric][mode]??=[]).push(rows);
    }
    for(const mode of MODES){
     const reps=out[metric][mode];
     // Expansion and work budgets are deterministic: every repetition must agree except in time.
     if(metric!=="time")for(const r of reps)for(let b=0;b<r.length;b++)for(const key of KEYS)if(r[b][key]!==reps[0][b][key])throw Error("nondeterministic "+c.id+mode+key);
     out[metric][mode]=BUDGETS[metric].map((budget,b)=>{
      const col=key=>reps.map(r=>r[b][key]),first=reps[0][b];
      return metric==="time"
       ?{budget,gap:median(reps.map(r=>r[b].upper-r[b].lower)),policy:median(col("policy")),certified:median(col("certified").map(Number)),expansions:median(col("expansions")),work:median(col("work")),ms:median(col("searchMs")),maxMs:Math.max(...col("searchMs")),gapMin:Math.min(...reps.map(r=>r[b].upper-r[b].lower)),gapMax:Math.max(...reps.map(r=>r[b].upper-r[b].lower))}
       :{budget,lower:first.lower,upper:first.upper,gap:first.upper-first.lower,policy:first.policy,certified:first.certified,expansions:first.expansions,states:first.states,work:first.work,selectionWork:first.selectionWork,derivativeSteps:first.derivativeSteps,ms:median(col("searchMs")),msMin:Math.min(...col("searchMs")),msMax:Math.max(...col("searchMs"))};
     });
    }
   }
   // Incremental and full recomputation must take identical decisions at equal expansions.
   for(const [full,inc] of [["occupancy","incOcc"],["directional","inc1"]])for(let b=0;b<BUDGETS.expansions.length;b++)for(const key of ["lower","upper","policy","states","expansions","certified"])if(out.expansions[full][b][key]!==out.expansions[inc][b][key])throw Error("incremental mismatch "+c.id+key);
   log(c.id);return out;
  });
 }finally{Date.now=now}
}

export const STRATA={all:()=>true,T3:r=>r.topology==="T3",T4:r=>r.topology==="T4",kGe12:r=>r.k>=12,kLt12:r=>r.k<12,nontrivial:r=>r.reference>0};

function bootstrap(diffs,{resamples,seed,level}){
 let z=seed;const rnd=()=>{z=(Math.imul(1664525,z)+1013904223)>>>0;return z/4294967296};
 const n=diffs.length,means=new Float64Array(resamples);
 for(let r=0;r<resamples;r++){let s=0;for(let i=0;i<n;i++)s+=diffs[Math.floor(rnd()*n)];means[r]=s/n}
 means.sort();const a=(1-level)/2;
 return [means[Math.floor(a*resamples)],means[Math.min(resamples-1,Math.ceil((1-a)*resamples)-1)]];
}

export function summarize(rows){
 const summary={};
 for(const [name,filter] of Object.entries(STRATA)){
  const sel=rows.filter(filter),s=summary[name]={n:sel.length,reference:mean(sel.map(r=>r.reference))};
  for(const metric of Object.keys(BUDGETS)){
   s[metric]=BUDGETS[metric].map((budget,b)=>{
    const o={budget};
    for(const mode of MODES){
     const x=sel.map(r=>r[metric][mode][b]),m={gap:mean(x.map(v=>v.gap)),policy:mean(x.map(v=>v.policy)),certified:x.filter(v=>v.certified>=.5).length,expansions:mean(x.map(v=>v.expansions)),work:mean(x.map(v=>v.work)),ms:mean(x.map(v=>v.ms))};
     m.nsPerWork=1e6*x.reduce((t,v)=>t+v.ms,0)/x.reduce((t,v)=>t+v.work,0);
     if(mode!=="local"){
      const d=sel.map(r=>r[metric][mode][b].gap-r[metric].local[b].gap);
      m.vsLocal={meanDiff:mean(d),ci:bootstrap(d,CRITERION.bootstrap),win:d.filter(v=>v<-1e-9).length,tie:d.filter(v=>Math.abs(v)<=1e-9).length,loss:d.filter(v=>v>1e-9).length};
     }
     o[mode]=m;
    }
    return o;
   });
  }
 }
 const last=BUDGETS.time.length-1,cand=CRITERION.candidates;
 const promising=cand.filter(m=>summary.all.time[last][m].vsLocal.ci[1]<0);
 const negative=cand.filter(m=>summary.all.time[last][m].vsLocal.meanDiff<0&&summary.kGe12.time[last][m].vsLocal.meanDiff<0);
 summary.verdict={promising,negativeOnBoth:negative,decision:promising.length?"promising":negative.length?"undecided":"not promising"};
 return summary;
}
