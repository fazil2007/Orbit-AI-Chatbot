export async function handle(request) {
  if (request.method !== 'POST' || !request.url.endsWith('/chat'))
    return Response.json({ error: 'Unknown endpoint' }, { status: 404 })
  try {
    const { messages } = await request.json()
    if (
      !Array.isArray(messages) ||
      messages.length > 14 ||
      messages.some(
        (m) =>
          !['user', 'assistant'].includes(m.role) ||
          typeof m.content !== 'string' ||
          m.content.length > 16000,
      )
    )
      throw Error()
    const reply = await fetch('http://127.0.0.1:11434/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: process.env.OLLAMA_MODEL || 'qwen2.5:1.5b',
        messages,
        stream: false,
      }),
      signal: AbortSignal.timeout(120000),
    })
    if (!reply.ok) throw Error()
    const { message } = await reply.json()
    return Response.json({ text: message.content })
  } catch {
    return Response.json(
      {
        error:
          'Ollama is unavailable. Start Ollama with qwen2.5:1.5b or choose offline tools.',
      },
      { status: 503 },
    )
  }
}
