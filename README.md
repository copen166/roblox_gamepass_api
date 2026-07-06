# roblox-gamepasses-api

Vercel API for returning Roblox game passes by `userId`.

## Endpoint

`GET /api/gamepasses?userId=123456`

## Response

```json
{
  "success": true,
  "userId": 123456,
  "passes": [
    { "id": 111, "price": 5 },
    { "id": 222, "price": 10 }
  ]
}
```

## Local dev

```bash
npm i -g vercel
vercel dev
```

## Deploy

1. Push this repo to GitHub.
2. Import the repo in Vercel.
3. Deploy.

## Notes

- Uses `games.roproxy.com`.
- Returns passes sorted from cheapest to most expensive.
- Deduplicates repeated pass ids.
