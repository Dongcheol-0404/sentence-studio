import {readFileSync,writeFileSync,readdirSync,mkdirSync} from 'node:fs';
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8'};
const assets={};for(const f of readdirSync('dist')){const ext=f.slice(f.lastIndexOf('.'));if(mime[ext])assets['/'+f]={body:readFileSync('dist/'+f,'utf8'),type:mime[ext]};}
mkdirSync('dist/server',{recursive:true});
writeFileSync('dist/server/index.js','const assets='+JSON.stringify(assets)+';\n'+readFileSync('worker/api.mjs','utf8'));
console.log('Built Worker with '+Object.keys(assets).length+' existing frontend assets');
