import { onRequestGet as instagramMediaGet } from "./functions/api/instagram/media.js";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/instagram/media") {
      if (request.method !== "GET") {
        return new Response(JSON.stringify({ error: "Method not allowed." }), {
          status: 405,
          headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "allow": "GET" }
        });
      }
      return instagramMediaGet({ request, env, params: {} });
    }

    return env.ASSETS.fetch(request);
  }
};
