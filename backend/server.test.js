import test from 'node:test'
import assert from 'node:assert/strict'
import { makeServer } from './server.js'

test('validate, create, update, list and delete tasks', async t => {
  const server = makeServer(':memory:').listen(0,'127.0.0.1')
  await new Promise(resolve => server.once('listening', resolve))
  t.after(() => server.close())
  const call = (method, path='', data) => fetch(
    'http://127.0.0.1:' + server.address().port + '/api/tasks' + path,
    {method, headers:{'Content-Type':'application/json'}, body:JSON.stringify(data)}
  )
  assert.equal((await call('POST','',{title:'  '})).status,400)
  const task = await (await call('POST','',{title:'Test'})).json()
  const path = '/' + task.id
  const updated = {...task,title:'Tested',done:1}
  assert.equal((await call('PUT',path,updated)).status,200)
  assert.deepEqual(await (await call('GET')).json(),[updated])
  assert.equal((await call('DELETE',path)).status,200)
  assert.equal((await call('DELETE',path)).status,404)
  assert.deepEqual(await (await call('GET')).json(),[])
})
