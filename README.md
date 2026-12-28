
# SnapSave

**Your media. Your downloads. Made simple.**

SnapSave is a modern, responsive web application designed to help users access and download publicly available media from supported platforms, where downloading is permitted.

## ✨ Features

- Clean, modern and mobile-friendly interface
- Simple copy-and-paste link workflow
- Media preview before downloading
- Video and image support where permitted
- Carousel support where permitted
- Fast and user-friendly experience
- Privacy-conscious design
- No social media password required

## 🌐 Planned Platform Support

- Instagram (connected-account media lookup)
- TikTok (official embedded-player preview; no file extraction)
- Facebook (official embedded-player preview; no file extraction)
- YouTube (official embedded-player preview; no file extraction)
- X (Twitter)
- Pinterest
- Reddit

*Platform availability depends on official APIs, platform terms, and permitted access to media.*

## 🛠️ Technology Stack

- Frontend: React + TypeScript
- Styling: Tailwind CSS
- Hosting: Cloudflare Pages
- Backend: Cloudflare Pages Functions
- Version Control: GitHub

## 🚀 Project Status

**Status:** Initial Development

SnapSave is currently under development. Features and platform support will be introduced progressively.

## 🔒 Privacy & Safety

- We do not ask users for social media passwords.
- We do not support bypassing private-account restrictions.
- We do not bypass DRM or other access controls.
- Users must have permission to download and use the content.
- We aim to minimize unnecessary collection and storage of user data.

## ⚖️ Copyright Disclaimer

SnapSave is intended for lawful personal and authorized use.

Users are responsible for ensuring that their downloads comply with applicable copyright laws and the terms of the respective platforms.

SnapSave is an independent project and is not affiliated with, endorsed by, or officially connected to the platforms mentioned above.

## 💰 Future Plans

- Improve platform compatibility
- Add media preview functionality
- Optimize mobile performance
- Introduce SEO-friendly resources
- Explore responsible advertising monetization

## 📄 License

This project is currently proprietary. All rights reserved unless otherwise stated.

---

**SnapSave — Your media. Your downloads. Made simple.**


## Official Instagram account integration

An optional Cloudflare Worker API route can look up posts/Reels published by the connected Instagram professional account using Meta's official Instagram Login API. It does not support arbitrary third-party public URLs or private content.

Setup: see [Instagram API setup](docs/INSTAGRAM_API_SETUP.md). Store `IG_ACCESS_TOKEN` as a Cloudflare encrypted Secret, and configure `IG_USER_ID` and optionally `IG_GRAPH_API_VERSION`. Never put tokens in frontend code or commit them to Git.


## TikTok preview support

SnapSave uses TikTok's official oEmbed endpoint to validate supported full video URLs and display TikTok's own embedded player. This is a preview/watch integration, not a video-download API. Short share URLs are not supported by this first version. The preview endpoint is implemented as a Cloudflare Pages Function at `/api/tiktok/preview`; no TikTok app credentials are required. See [TikTok developer embed documentation](https://developers.tiktok.com/docs/en/embed-player/).


## Facebook video preview support

SnapSave can display Facebook videos through Facebook's official embedded video player when the post is public and the owner allows embedding. The player is a watch/preview integration, not a video-download API. Some links (including private, restricted, removed, or non-embeddable posts) will not load. No scraping or access-control bypass is used.


## YouTube preview support

SnapSave recognizes standard YouTube watch, youtu.be, Shorts, embed, and live video links and displays eligible videos in YouTube's official privacy-enhanced embedded player. This is a watch/preview integration, not a video-download API. Some videos may disable embedding or require sign-in or age verification. No scraping or access-control bypass is used.
