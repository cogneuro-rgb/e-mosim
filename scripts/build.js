// Builds dist/ : a single self-contained index.html plus PWA files.
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),src=p=>fs.readFileSync(path.join(root,'src',p),'utf8');
const html=src('app.html').replace('/*MODEL*/',()=>src('model.js')).replace('/*MATH*/',()=>src('math.html'));
const out=path.join(root,'dist');fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'index.html'),html);
fs.cpSync(path.join(root,'public'),out,{recursive:true});
// single-file copy that works by double-clicking, offline
fs.writeFileSync(path.join(out,'E-MoSim.html'),html);
console.log('built dist/index.html',(html.length/1024).toFixed(0)+' kB');
