import './prepare.js'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'

const types={'.mp3':'audio/mpeg','.svg':'image/svg+xml','.html':'text/html','.js':'text/javascript','.css':'text/css','.ttf':'font/ttf','.png':'image/png','.jpg':'image/jpeg','.json':'application/json'}
const port=Number(process.env.PORT || 8080)
createServer(async(req,res)=>{
  try {
    let path=req.url.split('?')[0]
    if(path==='/') path='/index.html'
    if(!/^\/[\w./-]+$/.test(path)||path.includes('..')) throw Error()
    const data=await readFile('public'+path)
    res.writeHead(200,{'Content-Type':types[extname(path)]||'application/octet-stream','Cache-Control':'no-cache'})
    res.end(data)
  } catch {res.writeHead(404).end()}
}).listen(port,'127.0.0.1',()=>console.log('http://localhost:'+port))



