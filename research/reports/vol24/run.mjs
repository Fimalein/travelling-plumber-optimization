import {readFileSync} from "node:fs";
import {solve,benchmark} from "./quotient.mjs";
const input=JSON.parse(readFileSync(new URL("../vol23/results.json",import.meta.url),"utf8"));
const rows=benchmark(input);
const extra=input.out.slice(0,8).map((a,i)=>{const instance={...a,high:a.low.map((x,e)=>x+2+2*((e+i)%4))};const sparse=solve(instance,input.paths,"sparse"),quotient=solve(instance,input.paths,"quotient");if(Math.abs(sparse.value-quotient.value)>1e-9)throw Error("extra mismatch");return {case:i,k:12,instance,sparse,quotient}});
console.log(JSON.stringify({rows,extra},null,2));
