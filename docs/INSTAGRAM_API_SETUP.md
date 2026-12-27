# Connect SnapSave to your own Instagram account

SnapSave's Instagram integration uses Meta's official Instagram API with Instagram Login. It can look up media published by the Instagram professional account that you connect. It is **not** a public-post downloader and cannot retrieve arbitrary posts from other accounts.

## Requirements

- An Instagram professional account (Business or Creator).
- A Meta developer app with the Instagram API with Instagram Login product configured.
- An access token granted by the account owner with the `instagram_business_basic` permission.
- The Instagram user ID for that connected professional account.

Meta's current Instagram Login API uses `graph.instagram.com`. Check Meta's current setup and permission requirements before creating or refreshing a token:
- [Instagram API changelog](https://developers.facebook.com/docs/instagram/platform/instagram-api/changelog/)
- [Meta Graph API overview](https://developers.facebook.com/docs/graph-api/overview/)

## Configure Cloudflare Workers

In Cloudflare Dashboard:

1. Open **Workers & Pages** and select the SnapSave Worker.
2. Open **Settings → Variables and Secrets** (or the Functions environment-variable section shown for your project).
3. Add these values for the **Production** environment:
   - `IG_USER_ID` — your own connected Instagram professional account ID.
   - `IG_ACCESS_TOKEN` — the access token. Store this as an encrypted **Secret**, never as a plain variable.
   - `IG_GRAPH_API_VERSION` — optional; set to a currently supported version shown in Meta's documentation. The code currently defaults to `v27.0` (confirm that version remains supported in Meta's docs before production use).
4. Add the same values to **Preview** only if you want to test the integration on preview deployments.
5. Redeploy the Worker after saving the settings.

Do not paste your access token into GitHub, frontend JavaScript, chat, or a public issue. If a token is exposed, revoke it in Meta and create a new one.

## Test

Use a permalink to a post/Reel published by the connected account:

```
https://YOUR-SITE.example/api/instagram/media?url=https%3A%2F%2Fwww.instagram.com%2Freel%2FYOUR_POST_CODE%2F
```

Expected outcomes:
- `200`: a matching media item was found in the connected account.
- `404`: the post is not in the connected account's media list.
- `503`: the Cloudflare secrets have not been configured.
- `502`: Meta rejected the token/permissions or the API is temporarily unavailable.

The media URL supplied by Meta may be temporary and browser download behavior varies by device. This API deliberately does not proxy arbitrary URLs or bypass Instagram access controls. Public third-party posts, private posts, Stories, and content outside the connected account are not supported by this integration.
