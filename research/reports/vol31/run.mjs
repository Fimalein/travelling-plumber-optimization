import {readFileSync} from "node:fs";
import {benchmark} from "./incremental.mjs";
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"));
console.log(JSON.stringify(benchmark(read("../vol23/results.json"),read("../vol24/results.json").extra),null,2));
