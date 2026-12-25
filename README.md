# Orbit · AI Chatbot

Write, plan, calculate or ask questions about a document.

[Version 3 demo and expected output](UPGRADE.md)

## Start in VS Code

1. Extract the whole project. Open this folder in VS Code.
2. Install Node.js 24 LTS if needed ([Node.js](https://nodejs.org/)). Use a recent Chrome or Edge browser.
3. In Terminal → New Terminal, run `node server.mjs` and open http://127.0.0.1:5301. On Windows you can also double-click `Start-Windows.cmd`.
4. Run `node --test test.mjs` to run the automated tests. Stop the server with Ctrl+C.

All required runtime files for the default mode are bundled. No npm install is needed. The local server binds only to this computer. Do not serve the project root with a generic web server.

## Version 3.0

Search five documents at once, see file and line references, and save and export useful answers across chats.

Attach TXT, Markdown or CSV files up to 300 KB in total in Offline tools. Type Summarize all for summaries. Files stay in memory and detach on mode or chat changes. Excerpts may be saved in chats. Saved answers share the chat retention limit.

Use the moon or sun button to change the theme.

## Version 2 features

Search replies and chat titles, rename or delete a single conversation, or use Edit in new chat to revise a question while keeping the original. Try “Split ₹1500 among 7 people”, “20% off ₹830” and “Convert 24 km to mi” in Offline tools.

Editing creates a branch when you send. The branch uses the current answer mode. Attachments remain temporary. The twelve-chat limit still applies. Conversions support length, mass, time, volume and Celsius or Fahrenheit.

## Try it

Try “Plan: groceries, gym, prepare slides”, “Calculate 1500 / 3” or “Draft an email about a deadline extension”.
Attach a small .txt or .md file in Offline tools. Ask a question using a word in it, or type Summarize. Detach to use the built-in library again.
For other topics choose Open chat. The optional AI download needs internet and memory. Responses may be inaccurate.
Your last 12 chats are saved on this device. Export a chat or use the bin to clear all chats.

## How it works

Offline tools include BM25 retrieval over document passages or curated topics, an extractive summariser, a recursive-descent calculator and templates for planning and email. These are deterministic tools. The document is kept in memory. Quoted answers become part of the saved chat.

Open chat loads [Transformers.js](https://github.com/huggingface/transformers.js) and [SmolLM2-360M-Instruct](https://huggingface.co/HuggingFaceTB/SmolLM2-360M-Instruct) on demand. Allow several hundred MB for downloads. Inference runs on the browser CPU. A small model can make up facts. It sees up to the five most recent messages, limited to 1,000 characters each. Files are only used in the offline tools mode.

For stronger general chat on your computer, install [Ollama](https://ollama.com), run `ollama pull qwen2.5:1.5b` and keep Ollama running. Choose Ollama in the desktop copy. Set OLLAMA_MODEL before starting the server to select another installed model. Only that mode forwards messages to the loopback service. [Chat API](https://docs.ollama.com/api/chat).


## Code map

- `web/index.html` and `web/app.js` contain the interface. The other JavaScript modules contain the reusable algorithms.
- `web/base.css` and `web/app.css` control the responsive layout.
- `server.mjs` serves only the web directory and routes API calls to `backend.mjs`.
- `test.mjs` exercises the main logic and checks file serving.

The icons are from [Lucide](https://lucide.dev/). See `Lucide-LICENSE.txt`. This is an educational application. Review privacy, reliability and access controls before adapting it to production.
