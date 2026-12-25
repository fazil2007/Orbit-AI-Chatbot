const topics = [
  [
    'binary search sorted array log',
    'Keep a low and high index in a sorted array. Compare the middle element to the target and discard the half that cannot contain it. Stop at a match or when low exceeds high. Time O(log n), extra space O(1) for the iterative version.',
  ],
  [
    'java constructor this super object',
    'A constructor initialises an object. In Java it has the same name as the class and no return type. this.name refers to the current object’s field. super(...) invokes the parent constructor.',
  ],
  [
    'java encapsulation inheritance abstraction polymorphism oops',
    'Encapsulation protects state behind methods. Inheritance reuses a parent’s behaviour. Abstraction exposes a small interface. Polymorphism lets different implementations respond to the same method call.',
  ],
  [
    'java array sort bubble sorting code',
    'Bubble sort swaps neighbours that are out of order. After each pass the largest remaining item is in place.\n\nfor (int i=0; i<a.length-1; i++)\n  for (int j=0; j<a.length-1-i; j++)\n    if (a[j]>a[j+1]) {\n      int t=a[j]; a[j]=a[j+1]; a[j+1]=t;\n    }',
  ],
  [
    'queue first fifo stack lifo',
    'A stack removes the most recently added item first, like undo. A queue removes the oldest item first, like the next print job.',
  ],
  [
    'budget money expense spending',
    'List your income and fixed expenses first. Subtract essentials and a savings target. Split what remains across the weeks of the month. Track spending once a week and revise your limits.',
  ],
  [
    'resume cv internship interview experience',
    'Lead with the role you want. Show two relevant projects. For each, describe a problem, your implementation and a result you measured. Link the code and include a reproducible demo.',
  ],
  [
    'interview preparation job introduction',
    'Start with your current focus. Describe one problem you solved, how you tested your solution and what you would improve. Finish by connecting that experience to the role.',
  ],
  [
    'trip travel packing holiday vacation',
    'Choose dates, a travel budget and one main activity per day. Group stops by area, check opening times, leave a buffer and keep a copy of reservations offline.',
  ],
  [
    'cook recipe rice lemon',
    'For quick lemon rice, sauté mustard seeds and curry leaves in a little oil, stir in turmeric and cooked rice, then add lemon juice and salt to taste off the heat.',
  ],
  [
    'productivity focus procrastination time management',
    'Write down one specific outcome. Work on it for 25 minutes, pause for five, then check what actually changed. Move distractions to a separate list until the block ends.',
  ],
  [
    'brainstorm ideas business startup project',
    'Try three small problems: a shared grocery list that suggests meals, a queue display for a campus café, or a repair log for borrowed equipment. Ask three potential users which problem costs them time.',
  ],
  [
    'email writing formal letter professional',
    'Use a specific subject, a short greeting, one sentence of context and one clear request. End with a deadline if relevant. Try “Draft an email about a meeting next week”.',
  ],
  [
    'sql join inner left database',
    'An INNER JOIN returns matching pairs. A LEFT JOIN keeps every row from the left table and fills missing values on the right with NULL.',
  ],
  [
    'git github branch commit',
    'A commit saves a snapshot locally. A branch names a line of work. A push sends your commits to a remote repository. Start with git status to see pending changes.',
  ],
  [
    'photosynthesis plants',
    'Plants use light energy to turn carbon dioxide and water into sugars. Oxygen is released as a by-product. Chlorophyll helps capture light.',
  ],
]
const stop = new Set(
  'the and is can in at it my of on how a an to me do please this what i about are for explain tell give does from you your with as that'.split(
    ' ',
  ),
)
const words = (s) =>
  (s.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).filter((w) => !stop.has(w))
