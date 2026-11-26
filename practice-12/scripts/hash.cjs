// Prints one short SHA-256 over the project files (same script in the Bolt terminal and locally).
const f=require('fs'),p=require('path'),c=require('crypto');const h=c.createHash('sha256');const NL=String.fromCharCode(10);let n=0;
function w(d){for(const e of f.readdirSync(d).sort()){const q=p.join(d,e);f.statSync(q).isDirectory()?w(q):(h.update(q+NL),h.update(f.readFileSync(q)),n++)}}
w('src');for(const q of ['package.json','package-lock.json','index.html','vite.config.ts','AGENTS.md','README.md'])if(f.existsSync(q)){h.update(q+NL);h.update(f.readFileSync(q));n++}
console.log('HASH', n, 'files', h.digest('hex').slice(0,16));
