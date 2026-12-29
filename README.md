<img src="public/android-chrome-192x192.png" width="64" alt="">

# AskMyTraffic

Privacy-friendly web analytics that tells you what changed, and answers questions about your traffic in plain language.

**[Try the live demo](https://askmytraffic-demo.vercel.app)** (sample data, no sign-in). Ask is shown with saved answers, because live questions need an AI key.

AskMyTraffic is a fork of [Umami](https://github.com/umami-software/umami). Umami provides the tracking, dashboards, reports, teams and API. AskMyTraffic adds the analyst.

![The Ask page answering which day was busiest, with a chart of the data it used](docs/ask.png)

## What this fork adds

**What changed.** Pick a period and see whether visitors rose or fell against the period before, and which channels, countries and pages moved most. It is calculated from your data and needs no AI.

**Ask.** Type a question such as "Which pages lost the most traffic this week?". The answer comes with the data it used, so you can check it.

- Uses any service with an OpenAI-compatible chat API, including a model running on your own computer with Ollama.
- The model can only read totals for the website you are viewing. It cannot change anything, open another website, or see individual visitors.
- Every figure in an answer is compared with the data. Figures that do not appear there are flagged. This catches invented numbers, not wrong conclusions.
- Available to signed-in users only, with an hourly limit per person.

**No reporting home.** The usage telemetry and update checks that Umami sends to its own servers are removed.

## Run it

You need Node.js 20.19 or later, pnpm and PostgreSQL 12.14 or later.

```bash
cp .env.example .env    # fill in DATABASE_URL and APP_SECRET
pnpm install
pnpm build
pnpm start
```

Open http://localhost:3000 and sign in as `admin` with the password `umami`. You will be asked to change it.

To fill it with sample data, run `pnpm db:seed --days 60`.

### Turn on Ask

Add these to `.env` and restart. This example uses Google Gemini, which has a free plan ([get a key](https://aistudio.google.com/apikey)):

```bash
AI_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai
AI_MODEL=gemini-flash-lite-latest
AI_API_KEY=your-key
```

Your website's totals, page names, referrers and team notes are sent to that service when someone asks a question. Free plans may use what you send to improve their products, so check the terms first.

To keep everything on your own computer, use Ollama with `AI_BASE_URL=http://localhost:11434/v1` and no key. Without a graphics card, answers can take several minutes. If they time out, raise `AI_TIMEOUT_MS`, up to 300000 (five minutes) for each step.

## Host a public demo

Set `DEMO_MODE=1` and a random `CRON_SECRET`, then prepare the database before the site goes online:

```bash
pnpm db:seed --days 63 --clear
DEMO_ADMIN_PASSWORD=a-long-password pnpm demo:setup
```

Visitors land on a read-only share link. Tracking requests are refused, and a daily job moves the oldest sample data forward so the demo stays current. Do not use demo mode with real data: it changes dates.

## Share one copy with other people

Set `HOSTED_MODE=1` and a random `CRON_SECRET`, and change the `admin` password before the site goes online. Hosted mode adds:

- Limits: 3 websites per person (`MAX_WEBSITES`) and 2,000 page views and events per website per day (`MAX_DAILY_EVENTS`).
- Automatic deletion of visits after 180 days (`RETENTION_DAYS`), by a daily job at `/cron/cleanup`.
- Ask uses each person's own AI key (Google Gemini, OpenAI or OpenRouter), stored encrypted with `APP_SECRET`. The `AI_*` settings are ignored.
- No session recordings.
- `/privacy` and `/terms` pages. They describe this project's own setup, so rewrite them, and the contact link in [`src/lib/brand.ts`](src/lib/brand.ts), for yours.

To add people, open Admin, Users, Invite someone. Each link makes one account and expires after 7 days.

On Vercel, also set `CLIENT_IP_HEADER=x-real-ip`, so visitors cannot fake their address to get around sign-in limits.

## How Ask works

1. The question goes to the model with a fixed set of read-only tools, built on Umami's own MCP tools.
2. Each tool call runs through the app's normal API with the user's own sign-in, so existing permissions apply. The website is set by the page, never by the model.
3. The answer's figures are checked against what the tools returned, and both are shown.

The code is in [`src/lib/ask`](src/lib/ask) and [the Ask page](src/app/%28main%29/websites/%5BwebsiteId%5D/ask).

## Getting updates from Umami

```bash
git remote add upstream https://github.com/umami-software/umami.git
git fetch upstream --tags
git merge <release tag>
```

For tracking setup and the API, see [Umami's documentation](https://umami.is/docs). The tracker keeps Umami's names, such as `window.umami` and `data-umami-event`, so existing snippets work.

## License

[MIT](LICENSE). Original work copyright Umami Software, Inc. AskMyTraffic is not affiliated with or endorsed by Umami.
