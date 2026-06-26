# Sports Odds Anomaly Detector

An AI-powered tool that pulls live odds from real sportsbooks, detects line movement anomalies, and flags sharp money signals in real time.

**Live demo:** https://austrihub.github.io/sports-anomaly-detector

---

## What it does

- Pulls live odds from 20+ real sportsbooks (DraftKings, Bet365, Betfair, Pinnacle and more)
- Calculates odds variance across all bookmakers for each game
- Flags games with variance above 8% as anomalies — signals of sharp money or slow-moving books
- Highlights the best available odds per team in green
- Click any game to expand and see all bookmaker odds side by side
- Per-game AI analysis explains what the variance means from a trading perspective

---

## How it works

1. User selects a sport and clicks Detect Anomalies
2. App fetches live odds from The Odds API (real sportsbook data)
3. JavaScript calculates variance across all bookmakers for each game
4. Games with variance above 8% are flagged as anomalies
5. Flagged games are sent to Groq AI for trading interpretation
6. Click any game card to expand it and load a per-game AI analysis

---

## Tech stack

- Frontend: Vanilla HTML, CSS, JavaScript
- Live Data: The Odds API
- AI Model: Llama 3.3 70B via Groq API
- Hosting: GitHub Pages

---

## Why this matters

Odds variance across bookmakers is one of the most reliable signals in sports trading. When books disagree significantly it usually means one book is slow to adjust, or sharp money has entered on one side. This tool automates what professional traders do manually — scanning dozens of books simultaneously and flagging discrepancies worth acting on.

Built by someone with 3 years of live sports trading experience at Genius Sports.

---

Built by Juan Carlos Garcia — github.com/austrihub