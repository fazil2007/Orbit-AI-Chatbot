import { makeServer } from './server.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
test('server serves the application and rejects private paths', async (t) => {
  const server = makeServer()
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok))
  t.after(() => server.close())
  const url = 'http://127.0.0.1:' + server.address().port
  for (const f of ['/', '/app.js', '/ui.js', '/base.css', '/icons.svg']) {
    const r = await fetch(url + f)
    assert.equal(r.status, 200, f)
    assert.ok((await r.text()).length > 80)
  }
  assert.equal((await fetch(url + '/server.mjs')).status, 404)
  assert.equal((await fetch(url + '/.data/store.db')).status, 404)
  assert.equal(
    (await fetch(url + '/', { headers: { Origin: 'https://example.org' } }))
      .status,
    403,
  )
})

import { answer, calc, rank, summarize } from './web/engine.js'
test('arithmetic precedence, signs and validation', () => {
  assert.equal(calc('-2*(3+4)+3/2'), -12.5)
  assert.throws(() => calc('1/0'))
  assert.throws(() => calc('a()'))
})
test('retrieves notes and rejects unsupported questions', () => {
  assert.match(
    answer('Where is the meeting?', 'Lunch at noon. Meeting in hall 5.'),
    /Passage 2/,
  )
  assert.match(answer('snow', 'rain'), /No matching/)
})
test('drafts, plans, summaries and explanations', () => {
  assert.match(answer('write an email about leave'), /Subject: Leave/)
  assert.match(answer('plan: wake up, job'), /10:00/)
  assert.match(answer('explain binary search'), /log n/)
  assert.ok(summarize('One. Two. Three. Four.').split('\n').length === 2)
})

import { practical, searchChats, branch } from './web/assistant.js'
test('splits money to the last paise', () => {
  assert.match(
    practical('Split ₹100 among 3 people'),
    /1 person pays ₹33.34\n2 people pay ₹33.33 each/,
  )
  assert.match(practical('split 42 by 0'), /at least/)
})
test('temperatures, time, percentages and unrelated units', () => {
  assert.equal(practical('32 F to C'), '32 f = 0 c')
  assert.equal(practical('Convert 2 h to min'), '2 h = 120 min')
  assert.match(practical('15% off ₹2000'), /₹1700.00/)
  assert.match(practical('2 kg to m'), /matching/)
})
test('search uses full replies and branches leave originals intact', () => {
  const chat = [
    { title: 'Holiday', role: 'user', content: 'Where?' },
    { role: 'assistant', content: 'Ooty' },
    { role: 'user', content: 'Cost?' },
  ]
  assert.equal(searchChats([chat], 'holiday ooty').length, 1)
  const b = branch(chat, 2)
  b.prior[0].content = 'changed'
  assert.equal(chat[0].content, 'Where?')
  assert.equal(b.draft, 'Cost?')
  assert.equal(b.prior.length, 2)
})

import { readFileSync as readTheme } from 'node:fs'
test('version 3 theme controls and assets are included', () => {
  assert.match(readTheme('web/index.html', 'utf8'), /id="appearance"/)
  for (const name of ['sun', 'moon'])
    assert.ok(readTheme('web/icons.svg', 'utf8').includes('id="' + name + '"'))
  assert.match(readTheme('web/theme.css', 'utf8'), /html.night/)
})

import { passages, lookup, savedReplies } from './web/workspace.js'
test('document matches retain source and line', () => {
  const rows = passages([
    { name: 'A', text: 'Apples\n\nStation west' },
    { name: 'B', text: 'Station east' },
  ])
  const reply = lookup('station', rows)
  assert.match(reply, /A · line 3/)
  assert.match(reply, /B · line 1/)
  assert.match(lookup('Summarize all', rows), /\[2\] B/)
})
test('empty, oversized and excessive document sets fail cleanly', () => {
  assert.throws(() => passages([]))
  assert.throws(() => passages([{ name: 'x', text: ' '.repeat(300001) }]))
  assert.throws(() => passages(Array(6).fill({ text: 'a' })))
})
test('only saved replies retain the related prompt in the collection', () => {
  const chat = [
    { role: 'user', content: 'Bill?' },
    { role: 'assistant', content: '42', starred: true },
  ]
  assert.equal(savedReplies([chat])[0].question, 'Bill?')
  chat[1].starred = false
  assert.equal(savedReplies([chat]).length, 0)
})
