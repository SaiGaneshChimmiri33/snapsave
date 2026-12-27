# Connect SnapSave to your own Instagram account

SnapSave's optional Instagram integration uses Meta's official Instagram API with Instagram Login. It can look up media published by the Instagram professional account you connect. It is **not** a public-post downloader and cannot retrieve arbitrary posts from other accounts.

## Requirements

- An Instagram professional account (Business or Creator).
- A Meta developer app with the Instagram API with Instagram Login product configured.
- An access token granted by the account owner with the required permission (currently documented as `instagram_business_basic`; verify Meta's current requirements).
- The Instagram user ID for that connected professional account.

Meta documentation:
- [Instagram API documentation](https://developers.facebook.com/docs/instagram-platform/)
- [Instagram API changelog](https://developers.facebook.com/docs/instagram-platform/changelog/)

## Configure Cloudflare Pages

1. Open **Cloudflare Dashboard → Workers & Pages**.
2. Select your **SnapSave Pages project**.
3. Open **Settings → Variables and Secrets** (the exact label may vary).
4. Under the **Production** environment, add:
   - `IG_USER_ID` — a plain-text variable containing your connected professional account's Instagram user ID.
   - `IG_ACCESS_TOKEN` — an encrypted **Secret**, never a plain-text variable.
   - `IG_GRAPH_API_VERSION` — optional; set a currently supported version from Meta's documentation. The code defaults to `v27.0`; verify that version is supported before use.
5. Save the settings and trigger a new deployment so the Pages Function receives the values.

Add the same values to the **Preview** environment only if you want to test preview deployments. Do not paste the access token into GitHub, frontend JavaScript, chat, or a public issue. If a token is exposed, revoke it in Meta and create a new one.

## Pages project build settings

For this repository's current static site:
- Framework preset: **None**
- Build command: leave blank
- Build output directory: `public`
- Root directory: repository root

The API endpoint is implemented as a Pages Function at `functions/api/instagram/media.js), which maps to `/api/instagram/media`. The repository's `wrangler.jsonc` uses `pages_build_output_dir` for Pages tooling. Do not deploy this project using `wrangler deploy`; that command deploys a Worker, not this Pages Git integration setup.

## Test

After deployment, open this endpoint with a permalink to a post/Reel published by the connected account:

```
https://YOUR-SITE.example/api/instagram/media?url=https%3A%2F%2Fwww.instagram.com%2Freel%2FYOUR_POST_CODE%2F
```

Expected outcomes:
- `200`: a matching media item was found in the connected account.
- `404`: the post is not in the connected account's media list.
- `503`: the Pages environment values have not been configured.
- `502`: Meta rejected the token/permissions or the API is temporarily unavailable.

Meta's media URLs may be temporary, and browser download behavior varies by device. This integration does not proxy arbitrary URLs or bypass Instagram access controls. Public third-party posts, private posts, Stories, and content outside the connected account are not supported.
