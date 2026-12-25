// Model initialisation and inference stay off the main UI thread.
let generator
self.onmessage = async ({ data: messages }) => {
  try {
    const { pipeline, env, TextStreamer } =
      await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2')
    if (!generator) {
      env.allowLocalModels = false
      env.backends.onnx.wasm.numThreads = 1
      generator = await pipeline(
        'text-generation',
        'HuggingFaceTB/SmolLM2-360M-Instruct',
        {
          device: 'wasm',
          dtype: 'q4',
          progress_callback: (step) => {
            if (step.status === 'progress')
              self.postMessage({
                status:
                  'Loading model · ' +
                  Math.min(100, Math.round(step.progress || 0)) +
                  '%',
              })
          },
        },
      )
    }
    self.postMessage({ status: 'Generating on this device…' })
    const streamer = new TextStreamer(generator.tokenizer, {
      skip_prompt: true,
      skip_special_tokens: true,
      callback_function: (part) => self.postMessage({ part }),
    })
    const res = await generator(messages, {
      max_new_tokens: 160,
      do_sample: false,
      streamer,
    })
    self.postMessage({ done: true, text: res[0].generated_text.at(-1).content })
  } catch (err) {
    self.postMessage({ error: String(err.message) })
  }
}
