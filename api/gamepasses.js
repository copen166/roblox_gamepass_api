const GAMES_API = "https://games.roproxy.com";

async function getJson(url) {
  const response = await fetch(url, {
    headers: {
      "User-Agent": "roblox-gamepasses-api"
    }
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status} for ${url}`);
  }

  return response.json();
}

async function getUserUniverses(userId) {
  const universes = [];
  let cursor = "";

  do {
    let url = `${GAMES_API}/v2/users/${userId}/games?accessFilter=2&limit=50&sortOrder=Asc`;

    if (cursor) {
      url += `&cursor=${encodeURIComponent(cursor)}`;
    }

    const decoded = await getJson(url);

    for (const game of decoded.data || []) {
      if (typeof game.id === "number") {
        universes.push(game.id);
      }
    }

    cursor = decoded.nextPageCursor || "";
  } while (cursor);

  return universes;
}

async function getUniverseGamePasses(universeId) {
  const result = [];
  let cursor = "";

  do {
    let url = `${GAMES_API}/v1/games/${universeId}/game-passes?limit=100&sortOrder=Asc`;

    if (cursor) {
      url += `&cursor=${encodeURIComponent(cursor)}`;
    }

    try {
      const decoded = await getJson(url);

      for (const pass of decoded.data || []) {
        if (typeof pass.id === "number") {
          result.push({
            id: pass.id,
            price: Math.max(0, Number(pass.price) || 0)
          });
        }
      }

      cursor = decoded.nextPageCursor || "";
    } catch (error) {
      if (!String(error.message || "").includes("HTTP 404")) {
        console.error(`[gamepasses] universe ${universeId} failed:`, error.message || error);
      }
      break;
    }
  } while (cursor);

  return result;
}

function sortAndDedupe(passes) {
  const seen = new Set();
  const unique = [];

  for (const pass of passes) {
    if (!seen.has(pass.id)) {
      seen.add(pass.id);
      unique.push(pass);
    }
  }

  unique.sort((a, b) => {
    if (a.price === b.price) {
      return a.id - b.id;
    }
    return a.price - b.price;
  });

  return unique;
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Cache-Control", "s-maxage=120, stale-while-revalidate=300");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "GET") {
    return res.status(405).json({
      success: false,
      error: "Method not allowed"
    });
  }

  const userId = Number(req.query.userId);

  if (!Number.isFinite(userId) || userId <= 0) {
    return res.status(400).json({
      success: false,
      error: "Invalid userId"
    });
  }

  try {
    const universes = await getUserUniverses(userId);
    const allPasses = [];

    for (const universeId of universes) {
      const passes = await getUniverseGamePasses(universeId);
      allPasses.push(...passes);
    }

    const passes = sortAndDedupe(allPasses);

    return res.status(200).json({
      success: true,
      userId,
      passes
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message || "Internal error"
    });
  }
}
