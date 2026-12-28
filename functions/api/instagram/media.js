// Cloudflare Pages Function: authorized media lookup for the connected Instagram account.
// Required Pages environment values: IG_ACCESS_TOKEN (Secret), IG_USER_ID (Variable).
// Optional Pages variable: IG_GRAPH_API_VERSION (defaults to v27.0).
const JSON_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
  "x-content-type-options": "nosniff"
};

function reply(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

function normalizePath(value) {
  try {
    const url = new URL(value);
    return url.pathname.replace(/\/+$/, "") || "/";
  } catch {
    return "";
  }
}

export async function onRequestGet({ request, env }) {
  const incoming = new URL(request.url);
  const postUrl = incoming.searchParams.get("url");

  if (!postUrl || postUrl.length > 2048) {
    return reply({ error: "Add a valid Instagram post or Reel URL." }, 400);
  }

  let parsed;
  try {
    parsed = new URL(postUrl);
  } catch {
    return reply({ error: "The supplied URL is not valid." }, 400);
  }

  if (
    parsed.protocol !== "https:" ||
    !["instagram.com", "www.instagram.com"].includes(parsed.hostname.toLowerCase()) ||
    !/^\/(p|reel|tv)\/[A-Za-z0-9_-]+\/?$/.test(parsed.pathname)
  ) {
    return reply({ error: "Only Instagram post, Reel, and video URLs are supported." }, 400);
  }

  if (!env.IG_ACCESS_TOKEN || !env.IG_USER_ID) {
    return reply({
      error: "Instagram's official API is not configured yet.",
      code: "INSTAGRAM_NOT_CONFIGURED"
    }, 503);
  }

  const version = (env.IG_GRAPH_API_VERSION || "v27.0").replace(/^v?/, "v");
  if (!/^v\d+\.\d+$/.test(version)) {
    return reply({ error: "The configured Instagram API version is invalid." }, 500);
  }

  const fields = "id,caption,media_type,media_url,permalink,thumbnail_url,timestamp,children{ id,media_type,media_url,thumbnail_url }";
  const apiUrl = new URL(`https://graph.instagram.com/${version}/${encodeURIComponent(env.IG_USER_ID)}/media`);
  apiUrl.searchParams.set("fields", fields);
  apiUrl.searchParams.set("limit", "100");
  apiUrl.searchParams.set("access_token", env.IG_ACCESS_TOKEN);

  try {
    const upstream = await fetch(apiUrl.toString(), {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(10000)
    });
    const payload = await upstream.json();

    if (!upstream.ok || payload.error) {
      // Never return the upstream response verbatim; it can contain sensitive details.
      return reply({
        error: "Instagram could not verify this account's media. Check the token, permissions, and account setup.",
        code: "INSTAGRAM_API_ERROR"
      }, 502);
    }

    const wantedPath = normalizePath(parsed.href);
    const match = (payload.data || []).find(item =>
      item.permalink && normalizePath(item.permalink) === wantedPath
    );

    if (!match) {
      return reply({
        error: "This post was not found among the media available to the connected Instagram account.",
        code: "MEDIA_NOT_IN_CONNECTED_ACCOUNT"
      }, 404);
    }

    const assets = match.media_type === "CAROUSEL_ALBUM"
      ? (match.children?.data || [])
      : [match];

    const safeAssets = assets.map(asset => ({
      id: asset.id,
      media_type: asset.media_type,
      media_url: typeof asset.media_url === "string" && asset.media_url.startsWith("https://") ? asset.media_url : null,
      thumbnail_url: typeof asset.thumbnail_url === "string" && asset.thumbnail_url.startsWith("https://") ? asset.thumbnail_url : null
    }));

    return reply({
      media: {
        id: match.id,
        media_type: match.media_type,
        permalink: match.permalink,
        caption: match.caption || "",
        timestamp: match.timestamp || null,
        assets: safeAssets
      }
    });
  } catch {
    return reply({ error: "Instagram is temporarily unavailable. Please try again later." }, 502);
  }
}