export function rank(query, docs) {
  const q = [...new Set(words(query))],
    tokens = docs.map((d) => words(d)),
    freq = q.map((w) => tokens.filter((t) => t.includes(w)).length)
  return tokens
    .map((t, i) => ({
      i,
      text: docs[i],
      score: q.reduce((a, w, k) => {
        const f = t.filter((x) => x === w).length
        return (
          a +
          (Math.log(1 + (docs.length - freq[k] + 0.5) / (freq[k] + 0.5)) *
            f *
            2.2) /
            (f + 1.2 * (0.25 + (0.75 * t.length) / 22))
        )
      }, 0),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
}
export function calc(s) {
  if (s.length > 200 || !/^[\d+\-*/().\s]+$/.test(s))
    throw Error('Use numbers, +, −, *, / and parentheses.')
  const tokens = s.match(/\d+\.?\d*|\.\d+|[()+\-*/]/g) || []
  let i = 0
  function factor() {
    const x = tokens[i++]
    if (x === '-') return -factor()
    if (x === '+') return factor()
    if (x === '(') {
      const y = sum()
      if (tokens[i++] !== ')') throw Error('Check parentheses.')
      return y
    }
    if (!Number.isFinite(Number(x))) throw Error('Expected a number.')
    return Number(x)
  }
  function product() {
    let a = factor()
    while (['*', '/'].includes(tokens[i])) {
      const op = tokens[i++],
        b = factor()
      a = op === '*' ? a * b : a / b
    }
    return a
  }
  function sum() {
    let a = product()
    while (['+', '-'].includes(tokens[i])) {
      const op = tokens[i++],
        b = product()
      a = op === '+' ? a + b : a - b
    }
    return a
  }
  const v = sum()
  if (i !== tokens.length || !Number.isFinite(v))
    throw Error('Check the calculation, including division by zero.')
  return Number(v.toPrecision(12))
}
export function summarize(text) {
  const lines =
    text
      .match(/[^.!?\n]+[.!?]?/g)
      ?.map((s) => s.trim())
      .filter(Boolean) || []
  if (!lines.length) return 'Paste some text after “Summarize”.'
  const counts = new Map()
  for (const w of words(text)) counts.set(w, (counts.get(w) || 0) + 1)
  return lines
    .map((s, i) => ({
      s,
      i,
      n: words(s).reduce((a, w) => a + counts.get(w), 0) / Math.sqrt(s.length),
    }))
    .sort((a, b) => b.n - a.n)
    .slice(0, Math.min(3, Math.ceil(lines.length / 2)))
    .sort((a, b) => a.i - b.i)
    .map((x) => '• ' + x.s)
    .join('\n')
}
export function answer(text, notes = '', previous = '') {
  const q = text.trim()
  if (/^(hi|hello|hey|good (morning|evening))[\s.!]*$/i.test(q))
    return 'Hello! I can plan a day, draft an email, solve arithmetic, explain code or search a document. Use Open chat for a broader conversation.'
  if (/^thank/i.test(q)) return 'You’re welcome!'
  if (/^summari[sz]e\b/i.test(q))
    return summarize(q.replace(/^summari[sz]e[:\s]*/i, '') || notes || previous)
  if (/^(calc(ulate)?\b|[\d.(+\-])/i.test(q))
    return '= ' + calc(q.replace(/^calc(ulate)?[:\s]*/i, ''))
  if (/\b(email|mail|letter)\b/i.test(q) && /draft|write|compose/i.test(q)) {
    const topic =
      q
        .replace(
          /^.*?(?:email|mail|letter)\s*(?:to request|requesting|about|for|on)?\s*/i,
          '',
        )
        .replace(/[.?!]$/, '') || 'our next steps'
    return `Subject: ${topic[0].toUpperCase() + topic.slice(1)}\n\nHello,\n\nI’m writing about ${topic}. Could you please confirm whether this is possible and let me know what information you need from me?\n\nThank you for your time.\n\nBest regards`
  }
  if (/^plan\b/i.test(q)) {
    const jobs = q
      .replace(/^plan(?: my day)?[:\s]*/i, '')
      .split(/[,;\n]/)
      .map((x) => x.trim())
      .filter(Boolean)
    return jobs.length
      ? 'A focused schedule with 10-minute breaks\n\n' +
          jobs
            .slice(0, 12)
            .map(
              (x, i) =>
                `${String(9 + i).padStart(2, '0')}:00 – ${String(9 + i).padStart(2, '0')}:50  ${x}`,
            )
            .join('\n')
      : 'List tasks separated by commas.'
  }
  if (notes) {
    const docs = notes
      .split(/(?<=[.!?])\s+|\n+/)
      .map((x) => x.trim())
      .filter(Boolean)
    const hits = rank(q, docs).slice(0, 3)
    return hits.length
      ? 'From your document\n\n' +
          hits.map((x) => `[Passage ${x.i + 1}] ${x.text}`).join('\n\n')
      : 'No matching passage. Try a term from the document or detach it.'
  }
  const best = rank(
    q,
    topics.map((t) => t[0]),
  )[0]
  return best
    ? topics[best.i][1]
    : 'I don’t have a close match in the offline library. Select Open chat for general questions, attach notes, or try “Plan: shopping, cook dinner, walk”.'
}
