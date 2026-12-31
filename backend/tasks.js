import { DatabaseSync } from 'node:sqlite'

const columns = {
  project: "TEXT DEFAULT 'Personal'",
  priority: "TEXT DEFAULT 'Medium'",
  due: "TEXT DEFAULT ''",
  notes: "TEXT DEFAULT ''",
  checklist: "TEXT DEFAULT '[]'",
  active: 'INTEGER DEFAULT 0',
  revision: 'INTEGER DEFAULT 1',
  starter: 'INTEGER DEFAULT 0',
}

export function openTasks(filename, seed) {
  const db = new DatabaseSync(filename)
  db.exec('BEGIN IMMEDIATE')
  try {
    const fresh = !db
      .prepare(
        "SELECT 1 FROM sqlite_master WHERE type='table' AND name='tasks'",
      )
      .get()
    db.exec(
      'CREATE TABLE IF NOT EXISTS tasks(id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, done INTEGER DEFAULT 0)',
    )
    const existing = db.prepare('PRAGMA table_info(tasks)').all()
    for (const [key, type] of Object.entries(columns)) {
      if (!existing.some((c) => c.name === key))
        db.exec('ALTER TABLE tasks ADD COLUMN ' + key + ' ' + type)
    }
    if (fresh && seed) addExamples(db)
    db.exec('COMMIT')
  } catch (err) {
    db.exec('ROLLBACK')
    db.close()
    throw err
  }
  return db
}

function addExamples(db) {
  const insert = db.prepare(
    'INSERT INTO tasks(title,project,priority,due,active,done,starter,checklist) VALUES (?,?,?,?,?,?,1,?)',
  )
  for (const [title, project, priority, offset, active, done, items = []] of [
    [
      'Plan the next video shoot',
      'Creative',
      'High',
      0,
      1,
      0,
      ['Draft the opening', 'Prepare shot list', 'Check lighting'],
    ],
    ['Review dashboard designs', 'Work', 'Medium', 0, 0, 0],
    ['Evening run by the lake', 'Personal', 'Low', 0, 0, 0],
    [
      'Outline launch strategy',
      'Work',
      'High',
      1,
      1,
      0,
      ['Identify audience', 'Choose launch date'],
    ],
    ['Organize the photo library', 'Creative', 'Medium', 2, 0, 0],
    ['Read for 20 minutes', 'Personal', 'Low', 0, 0, 1],
    ['Send weekly update', 'Work', 'Medium', 0, 0, 1],
    ['Plan meals for the week', 'Personal', 'Low', 0, 0, 1],
  ].reverse()) {
    const date = new Date()
    date.setDate(date.getDate() + offset)
    insert.run(
      title,
      project,
      priority,
      new Date(date.getTime() - date.getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 10),
      active,
      done,
      JSON.stringify(items.map((text, i) => ({ text, done: i === 0 }))),
    )
  }
}

function validDate(day) {
  if (day === '') return true
  return (
    typeof day === 'string' &&
    /^\d{4}-\d\d-\d\d$/.test(day) &&
    Number.isFinite(Date.parse(day)) &&
    new Date(day).toISOString().startsWith(day)
  )
}

function label(value, max) {
  return (
    typeof value === 'string' && value.trim().length > 0 && value.length <= max
  )
}

function decode(row) {
  return { ...row, checklist: JSON.parse(row.checklist) }
}

export function list(db) {
  return db.prepare('SELECT * FROM tasks ORDER BY id DESC').all().map(decode)
}

export function save(db, id, input, json) {
  const old = id ? db.prepare('SELECT * FROM tasks WHERE id=?').get(id) : null
  if (id && !old) return json(404, { error: 'Task missing' })
  if (old && input.revision !== undefined && old.revision !== input.revision)
    return json(409, {
      error: 'Task changed elsewhere. Close and refresh before editing.',
    })
  const {
    title,
    project = 'Personal',
    priority = 'Medium',
    due = '',
    notes = '',
    done = 0,
    active = 0,
    checklist = [],
  } = { ...(old && decode(old)), ...input }
  if (
    !label(title, 150) ||
    !label(project, 32) ||
    !['High', 'Medium', 'Low'].includes(priority) ||
    !validDate(due) ||
    typeof notes !== 'string' ||
    notes.length > 3000 ||
    ![0, 1].includes(done) ||
    ![0, 1].includes(active) ||
    !Array.isArray(checklist) ||
    checklist.length > 30 ||
    !checklist.every(
      (item) => label(item?.text, 120) && typeof item.done === 'boolean',
    )
  )
    return json(400, {
      error: 'Check the title, project, date and checklist fields.',
    })
  const values = [
    title.trim(),
    project.trim(),
    priority,
    due,
    notes,
    done,
    done ? 0 : active,
    JSON.stringify(
      checklist.map(({ text, done }) => ({ text: text.trim(), done })),
    ),
  ]
  if (old) {
    db.prepare(
      'UPDATE tasks SET title=?, project=?, priority=?, due=?, notes=?, done=?, active=?, checklist=?, revision=revision+1, starter=0 WHERE id=?',
    ).run(...values, id)
  } else {
    id = db
      .prepare(
        'INSERT INTO tasks(title,project,priority,due,notes,done,active,checklist) VALUES (?,?,?,?,?,?,?,?)',
      )
      .run(...values).lastInsertRowid
  }
  return json(
    old ? 200 : 201,
    decode(db.prepare('SELECT * FROM tasks WHERE id=?').get(id)),
  )
}
