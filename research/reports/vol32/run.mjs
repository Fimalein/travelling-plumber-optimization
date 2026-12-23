// node research/reports/vol32/run.mjs [--regenerate] [--out=FILE]   (default: results.json next to this file)
import {readFileSync,writeFileSync} from "node:fs";
import os from "node:os";
import {generate} from "./generate.mjs";
import {runAll,summarize,MODES,BUDGETS,REPS,CRITERION} from "./holdout.mjs";
const file=new URL("instances.json",import.meta.url),data=JSON.parse(readFileSync(file,"utf8"));
if(process.argv.includes("--regenerate")&&JSON.stringify(generate())!==JSON.stringify(data))throw Error("instances.json is not reproduced by generate.mjs");
const t=Date.now(),rows=runAll(data,id=>process.stderr.write(id+"\n"));
const out={environment:{node:process.version,v8:process.versions.v8,cpu:os.cpus()[0].model,cores:os.cpus().length,platform:process.platform+" "+process.arch,totalSeconds:(Date.now()-t)/1000},modes:MODES,budgets:BUDGETS,reps:REPS,criterion:CRITERION,summary:summarize(rows),rows};
const arg=process.argv.find(a=>a.startsWith("--out="));
writeFileSync(arg?arg.slice(6):new URL("results.json",import.meta.url),JSON.stringify(out,null,1));
console.log(JSON.stringify(out.summary.verdict));
