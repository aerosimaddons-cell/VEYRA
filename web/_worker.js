const TMDB_BASE = "https://api.themoviedb.org/3";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store"
    }
  });
}

function isAllowed(path) {
  if (["/trending/all/day", "/movie/popular", "/tv/popular", "/search/multi", "/movie/top_rated", "/tv/top_rated", "/movie/upcoming", "/movie/now_playing", "/movie/genre/list", "/tv/genre/list", "/discover/movie", "/discover/tv", "/watch/providers/movie", "/watch/providers/tv"].includes(path)) return true;
  return /^\/(movie|tv)\/\d+(?:\/(watch\/providers|similar|season\/\d+))?$/.test(path);
}

// VEYRA Live TV: official offside.st embeds only.
const OFFSIDE = "https://offside.st/api/v1/public/matches";
const CACHE_KEY = "https://veyra-cache.invalid/offside-matches-v1";
async function liveMatches(request, ctx) {
  if (request.method !== "GET") return json({error:"Method not allowed"},405);
  const cache = caches.default;
  const key = new Request(CACHE_KEY);
  const saved = await cache.match(key);
  let record = saved ? await saved.json() : null;
  const now = Date.now();
  const respond = r => json({matches:r.data?.matches || [], updated_at:r.data?.updated_at || null, stale:now-r.at>=30000, retry_after:Math.max(0,Math.ceil((r.next-now)/1000)), error:r.error || null},r.data?200:503);
  if (record && now < record.next) return respond(record);
  try {
    const headers = {Accept:"application/json"};
    if (record?.etag) headers["If-None-Match"] = record.etag;
    const res = await fetch(OFFSIDE,{headers});
    if (res.status === 304 && record?.data) {
      record = {...record,at:now,next:now+30000,error:null};
    } else if (res.ok) {
      const data = await res.json();
      if (!Array.isArray(data.matches)) throw Error("Invalid response");
      record = {data,etag:res.headers.get("etag"),at:now,next:now+30000};
    } else {
      const retry = Number(res.headers.get("retry-after")) || 30;
      record = {...record,at:record?.at || 0,next:now+Math.max(30,retry)*1000,error:"Live feed temporarily unavailable"};
    }
  } catch {
    record = {...record,at:record?.at || 0,next:now+30000,error:"Live feed temporarily unavailable"};
  }
  // Retain last good data across transient errors; Cache API is per Cloudflare location.
  await cache.put(key,new Response(JSON.stringify(record),{headers:{"Content-Type":"application/json","Cache-Control":"public, max-age=86400"}}));
  return respond(record);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/live-matches") return liveMatches(request, env);
    if (url.pathname === "/api/tmdb") {
      if (request.method !== "GET") return json({ error: "Method not allowed." }, 405);
      if (!env.TMDB_API_KEY) {
        return json({ error: "TMDB_API_KEY secret is missing. Add it in Cloudflare Pages Settings → Variables and Secrets." }, 503);
      }

      const path = url.searchParams.get("path") || "";
      if (!isAllowed(path)) return json({ error: "Unsupported TMDB endpoint." }, 400);

      const target = new URL(TMDB_BASE + path);
      for (const [key, value] of url.searchParams.entries()) {
        if (key !== "path" && ["query", "include_adult", "append_to_response", "language", "page", "with_genres", "sort_by", "primary_release_year", "first_air_date_year", "vote_average.gte", "vote_count.gte", "with_original_language", "watch_region", "with_watch_providers", "with_watch_monetization_types", "primary_release_date.gte", "primary_release_date.lte", "first_air_date.gte", "first_air_date.lte"].includes(key)) {
          target.searchParams.set(key, value.slice(0, 300));
        }
      }
      target.searchParams.set("api_key", env.TMDB_API_KEY);

      try {
        const upstream = await fetch(target.toString(), {
          headers: { "Accept": "application/json" }
        });
        const body = await upstream.text();
        return new Response(body, {
          status: upstream.status,
          headers: {
            "content-type": "application/json; charset=utf-8",
            "cache-control": "public, max-age=300"
          }
        });
      } catch {
        return json({ error: "TMDB could not be reached. Try again shortly." }, 502);
      }
    }

    // All non-API requests are served from the Pages static asset store.
    return env.ASSETS.fetch(request);
  }
};
