import { passages, lookup, savedReplies } from './workspace.js'
import { dialog } from './ui.js'
import {
  app,
  $,
  html as h,
  save,
  read,
  icon,
  notice,
  api,
  download,
  onClick,
} from './ui.js'
import { practical, searchChats, branch } from './assistant.js'
import { answer } from './engine.js'
let sessions = read('threads', []),
  thread = sessions[0] || [],
  notes = [],
  busy = false,
  model
const prompts = [
  ['pen-line', 'Write a draft', 'Draft an email about a project meeting'],
  [
    'list-checks',
    'Plan my day',
    'Plan: errands, lunch, work on a project, walk',
  ],
  ['calculator', 'Split a bill', 'Split ₹1200 among 7 people'],
  ['calculator', 'Convert units', 'Convert 32 C to F'],
  ['calculator', 'Check a discount', '15% off ₹2000'],
  ['code-xml', 'Explain code', 'How does binary search work?'],
]
app.innerHTML = `<div class="workspace"><aside class="panel stack"><button data-do="new">${icon('plus')} New chat</button><label>Answer mode<select id="mode"><option value="tools">Offline tools</option><option value="open">Open chat · AI</option>${location.pathname.includes('/apps/') ? '' : '<option value="ollama">Ollama · local</option>'}</select></label><small id="about"></small><div class="line row between"><strong>Recent chats</strong><button class="quiet mini" data-do="erase" aria-label="Clear all chats">${icon('trash-2', 17)}</button></div><input id="search" type="search" placeholder="Search chats" aria-label="Search chat text"><button class="soft mini" data-do="saved">Saved replies</button><div id="recent"></div></aside>
<section class="panel stack conversation"><div class="row between"><strong id="status"></strong><div class="row"><button class="quiet mini" data-do="rename">Rename</button><button class="quiet mini" data-do="forget">Delete</button><button data-do="export" class="quiet mini">${icon('download', 16)} Export</button></div></div><div id="messages" aria-live="polite"></div>
<form id="ask"><textarea id="question" required maxlength="6000" rows="2" placeholder="Send a message..." aria-label="Your message"></textarea><div class="row between"><label class="btn quiet" id="attach">${icon('file-text')} Attach files<input multiple id="file" type="file" accept=".txt,.md,.csv" hidden></label><button type="button" class="soft mini" id="remove" hidden></button><button type="button" id="stop" class="outline" hidden>Stop</button><button id="send">Send ${icon('send', 17)}</button></div></form></section></div>`
const mode = $('#mode'),
  box = $('#messages'),
  input = $('#question')
