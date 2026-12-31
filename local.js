import {DatabaseSync} from 'node:sqlite'
import {createServer} from 'node:http'
import {networkInterfaces} from 'node:os'
import {readFileSync} from 'node:fs'
import worker from './dist/server/index.js'
const db=new DatabaseSync(':memory:')
db.exec(readFileSync('drizzle/0000_games.sql','utf8'))
const DB={prepare(sql){const stmt=db.prepare(sql);return {bind(...args){return {first:()=>stmt.get(...args),run:()=>({meta:stmt.run(...args)})}}}}}
createServer(async(req,res)=>{
 try{
 let body=''
 for await(const part of req){body+=part;if(body.length>4096)throw Error()}
 const r=await worker.fetch(new Request('http://localhost'+req.url,{method:req.method,headers:req.headers,body:body||undefined}),{DB})
 res.writeHead(r.status,Object.fromEntries(r.headers));res.end(await r.text())
 }catch{res.writeHead(400);res.end()}
}).listen(Number(process.env.PORT)||Number(process.argv[process.argv.indexOf('--port')+1])||8080,'0.0.0.0',()=>{
 if(process.env.PORT)return
 try{for(const a of Object.values(networkInterfaces()).flat())if(a.family==='IPv4')console.log('http://'+a.address+':8080')}catch{console.log('http://localhost:8080')}
})
