# Samarjeet Kumar Ray · Full-Stack Developer

[Open the portfolio](https://samarjeet.vercel.app/) · [Browser checks](https://github.com/SamarjeetRay/portfolio/actions/workflows/portfolio.yml)

I build web apps with React, FastAPI and Node.js. I’m based in Kolkata and open to full-time roles.

| Project | Engineering focus | Source |
| --- | --- | --- |
| [AI Ticket Desk](https://samarjeet.vercel.app/#work-ai-ticket-desk) | Background triage and skill-based routing | [Inngest job](https://github.com/SamarjeetRay/ai-ticket-desk/blob/main/ai-ticket-assistant/inngest/functions/on-ticket-create.js) |
| [RankRush](https://samarjeet.vercel.app/#work-rankrush) | Course rankings, ties and search | [Leaderboard](https://github.com/SamarjeetRay/RankRush/blob/main/Frontend/app.js) |
| [SplitKaro](https://samarjeet.vercel.app/#work-splitkaro) | Offline group expenses and balance settlement | [Algorithm](https://github.com/SamarjeetRay/SplitKaro/blob/main/src/utils/debtAlgorithm.js) |
| [QuickNews](https://samarjeet.vercel.app/#work-quicknews) | News filters and pagination | [API route](https://github.com/SamarjeetRay/QuickNews/blob/main/api/news.js) |

[Try RankRush with sample data](https://rankrush-student.onrender.com/?demo) · [LinkedIn](https://linkedin.com/in/samarjeetray)

## Run locally

From the repository root, run `python -m http.server 8000 --bind 127.0.0.1` and open http://127.0.0.1:8000/. The site uses static HTML, CSS and JavaScript. Each project has a three-step walkthrough with real screenshots. The ticket screens come from the AI Ticket Desk repository. The other walkthroughs use the public demos with sample data.

## Browser tests

Use Python 3 and Node.js 24. From the repository root run the following commands.

```sh
cd tests
npm ci
npx playwright install chromium
npm test
```

GitHub Actions runs the portfolio checks on pushes and pull requests. They cover project URLs, browser history, keyboard controls, sharing, offline walkthroughs, responsive layouts, motion preferences and SEO metadata. They do not run the external applications.

Update the cache version in sw.js whenever cached files change.
