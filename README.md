# Open-source forms: build a form, share one link, people answer one question at a time, you get the answers

A self-hosted Typeform alternative you can run in one command and change in plain words with your AI agent — for a
contact form, a client questionnaire, a sign-up for an event, a short survey or an order request.

**Run it:**

```bash
npm install && npm run dev
```

Open http://localhost:3000. No account, no keys, no database to set up — the built-in database lives in `.data/`.
With Docker and Postgres instead: `docker compose up`.

**Put it online:**

```bash
npx -y apiway deploy
```

Publish anywhere. Easiest: the command above — hosting, a database and an address in a minute, free to start. On
Apiway every answer also reaches you in Telegram or a Google Sheet. No account yet: `npx -y apiway deploy --anonymous`.

## What is inside

- **Forms** — every form with its public link and how many people answered.
- **Editor** — a title, an intro line, questions in any order: short text, long text, email, phone, number, single
  choice, multiple choice, yes / no. Mark a question required, move it up or down, delete it. Write your own
  thank-you message.
- **Public form** — `/public/f/<link>`: one question at a time, big and readable on a phone. Enter or OK goes on,
  Back goes back, a bar shows how far along people are, letter keys pick a choice. Each answer is checked as it is
  typed (an email must look like an email). A hidden field turns bots away.
- **Responses** — a table with one column per question, newest first, and **Download CSV** for any spreadsheet.
- The app opens with one example form and two example answers; remove them with one button.

## Make it yours

Change the shared words (Start, OK, Submit, the default thank-you) in `forms.config.ts`. Tell your agent what else
you want — your logo and colours on the form, a redirect after the last question, logic that skips a question,
an email to you on every answer, a form to embed on your site. `AGENTS.md` says where everything is.

Before a self-hosted copy is reachable from the internet, set `APP_PASSWORD` (and `APP_USER`, default `admin`):
without it anyone who knows the address can see your forms and answers. The forms themselves (`/public/*`) stay
open on purpose.

## Your agent and Apiway

The folder carries the Apiway MCP config for Claude Code, Cursor, VS Code / Copilot, Codex, Gemini CLI, Qwen Code,
Roo Code, Kilo Code, Kiro, Zed, Continue, OpenCode and Crush — open it and allow `apiway`. Any other agent: see
`AGENTS.md` → «Connect Apiway to your agent».

## Hosting on Apiway

Hosting, a Postgres database, an address and your own domain in one command, free to start:
https://apiway.ai/go/template/forms

## Self-hosting

- Set `DATABASE_URL` to your Postgres (required in production); migrations run by themselves on start.
- The server listens on `PORT` (3000). `Dockerfile` and `docker-compose.yml` included.
- AI, email and SMS features run through Apiway; without it they stay quietly off and the rest works the same.

License: MIT.