function describe() {
  $('#about').textContent = {
    tools:
      'Built-in answers, document search and practical tools. Data stays here.',
    open: 'First use downloads a large AI model from Hugging Face. Allow several hundred MB and a few minutes. Runs in your browser.',
    ollama: 'Talk to the Ollama service running on this computer.',
  }[mode.value]
  $('#status').textContent = {
    tools: 'Offline assistant',
    open: 'SmolLM2 · 360M',
    ollama: 'Ollama',
  }[mode.value]
  $('#attach').hidden = mode.value !== 'tools'
  $('#remove').hidden = !notes.length || mode.value !== 'tools'
}
mode.onchange = () => {
  if (mode.value !== 'tools') detach()
  describe()
}
function recents() {
  $('#recent').innerHTML =
    searchChats(sessions, $('#search').value)
      .map(
        ({ chat: s, i }) =>
          `<button data-do="open" data-val="${i}" class="${s === thread ? 'selected' : 'quiet'}">${h((s[0].title || s[0].content).slice(0, 42))}</button>`,
      )
      .join('') ||
    ($('#search').value.trim()
      ? '<small>No matching conversations.</small>'
      : '<small>Your chats will appear here.</small>')
}
$('#search').oninput = recents
function render() {
  describe()
  recents()
  box.innerHTML = thread.length
    ? thread
        .map(
          (m, i) =>
            `<div class="msg ${m.role}"><small>${m.role === 'user' ? 'You' : h(m.source || 'Orbit')}</small><div class="wrap">${h(m.content)}</div><button class="mini quiet" data-do="copy" data-val="${i}">${icon('copy', 15)} Copy</button>${m.role === 'assistant' ? `<button class="mini soft" data-do="star" data-val="${i}" aria-pressed="${!!m.starred}">${m.starred ? 'Saved' : 'Save reply'}</button>` : ''}${m.role === 'user' ? `<button class="mini quiet" data-do="branch" data-val="${i}">Edit in new chat</button>` : ''}</div>`,
        )
        .join('')
    : `<div class="intro"><div class="orb">${icon('orbit', 46)}</div><h1>What’s on your mind?</h1><p>Start with a task or switch to Open chat for a conversation.</p><div class="grid">${prompts.map(([i, t, q], n) => `<button data-do="example" data-val="${n}" class="outline">${icon(i, 22)} ${t}</button>`).join('')}</div></div>`
  if (thread.length) box.scrollTop = box.scrollHeight
}
async function freeChat(messages) {
  const stop = $('#stop')
  stop.hidden = false
  let live = document.createElement('div')
  live.className = 'msg wrap'
  live.setAttribute('aria-label', 'Answer in progress')
  box.append(live)
  try {
    return await new Promise((resolve, reject) => {
      if (!model)
        model = new Worker(new URL('./ai-worker.js', import.meta.url), {
          type: 'module',
        })
      const discard = (reason) => {
        model?.terminate()
        model = null
        reject(Error(reason))
      }
      stop.onclick = () => discard('Stopped')
      model.onerror = () => discard('Worker failed')
      model.onmessage = ({ data }) => {
        if (data.error) {
          console.warn('AI model', data.error)
          return discard(data.error)
        }
        if (data.status) $('#status').textContent = data.status
        if (data.part) {
          live.textContent += data.part
          box.scrollTop = box.scrollHeight
        }
        if (data.done) resolve(data.text)
      }
      model.postMessage(
        messages
          .slice(-5)
          .map((m) => ({ ...m, content: m.content.slice(-1000) })),
      )
    })
  } finally {
    stop.hidden = true
    stop.onclick = null
  }
}

$('#ask').onsubmit = async (e) => {
  e.preventDefault()
  const q = input.value.trim()
  if (!q || busy) return
  $('#search').value = ''
  busy = true
  input.readOnly = true
  mode.disabled = $('#send').disabled = true
  const source = mode.options[mode.selectedIndex].text
  const previous = thread.at(-1)?.content
  thread.push({ role: 'user', content: q })
  input.value = ''
  render()
  $('#status').textContent = 'Working…'
  try {
    let messages = thread
      .slice(-11)
      .map(({ role, content }) => ({ role, content }))
    const text =
      mode.value === 'tools'
        ? notes.length
          ? lookup(q, notes)
          : (practical(q) ?? answer(q, '', previous))
        : mode.value === 'open'
          ? await freeChat(messages)
          : (await api('chat', { messages })).text
    if (!text) throw Error('Empty response')
    thread.push({ role: 'assistant', source, content: text })
    sessions = [thread, ...sessions.filter((x) => x !== thread)].slice(0, 12)
    save('threads', sessions)
  } catch (err) {
    thread.pop()
    input.value = q
    notice(
      err.message === 'Stopped'
        ? 'Generation stopped.'
        : mode.value === 'open'
          ? 'Could not load or run the model. Check your network and free memory, or use Offline tools.'
          : err.message,
    )
  } finally {
    input.readOnly = false
    busy = mode.disabled = $('#send').disabled = false
    render()
    input.focus()
  }
}
input.onkeydown = (e) => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault()
    $('#ask').requestSubmit()
  }
}

