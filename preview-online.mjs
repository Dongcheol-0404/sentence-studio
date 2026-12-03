import http from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,mkdirSync} from 'node:fs';
import worker from './dist/server/index.js';
mkdirSync('.bonus-local',{recursive:true});const db=new DatabaseSync('.bonus-local/preview.sqlite');
if(!db.prepare("SELECT name FROM sqlite_master WHERE name='shared_activities'").get())db.exec(readFileSync('drizzle/0000_shared_activities.sql','utf8'));
const env={DB:{prepare(sql){return {bind(...args){return {first:async()=>db.prepare(sql).get(...args),run:async()=>db.prepare(sql).run(...args)}},first:async()=>db.prepare(sql).get()}}}};
http.createServer(async(req,res)=>{try{const chunks=[];for await(const chunk of req)chunks.push(chunk);const request=new Request('http://localhost:8766'+req.url,{method:req.method,headers:req.headers,...(!['GET','HEAD'].includes(req.method)?{body:Buffer.concat(chunks)}:{})});const response=await worker.fetch(request,env);res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));}catch(e){res.writeHead(500);res.end('Preview failed');}}).listen(8766,'127.0.0.1',()=>console.log('Local preview http://localhost:8766 (SQLite adapter; hosted D1 verified after deployment)'));
