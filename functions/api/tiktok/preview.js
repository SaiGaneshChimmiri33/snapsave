// Cloudflare Pages Function: official TikTok oEmbed preview only.
// This endpoint returns an authorized TikTok player URL; it does not extract or download video files.
const HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "public, max-age=300",
  "x-content-type-options": "nosniff"
};

function reply(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: HEADERS });
}

export async function onRequestGet({ request }) {
  const incoming = new URL(request.url);
  const raw = incoming.searchParams.get("url");
  if (!raw || raw.length > 2048) return reply({ error: "Add a valid TikTok video URL." }, 400);

  let videoUrl;
  try { videoUrl = new URL(raw); } catch { return reply({ error: "The TikTok URL is invalid." }, 400); }

  const host = videoUrl.hostname.toLowerCase();
  if (videoUrl.protocol !== "https:" || !["tiktok.com", "www.tiktok.com"].includes(host) ||
      !/^\/@[A-Za-z0-9._-]+\/video\/\d+\/?$/.test(videoUrl.pathname)) {
    return reply({ error: "For preview, use a full TikTok video URL in the format tiktok.com/@creator/video/123… . Short/share links are not supported yet." }, 400);
  }

  try {
    const endpoint = new URL("https://www.tiktok.com/oembed");
    endpoint.searchParams.set("url", videoUrl.href);
    const upstream = await fetch(endpoint.toString(), {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(8000)
    });
    if (!upstream.ok) return reply({ error: "TikTok could not provide an embed for this video. It may be unavailable or embedding may be disabled." }, 502);

    const data = await upstream.json();
    const id = String(data.embed_product_id || "");
    if (data.provider_name !== "TikTok" || data.type !== "video" || !/^\d{8,25}$/.test(id)) {
      return reply({ error: "TikTok did not return a valid video embed." }, 502);
    }

    return reply({
      provider: "TikTok",
      title: typeof data.title === "string" ? data.title.slice(0, 300) : "",
      author: typeof data.author_name === "string" ? data.author_name.slice(0, 100) : "",
      player_url: "https://www.tiktok.com/player/v1/" + id + "?description=1&music_info=1",
      source_url: videoUrl.href
    });
  } catch {
    return reply({ error: "TikTok preview is temporarily unavailable. Please try again later." }, 502);
  }
}