let revision = 0
$('#file').onchange = async (e) => {
  const incoming = Array.from(e.target.files)
  e.target.value = ''
  if (!incoming.length || busy) return
  const token = ++revision
  try {
    if (
      incoming.length > 5 ||
      incoming.reduce((s, x) => s + x.size, 0) > 300000 ||
      incoming.some((f) => !/\.(txt|md|csv)$/i.test(f.name))
    )
      throw Error(
        'Choose up to five TXT, MD or CSV files totalling 300 KB or less.',
      )
    const result = passages(
      await Promise.all(
        incoming.map(async (f) => ({ name: f.name, text: await f.text() })),
      ),
    )
    if (token !== revision) return
    notes = result
    $('#remove').textContent = 'Detach files (' + incoming.length + ') ×'
    $('#remove').title = incoming.map((f) => f.name).join(', ')
    describe()
    input.placeholder = 'Find a phrase or type Summarize all'
  } catch (err) {
    notice(err.message)
  }
}
function detach() {
  revision++
  notes = []
  input.placeholder = 'Send a message...'
  describe()
}
$('#remove').onclick = detach
function change(t) {
  if (busy) return
  thread = t
  detach()
  input.value = ''
  render()
}

function persist() {
  save('threads', sessions)
  recents()
}
onClick({
  star: (i) => {
    if (busy || !sessions.includes(thread)) return
    thread[i].starred = !thread[i].starred
    persist()
    render()
  },
  saved: () => {
    const replies = savedReplies(sessions)
    const d = dialog(
      'Saved replies',
      replies.length
        ? `<div class="stack"><button id="savebook">Export all as text</button>${replies.map((r, k) => `<section class="line stack"><h3 class="wrap">${h(r.question.slice(0, 150))}</h3><div class="wrap">${h(r.answer)}</div><button class="outline" data-jump="${k}">Open chat</button></section>`).join('')}</div>`
        : '<p>Click Save reply on an answer to find it here.</p>',
    )
    if (!replies.length) return
    d.querySelector('#savebook').onclick = () =>
      download(
        'Orbit-saved.txt',
        replies.map((x) => x.question + '\n\n' + x.answer).join('\n\n——\n\n'),
      )
    d.querySelectorAll('[data-jump]').forEach(
      (b) =>
        (b.onclick = () => {
          if (busy) return
          const r = replies[+b.dataset.jump]
          d.close()
          change(sessions[r.i])
          box.querySelectorAll('.msg')[r.j]?.scrollIntoView({ block: 'center' })
        }),
    )
  },
  rename: () => {
    if (busy || !sessions.includes(thread))
      return notice('Send a message first.')
    const name = prompt(
      'Chat title',
      thread[0].title || thread[0].content.slice(0, 42),
    )
    if (name?.trim()) {
      thread[0].title = name.trim().slice(0, 80)
      persist()
    }
  },
  forget: () => {
    if (
      !busy &&
      sessions.includes(thread) &&
      confirm('Delete this chat from this device?')
    ) {
      sessions = sessions.filter((c) => c !== thread)
      change(sessions[0] || [])
      persist()
    }
  },
  branch: (i) => {
    if (busy) return
    const { prior, draft } = branch(thread, +i)
    change(prior)
    input.value = draft
    input.focus()
    notice(
      'Edit and send to start a separate chat. Attach notes again if needed.',
    )
  },
  new: () => change([]),
  open: (i) => change(sessions[i]),
  example: (i) => {
    input.value = prompts[i][2]
    input.focus()
  },
  erase: () => {
    if (!busy && confirm('Delete all saved chats on this device?')) {
      sessions = []
      save('threads', [])
      change([])
    }
  },
  copy: async (i) => {
    await navigator.clipboard.writeText(thread[i].content)
    notice('Copied')
  },
  export: () =>
    thread.length
      ? download(
          'Orbit.txt',
          thread.map((x) => x.role + '\n' + x.content).join('\n\n'),
        )
      : notice('Start a chat first.'),
})
render()
