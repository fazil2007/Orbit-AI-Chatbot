# Orbit 3.0

Search five documents at once, see file and line references, and save and export useful answers across chats.

Attach TXT, Markdown or CSV files up to 300 KB in total in Offline tools. Type Summarize all for summaries. Files stay in memory and detach on mode or chat changes. Excerpts may be saved in chats. Saved answers share the chat retention limit.

## Demo in VS Code

Open this folder with Node.js 24 installed. Press F5 or run `node server.mjs`.

Attach trip.txt and event.txt together. Ask “station”, click Save reply, open Saved replies and export the text.

**Expected result**

Two excerpts identify the source lines. The collection includes the question and answer.

## Verification

Run `node --test test.mjs` in this folder. Tests use temporary or sample records.
