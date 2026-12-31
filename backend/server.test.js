import test from 'node:test'
import assert from 'node:assert/strict'
import { makeServer } from './server.js'

test('validate, create, update, list and delete tasks', async (t) => {
  const server = makeServer(':memory:').listen(0, '127.0.0.1')
  await new Promise((resolve) => server.once('listening', resolve))
  t.after(() => server.close())
  const call = (method, path = '', data) =>
    fetch('http://127.0.0.1:' + server.address().port + '/api/tasks' + path, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
  assert.equal((await call('POST', '', { title: '  ' })).status, 400)
  const task = await (await call('POST', '', { title: 'Test' })).json()
  const path = '/' + task.id
  const updated = { ...task, revision: 2, title: 'Tested', done: 1 }
  assert.equal(
    (await call('PUT', path, { ...updated, revision: 1 })).status,
    200,
  )
  assert.deepEqual(await (await call('GET')).json(), [updated])
  assert.equal((await call('DELETE', path)).status, 200)
  assert.equal((await call('DELETE', path)).status, 404)
  assert.deepEqual(await (await call('GET')).json(), [])
})

import { DatabaseSync } from 'node:sqlite'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { openTasks, list } from './tasks.js'

test('original database migrates twice without losing tasks or injecting examples', () => {
  const dir = mkdtempSync(join(tmpdir(), 'daylist-'))
  try {
    const file = join(dir, 'tasks.sqlite')
    const legacy = new DatabaseSync(file)
    legacy.exec(
      "CREATE TABLE tasks(id INTEGER PRIMARY KEY AUTOINCREMENT,title TEXT NOT NULL,done INTEGER DEFAULT 0); INSERT INTO tasks(title,done) VALUES ('Keep me',1)",
    )
    legacy.close()
    for (let i = 0; i < 2; i++) {
      const db = openTasks(file, true)
      const tasks = list(db)
      db.close()
      assert.equal(tasks.length, 1)
      assert.equal(tasks[0].title, 'Keep me')
      assert.equal(tasks[0].done, 1)
      assert.equal(tasks[0].starter, 0)
      assert.deepEqual(tasks[0].checklist, [])
    }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('metadata validation, stale updates and selective starter cleanup', async (t) => {
  const server = makeServer(':memory:', true).listen(0, '127.0.0.1')
  await new Promise((resolve) => server.once('listening', resolve))
  t.after(() => server.close())
  const root = 'http://127.0.0.1:' + server.address().port + '/api/'
  const [sample] = await (await fetch(root + 'tasks')).json()
  const put = (data) =>
    fetch(root + 'tasks/' + sample.id, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...sample, ...data }),
    })
  for (const data of [
    { due: '2026-02-29' },
    { checklist: [{}] },
    { priority: 'Unknown' },
    { project: '  ' },
  ])
    assert.equal((await put(data)).status, 400)
  const updated = await (
    await put({
      project: 'Test',
      active: 1,
      done: 0,
      checklist: [{ text: 'Verify', done: true }],
    })
  ).json()
  assert.equal(updated.active, 1)
  assert.equal(updated.checklist[0].done, true)
  assert.equal((await put({ title: 'Stale' })).status, 409)
  const cleared = await fetch(root + 'starters', { method: 'DELETE' })
  assert.deepEqual(await cleared.json(), [updated])
})
