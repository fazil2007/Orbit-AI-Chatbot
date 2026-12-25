import { rank, summarize } from './engine.js'
export function passages(documents) {
  if (
    !documents.length ||
    documents.length > 5 ||
    documents.reduce((s, f) => s + f.text.length, 0) > 300000
  )
    throw Error(
      'Choose up to five text files with at most 300,000 characters total.',
    )
  const parts = []
  documents.forEach((doc, i) =>
    doc.text.split(/\r?\n/).forEach((line, n) => {
      const text = line.trim()
      for (let pos = 0; pos < text.length; pos += 650)
        parts.push({
          file: i + 1,
          name: doc.name,
          line: n + 1,
          text: text.slice(pos, pos + 650),
        })
    }),
  )
  if (!parts.length || parts.length > 5000)
    throw Error('Use 1 to 5,000 passages at a time.')
  return parts
}
export function lookup(question, parts) {
  if (/^summari[sz]e(?: all)?[.!?]*$/i.test(question.trim())) {
    return [...new Set(parts.map((p) => p.file))]
      .map((id) => {
        const group = parts.filter((p) => p.file === id)
        return (
          '[' +
          id +
          '] ' +
          group[0].name +
          '\n' +
          summarize(group.map((p) => p.text).join('\n')).slice(0, 800)
        )
      })
      .join('\n\n')
  }
  const results = rank(
    question.slice(0, 220),
    parts.map((p) => p.text),
  ).slice(0, 4)
  return (
    results
      .map((r) => {
        const p = parts[r.i]
        return (
          '[' + p.file + '] ' + p.name + ' · line ' + p.line + '\n' + p.text
        )
      })
      .join('\n\n') ||
    'No matching passage. Use a phrase from your files or detach them.'
  )
}
export function savedReplies(chats) {
  return chats.flatMap((chat, i) =>
    chat.flatMap((m, j) =>
      m.starred && m.role === 'assistant'
        ? [
            {
              i,
              j,
              question: chat[j - 1]?.content || 'Reply',
              answer: m.content,
            },
          ]
        : [],
    ),
  )
}
