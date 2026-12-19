const VM=require('../src/model.js');const t0=Date.now();const rows=VM.selfTest();
let bad=0;for(const r of rows){if(!r.ok)bad++;console.log((r.ok?'PASS':'FAIL'),r.name,'=',Number(r.val).toFixed(2),'[',r.lo,',',r.hi,']',r.unit);}
console.log(rows.length,'checks,',bad,'failed',(Date.now()-t0)+' ms');
if(bad)process.exit(1);
