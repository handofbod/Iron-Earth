import { createServer } from 'node:http'
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { extname, relative, resolve, sep } from 'node:path'
import { networkInterfaces } from 'node:os'
import { attachMultiplayer } from '../server/multiplayer.mjs'

const root = fileURLToPath(new URL('../dist/', import.meta.url))
const port = Number(process.env.PORT || 5173)
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.wasm': 'application/wasm',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json; charset=utf-8'
}

const server=createServer(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end()
    return
  }
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
    const file = resolve(root, '.' + (path === '/' ? '/index.html' : path))
    const rel = relative(root, file)
    if (rel === '..' || rel.startsWith('..' + sep) || resolve(root, rel) !== file) {
      res.writeHead(403).end()
      return
    }
    const info = await stat(file)
    if (!info.isFile()) {
      res.writeHead(404).end()
      return
    }
    res.writeHead(200, {
      'Content-Type': mime[extname(file)] || 'application/octet-stream',
      'Content-Length': info.size,
      'Cache-Control': 'no-cache'
    })
    if (req.method === 'HEAD') res.end()
    else createReadStream(file).on('error', () => res.destroy()).pipe(res)
  } catch {
    res.writeHead(404).end()
  }
})
const lan=process.argv.includes('--lan')
const address=lan&&Object.values(networkInterfaces()).flat().find(n=>
  n.family==='IPv4'&&!n.internal&&/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(n.address))
if(lan&&!address)throw Error('No private IPv4 address found for LAN play.')
const lanOrigin=address&&'http://'+address.address+':'+port
attachMultiplayer(server,{lanOrigin})
server.listen(port, lan?'0.0.0.0':'127.0.0.1', () => {
  console.log('Iron Earth: http://127.0.0.1:' + port)
  if(lanOrigin)console.log('LAN play: '+lanOrigin)
})
