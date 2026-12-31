import { createServer } from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const dist = new URL('../frontend/dist/', import.meta.url)
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css' }

export function makeServer(filename) {
  const db = new DatabaseSync(filename)
  db.exec('CREATE TABLE IF NOT EXISTS tasks(id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, done INTEGER DEFAULT 0)')
  const server = createServer(async (req, res) => {
    function json(status, data) {
      res.writeHead(status, {'Content-Type':'application/json','Cache-Control':'no-store'})
      res.end(JSON.stringify(data))
    }
    try {
      const path = req.url.split('?')[0]
      const method = req.method
      if (method === 'GET' && (path === '/' || /^\/assets\/[\w-]+\.(css|js)$/.test(path))) {
        const file = path === '/' ? 'index.html' : path.slice(1)
        const content = await readFile(new URL(file, dist))
        res.writeHead(200, {'Content-Type': types[file.split('.').pop()]})
        return res.end(content)
      }
      if (path === '/api/tasks' && method === 'GET')
        return json(200, db.prepare('SELECT * FROM tasks ORDER BY id DESC').all())

      const id = Number(path.match(/^\/api\/tasks\/(\d+)$/)?.[1])
      if (id && method === 'DELETE') {
        const result = db.prepare('DELETE FROM tasks WHERE id=?').run(id)
        return result.changes ? json(200, {id}) : json(404, {error:'Task missing'})
      }
      const adding = path === '/api/tasks' && method === 'POST'
      if (!adding && !(id && method === 'PUT')) return json(404, {error:'Unknown route'})
      if (req.headers['content-type']?.split(';')[0] !== 'application/json')
        return json(415, {error:'Expected JSON'})
      let raw = ''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        raw += chunk
        if (raw.length > 4096) return json(413, {error:'Request too large'})
      }
      const {title, done = 0} = JSON.parse(raw) ?? {}
      if (typeof title !== 'string' || !title.trim() || title.length > 150 || ![0,1].includes(done))
        return json(400, {error:'Enter a task of 1–150 characters and a valid status'})
      if (adding) {
        const result = db.prepare('INSERT INTO tasks(title) VALUES (?)').run(title.trim())
        return json(201, {id:result.lastInsertRowid, title:title.trim(), done:0})
      }
      const result = db.prepare('UPDATE tasks SET title=?, done=? WHERE id=?').run(title.trim(), done, id)
      return result.changes ? json(200, {id,title:title.trim(),done}) : json(404,{error:'Task missing'})
    } catch (error) {
      if (error instanceof SyntaxError) return json(400, {error:'Invalid JSON'})
      if (error.code === 'ENOENT') return json(404, {error:'File missing. Run npm run build.'})
      console.error(error)
      json(500, {error:'Server error'})
    }
  })
  server.on('close', () => db.close())
  return server
}

if (import.meta.main) {
  const port = Number(process.env.PORT || 3000)
  makeServer(fileURLToPath(new URL('tasks.sqlite', import.meta.url)))
    .listen(port, '127.0.0.1', () => console.log('Daylist at http://127.0.0.1:' + port))
}
