import { createServer } from 'node:http'
import { openTasks, list, save } from './tasks.js'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const dist = new URL('../frontend/dist/', import.meta.url)
const types = {
  html: 'text/html',
  js: 'text/javascript',
  css: 'text/css',
  webp: 'image/webp',
  woff2: 'font/woff2',
}

export function makeServer(filename, seed = false) {
  const db = openTasks(filename, seed)
  const server = createServer(async (req, res) => {
    function json(status, data) {
      res.writeHead(status, {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      })
      res.end(JSON.stringify(data))
    }
    try {
      const path = req.url.split('?')[0]
      const method = req.method
      if (
        method === 'GET' &&
        (path === '/' || /^\/assets\/[\w-]+\.(css|js|webp|woff2)$/.test(path))
      ) {
        const file = path === '/' ? 'index.html' : path.slice(1)
        const content = await readFile(new URL(file, dist))
        res.writeHead(200, { 'Content-Type': types[file.split('.').pop()] })
        return res.end(content)
      }
      if (path === '/api/tasks' && method === 'GET') return json(200, list(db))

      if (path === '/api/starters' && method === 'DELETE') {
        db.exec('DELETE FROM tasks WHERE starter=1')
        return json(200, list(db))
      }
      const id = Number(path.match(/^\/api\/tasks\/(\d+)$/)?.[1])
      if (id && !Number.isSafeInteger(id))
        return json(400, { error: 'Invalid ID' })
      if (id && method === 'DELETE') {
        const result = db.prepare('DELETE FROM tasks WHERE id=?').run(id)
        return result.changes
          ? json(200, { id })
          : json(404, { error: 'Task missing' })
      }
      const adding = path === '/api/tasks' && method === 'POST'
      if (!adding && !(id && method === 'PUT'))
        return json(404, { error: 'Unknown route' })
      if (req.headers['content-type']?.split(';')[0] !== 'application/json')
        return json(415, { error: 'Expected JSON' })
      let raw = ''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        raw += chunk
        if (raw.length > 65536) return json(413, { error: 'Request too large' })
      }
      const body = JSON.parse(raw)
      if (
        !body ||
        typeof body.title !== 'string' ||
        typeof body !== 'object' ||
        Array.isArray(body)
      )
        return json(400, { error: 'Expected task with title' })
      return save(db, adding ? null : id, body, json)
    } catch (error) {
      if (error instanceof SyntaxError)
        return json(400, { error: 'Invalid JSON' })
      if (error.code === 'ENOENT')
        return json(404, { error: 'File missing. Run npm run build.' })
      console.error(error)
      json(500, { error: 'Server error' })
    }
  })
  server.on('close', () => db.close())
  return server
}

if (import.meta.main) {
  const port = Number(process.env.PORT || 3000)
  makeServer(
    process.env.DB_PATH ||
      fileURLToPath(new URL('tasks.sqlite', import.meta.url)),
    process.env.DAYLIST_EXAMPLES !== '0',
  ).listen(port, '127.0.0.1', () =>
    console.log('Daylist at http://127.0.0.1:' + port),
  )
}
