const units = {
  km: ['length', 1000],
  m: ['length', 1],
  cm: ['length', 0.01],
  mi: ['length', 1609.344],
  ft: ['length', 0.3048],
  kg: ['mass', 1000],
  g: ['mass', 1],
  lb: ['mass', 453.59237],
  h: ['duration', 3600],
  min: ['duration', 60],
  s: ['duration', 1],
  l: ['volume', 1000],
  ml: ['volume', 1],
}
export function practical(text) {
  const q = text
    .trim()
    .toLowerCase()
    .replace(/[?!.]$/, '')
  const conversion = q.match(
    /^(?:convert\s+)?(-?\d{1,10}(?:\.\d+)?)\s*°?([a-z]+)\s+(?:to|in)\s+°?([a-z]+)$/,
  )
  if (conversion) {
    const [, s, a, b] = conversion,
      n = Number(s)
    let result
    if (a === 'c' && b === 'f') result = n * 1.8 + 32
    else if (a === 'f' && b === 'c') result = (n - 32) / 1.8
    else if (
      Object.hasOwn(units, a) &&
      Object.hasOwn(units, b) &&
      units[a][0] === units[b][0]
    )
      result = (n * units[a][1]) / units[b][1]
    else
      return 'Choose matching units. Try km to mi, kg to lb, l to ml, h to min or C to F.'
    return s + ' ' + a + ' = ' + Number(result.toPrecision(8)) + ' ' + b
  }
  const split = q.match(
    /^split\s+(?:₹|rs\.?\s*)?(\d{1,9}(?:\.\d{1,2})?)\s+(?:by|among|between|across|for)\s+(\d{1,4})(?:\s+(?:people|friends|persons))?$/,
  )
  if (split) {
    const amount = Math.round(Number(split[1]) * 100),
      n = Number(split[2])
    if (!n) return 'Enter at least one person.'
    const lo = Math.floor(amount / n),
      rest = amount % n
    const group = (count, paise) =>
      count +
      (count === 1 ? ' person pays ' : ' people pay ') +
      '₹' +
      (paise / 100).toFixed(2) +
      (count === 1 ? '' : ' each')
    return (
      [rest ? group(rest, lo + 1) : '', group(n - rest, lo)]
        .filter(Boolean)
        .join('\n') +
      '\nTotal ₹' +
      (amount / 100).toFixed(2)
    )
  }
  const pct = q.match(
    /^(\d{1,6}(?:\.\d+)?)%\s+(of|off)\s+(₹?)(\d{1,10}(?:\.\d+)?)$/,
  )
  if (pct) {
    const amount = +pct[4],
      part = (amount * Number(pct[1])) / 100
    return pct[2] === 'of'
      ? pct[3] + part.toFixed(2)
      : 'Discount ' +
          pct[3] +
          part.toFixed(2) +
          '\nFinal price ' +
          pct[3] +
          (amount - part).toFixed(2)
  }
  return null
}
export function searchChats(chats, query) {
  const words = query.toLowerCase().trim().split(/\s+/)
  return chats
    .map((chat, i) => ({ chat, i }))
    .filter(({ chat }) => {
      const text = chat
        .map((m) => (m.title || '') + ' ' + m.content)
        .join(' ')
        .toLowerCase()
      return words.every((w) => text.includes(w))
    })
}
export function branch(messages, at) {
  if (messages[at]?.role !== 'user') throw Error('Choose your message to edit.')
  return {
    prior: messages.slice(0, at).map(({ title, ...m }) => ({ ...m })),
    draft: messages[at].content,
  }
}
