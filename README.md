# OPENMINTZ — Vercel + OpenSea

A Vercel-ready NFT mint tracker for **Robinhood Chain** and **Ethereum**.

## What changed

This version runs entirely on Vercel. It does not need Railway, Render, a permanent worker, Alchemy, or a public backend URL.

The browser calls the local Next.js route:

```text
/api/mints
```

That route keeps your OpenSea API key private, requests recent `mint` events from OpenSea, filters them to Robinhood and Ethereum, and returns a normalized feed to the app. The dashboard refreshes automatically every 12 seconds.

## Deploy to Vercel

1. Upload this folder to a GitHub repository.
2. In Vercel, choose **Add New → Project** and import the repository.
3. Leave Framework Preset as **Next.js**.
4. In **Environment Variables**, add:

```text
OPENSEA_API_KEY=your_real_opensea_key
```

5. Deploy.

Do not name the variable `NEXT_PUBLIC_OPENSEA_API_KEY`. The key must stay server-side.

## Run locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Then open `http://localhost:3000`.

## API route

```text
GET /api/mints?chain=all
GET /api/mints?chain=robinhood
GET /api/mints?chain=ethereum
```

The route asks OpenSea for recent mint events and uses a short Vercel CDN cache to reduce API usage when multiple people are viewing the site.

## Important limitation

This Vercel-only build is near-live polling, not a permanent sub-second WebSocket listener. It normally updates within roughly 12–25 seconds depending on OpenSea indexing and Vercel caching. True sub-second streaming would use OpenSea Stream WebSockets and a persistent listener or a reconnecting Vercel WebSocket setup.
