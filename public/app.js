const input = document.querySelector("#media-url");
const button = document.querySelector("#check-link");
const pasteButton = document.querySelector("#paste-link");
const message = document.querySelector("#form-message");
const resultPanel = document.querySelector("#result-panel");
const resultTitle = document.querySelector("#result-title");
const resultDescription = document.querySelector("#result-description");
const resultAction = document.querySelector("#result-action");
const resultNote = document.querySelector("#result-note");
const videoPreview = document.querySelector("#media-preview");
const imagePreview = document.querySelector("#image-preview");
const downloadButton = document.querySelector("#download-video");
const mediaGallery = document.querySelector("#media-gallery");

const MAX_FILE_BYTES = 120 * 1024 * 1024;
let activeObjectUrl = null;

const HISTORY_KEY = "snapsave_recent_activity_v1";
const HISTORY_LIMIT = 10;
const historySection = document.createElement("section");
historySection.className = "snapsave-history";
historySection.setAttribute("aria-label", "Recent activity");
historySection.style.cssText = "max-width:690px;margin:18px auto 0;padding:16px 18px;border:1px solid #e9e8f0;border-radius:14px;background:#fff;text-align:left";
historySection.innerHTML = '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px"><strong style="font:700 14px Manrope,sans-serif">Recent activity</strong><button type="button" id="clear-history" style="border:0;background:#f0edff;color:#6046df;padding:8px 11px;border-radius:9px;font:600 11px DM Sans,sans-serif;cursor:pointer">Clear history</button></div><p id="history-empty" style="font:12px/1.6 DM Sans,sans-serif;color:#777789;margin:10px 0 0">Your recent links will appear here on this device.</p><ul id="history-list" style="list-style:none;padding:0;margin:8px 0 0"></ul><p style="font:11px/1.5 DM Sans,sans-serif;color:#9291a1;margin:10px 0 0">Stored only in this browser. SnapSave does not upload this history.</p>';
resultPanel.insertAdjacentElement("afterend", historySection);

function readHistory() {
  try {
    const value = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    return Array.isArray(value) ? value.filter(item => {
      if (!item || typeof item.url !== "string" || item.url.length > 2048 || typeof item.label !== "string") return false;
      try {
        const url = new URL(item.url);
        return url.protocol === "https:" && !url.username && !url.password && item.label.length <= 60 && Number.isFinite(Date.parse(item.time));
      } catch { return false; }
    }) : [];
  } catch { return []; }
}

function renderHistory() {
  const list = historySection.querySelector("#history-list");
  const empty = historySection.querySelector("#history-empty");
  const items = readHistory();
  list.replaceChildren();
  empty.hidden = items.length > 0;
  for (const item of items) {
    const li = document.createElement("li");
    li.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 0;border-top:1px solid #f0eff5";
    const info = document.createElement("div");
    info.style.cssText = "min-width:0";
    const label = document.createElement("strong");
    label.textContent = item.label;
    label.style.cssText = "display:block;font:600 12px DM Sans,sans-serif;color:#171725";
    const time = document.createElement("span");
    time.textContent = new Date(item.time).toLocaleString();
    time.style.cssText = "display:block;margin-top:3px;font:11px DM Sans,sans-serif;color:#9291a1";
    info.append(label, time);
    const link = document.createElement("a");
    link.href = item.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "Open ↗";
    link.style.cssText = "flex:0 0 auto;color:#7057ed;font:600 11px DM Sans,sans-serif";
    li.append(info, link);
    list.append(li);
  }
}

function addHistory(url, label) {
  try {
    const items = readHistory().filter(item => item.url !== url);
    items.unshift({ url, label, time: Date.now() });
    localStorage.setItem(HISTORY_KEY, JSON.stringify(items.slice(0, HISTORY_LIMIT)));
    renderHistory();
  } catch {
    message.textContent = "This browser could not save recent activity. You can still use SnapSave normally.";
  }
}

historySection.querySelector("#clear-history").addEventListener("click", () => {
  try { localStorage.removeItem(HISTORY_KEY); } catch {}
  renderHistory();
});
renderHistory();

const platforms = [
  { name: "Instagram", domains: ["instagram.com"] },
  { name: "Facebook", domains: ["facebook.com", "fb.watch"] },
  { name: "YouTube", domains: ["youtube.com", "youtu.be"] },
  { name: "TikTok", domains: ["tiktok.com", "vm.tiktok.com", "vt.tiktok.com"] },
  { name: "Pinterest", domains: ["pinterest.com", "pin.it"] },
  { name: "X", domains: ["x.com", "twitter.com"] }
];

document.querySelector("#year").textContent = new Date().getFullYear();

function detectPlatform(url) {
  const host = url.hostname.toLowerCase();
  return platforms.find(platform =>
    platform.domains.some(domain => host === domain || host.endsWith("." + domain))
  ) || null;
}

function resetMainButtonLabel() {
  let platformName = "";
  try {
    platformName = detectPlatform(new URL(input.value.trim()))?.name || "";
  } catch {}
  const isPreviewOnly = ["TikTok", "Facebook", "YouTube"].includes(platformName);
  const needsIntegration = ["Pinterest", "X"].includes(platformName);
  button.innerHTML = isPreviewOnly
    ? 'Preview Video <span>▶</span>'
    : needsIntegration
      ? 'Check Link <span>↗</span>'
      : 'Download <span>↓</span>';
}

function clearPreview() {
  mediaGallery.replaceChildren();
  mediaGallery.hidden = true;
  videoPreview.pause();
  videoPreview.hidden = true;
  videoPreview.removeAttribute("src");
  imagePreview.hidden = true;
  imagePreview.removeAttribute("src");
  downloadButton.hidden = true;
  downloadButton.removeAttribute("href");
  downloadButton.removeAttribute("download");
  if (activeObjectUrl) {
    URL.revokeObjectURL(activeObjectUrl);
    activeObjectUrl = null;
  }
}

function showResult(title, description, note, sourceUrl, actionLabel = "Open original source ↗") {
  clearPreview();
  resultTitle.textContent = title;
  resultDescription.textContent = description;
  resultNote.textContent = note;
  resultAction.hidden = !sourceUrl;
  if (sourceUrl) {
    resultAction.href = sourceUrl;
    resultAction.textContent = actionLabel;
  }
  resultPanel.hidden = false;
}

function safeFilename(value) {
  return (value || "snapsave-download")
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_")
    .replace(/\s+/g, " ")
    .slice(0, 120);
}

function extensionFor(type) {
  const map = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",
    "image/avif": ".avif",
    "video/mp4": ".mp4",
    "video/webm": ".webm",
    "video/quicktime": ".mov",
    "video/ogg": ".ogv"
  };
  return map[type] || "";
}

function filenameFromResponse(response, url, type) {
  const disposition = response.headers.get("content-disposition") || "";
  const encoded = disposition.match(/filename\*=UTF-8''([^;]+)/i);
  const plain = disposition.match(/filename="?([^";]+)"?/i);
  let name = encoded?.[1] ? decodeURIComponent(encoded[1]) : plain?.[1];
  if (!name) {
    const last = url.pathname.split("/").filter(Boolean).pop() || "snapsave-download";
    try { name = decodeURIComponent(last); } catch { name = last; }
  }
  name = safeFilename(name);
  if (!/\.[a-z0-9]{2,5}$/i.test(name)) name += extensionFor(type);
  return name;
}

async function downloadDirectMedia(url) {
  button.disabled = true;
  button.textContent = "Checking…";
  message.textContent = "Checking whether the media file can be accessed…";

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 60000);

  try {
    const response = await fetch(url.href, {
      mode: "cors",
      credentials: "omit",
      redirect: "follow",
      signal: controller.signal
    });
    if (!response.ok) throw new Error("The media host returned HTTP " + response.status + ".");
    const type = (response.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
    const isVideo = type.startsWith("video/");
    const isImage = type.startsWith("image/");
    if (!isVideo && !isImage) {
      throw new Error("The link did not return a supported image or video file.");
    }

    const declaredSize = Number(response.headers.get("content-length") || 0);
    if (declaredSize > MAX_FILE_BYTES) {
      throw new Error("This file is larger than the 120 MB browser limit.");
    }

    let blob;
    if (response.body && response.body.getReader) {
      const reader = response.body.getReader();
      const chunks = [];
      let received = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        received += value.byteLength;
        if (received > MAX_FILE_BYTES) {
          await reader.cancel();
          throw new Error("This file is larger than the 120 MB browser limit.");
        }
        const percent = declaredSize ? Math.min(99, Math.round(received / declaredSize * 100)) : null;
        button.textContent = percent === null ? "Receiving…" : "Receiving " + percent + "%";
        message.textContent = percent === null
          ? "Receiving media… " + Math.round(received / 1024 / 1024) + " MB"
          : "Receiving media… " + percent + "%";
      }
      blob = new Blob(chunks, { type });
    } else {
      blob = await response.blob();
    }
    if (!blob.size || blob.size > MAX_FILE_BYTES) {
      throw new Error(blob.size ? "This file is larger than the 120 MB browser limit." : "The media file is empty.");
    }

    const blobType = (blob.type || type).split(";")[0].toLowerCase();
    if (!(blobType.startsWith("image/") || blobType.startsWith("video/"))) {
      throw new Error("The downloaded file could not be verified as image or video media.");
    }

    const filename = filenameFromResponse(response, url, blobType);
    showResult(
      isVideo ? "Video ready" : "Image ready",
      "SnapSave accessed a direct media file.",
      "Preview the file below and use Download File to save it. Only download content you own or are authorized to use.",
      url.href,
      "Open media source ↗"
    );

    activeObjectUrl = URL.createObjectURL(blob);
    if (isVideo) {
      videoPreview.src = activeObjectUrl;
      videoPreview.hidden = false;
    } else {
      imagePreview.src = activeObjectUrl;
      imagePreview.hidden = false;
    }
    downloadButton.href = activeObjectUrl;
    downloadButton.download = filename;
    downloadButton.textContent = "Download File ↓";
    downloadButton.hidden = false;
    message.textContent = "Media file is ready.";
    addHistory(url.href, (isVideo ? "Video" : "Image") + " ready");
  } catch (error) {
    const timedOut = error.name === "AbortError";
    const detail = timedOut
      ? "The request took longer than 60 seconds and was stopped. Try a smaller file or a faster source."
      : error.message;
    showResult(
      "Direct download unavailable",
      "The media host did not allow SnapSave to retrieve this file.",
      detail + " This can happen when the host blocks browser requests (CORS), requires a sign-in, or does not expose a direct media file. Try a direct file URL from a source you control or have permission to use.",
      url.href,
      "Open source ↗"
    );
    message.textContent = timedOut ? "The request timed out. Please try again." : "Could not retrieve this media file.";
  } finally {
    clearTimeout(timeoutId);
    button.disabled = false;
    resetMainButtonLabel();
  }
}


async function lookupOwnedInstagramPost(url) {
  button.disabled = true;
  button.textContent = "Checking…";
  message.textContent = "Checking the connected Instagram account…";
  try {
    const endpoint = "/api/instagram/media?url=" + encodeURIComponent(url.href);
    const response = await fetch(endpoint, { headers: { accept: "application/json" } });
    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
      const error = new Error(payload.error || "Instagram media lookup failed.");
      error.code = payload.code || "";
      throw error;
    }

    const media = payload.media;
    const assets = Array.isArray(media?.assets) ? media.assets : [];
    if (!assets.length) throw new Error("The connected account returned no downloadable media for this post.");

    showResult(
      "Your Instagram media was found",
      "This post belongs to the Instagram account connected to SnapSave.",
      media.media_type === "CAROUSEL_ALBUM"
        ? "This carousel contains " + assets.length + " item(s). Open an individual media file to save it. Media links are supplied by Meta and may expire."
        : "Open the media file below to save it. Media links are supplied by Meta and may expire.",
      media.permalink,
      "Open original Instagram post ↗"
    );

    mediaGallery.replaceChildren();
    for (const [index, asset] of assets.entries()) {
      if (!asset.media_url || !asset.media_url.startsWith("https://")) continue;
      const card = document.createElement("article");
      card.className = "media-gallery-item";

      const label = document.createElement("p");
      label.className = "media-gallery-label";
      label.textContent = "Media " + (index + 1) + " · " + String(asset.media_type || "FILE").replaceAll("_", " ").toLowerCase();

      let preview;
      if (String(asset.media_type).includes("VIDEO")) {
        preview = document.createElement("video");
        preview.controls = true;
        preview.playsInline = true;
      } else {
        preview = document.createElement("img");
        preview.alt = "Instagram media item " + (index + 1);
        preview.loading = "lazy";
      }
      preview.src = asset.media_url;
      preview.className = "media-gallery-preview";

      const link = document.createElement("a");
      link.className = "media-gallery-download";
      link.href = asset.media_url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "Open media file ↗";

      card.append(label, preview, link);
      mediaGallery.append(card);
    }

    if (!mediaGallery.children.length) {
      resultNote.textContent = "Meta confirmed the post belongs to your connected account, but did not return a usable media URL. Check API permissions and media availability.";
    } else {
      mediaGallery.hidden = false;
      message.textContent = "Your connected Instagram media is ready.";
      addHistory(media.permalink || url.href, "Instagram media ready");
    }
  } catch (error) {
    const configured = error.code === "INSTAGRAM_NOT_CONFIGURED";
    const notInConnectedAccount = error.code === "MEDIA_NOT_IN_CONNECTED_ACCOUNT";
    const path = url.pathname.toLowerCase();
    const contentType = path.includes("/reel/") ? "Instagram Reel" : path.includes("/tv/") ? "Instagram video" : path.includes("/p/") ? "Instagram post" : "Instagram link";
    const publicLinkMessage = "Instagram's official API does not offer a general-purpose download endpoint for posts from arbitrary accounts. A public post URL is not the same as a direct video-file URL. SnapSave will not bypass sign-in, private-account, DRM or anti-bot restrictions. If you own this media or have permission, use a direct media-file URL from a source that permits access.";
    showResult(
      configured ? contentType + " recognized" : notInConnectedAccount ? contentType + " recognized" : "Instagram media unavailable",
      configured
        ? "The link is valid, but automatic retrieval is only available for media published by the Instagram account connected to SnapSave."
        : notInConnectedAccount
          ? "This post was not found in the media published by the Instagram account connected to SnapSave."
          : "SnapSave could not retrieve this media through Meta's official API.",
      publicLinkMessage + (configured ? " To enable your own-account integration, configure IG_USER_ID and the encrypted IG_ACCESS_TOKEN in Cloudflare Pages. This still will not unlock downloads from arbitrary accounts." : ""),
      url.href,
      "Open original Instagram post ↗"
    );
    message.textContent = contentType + " recognized. Automatic retrieval is not available for this account.";
  } finally {
    button.disabled = false;
    resetMainButtonLabel();
  }
}

async function previewTikTokVideo(url) {
  button.disabled = true;
  button.textContent = "Checking…";
  message.textContent = "Requesting an official TikTok video preview…";
  try {
    const response = await fetch("/api/tiktok/preview?url=" + encodeURIComponent(url.href), {
      headers: { accept: "application/json" }
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error || "TikTok preview is unavailable.");

    clearPreview();
    resultTitle.textContent = "TikTok video recognized";
    resultDescription.textContent = payload.title
      ? payload.title
      : "TikTok provided an official embedded video player.";
    resultNote.textContent = "Watch the video in TikTok's official player below. SnapSave does not extract a downloadable file from TikTok. If you are the creator, use TikTok's own download controls where available, or use a media file you own and are authorized to download.";
    resultAction.hidden = false;
    resultAction.href = payload.source_url;
    resultAction.textContent = "Open original TikTok video ↗";

    const frame = document.createElement("iframe");
    frame.src = payload.player_url;
    frame.title = "TikTok video player";
    frame.loading = "lazy";
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    frame.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture; web-share";
    frame.allowFullscreen = true;
    frame.setAttribute("sandbox", "allow-scripts allow-same-origin allow-presentation");
    frame.style.cssText = "display:block;width:100%;max-width:360px;height:640px;margin:16px auto;border:0;border-radius:12px;background:#111";
    mediaGallery.replaceChildren(frame);
    mediaGallery.hidden = false;
    resultPanel.hidden = false;
    message.textContent = "TikTok preview is ready. Video download is not provided by this embed service.";
    addHistory(payload.source_url || url.href, "TikTok preview");
  } catch (error) {
    showResult(
      "TikTok preview unavailable",
      "SnapSave could not load an official embed for this link.",
      (error.message || "Please check the URL and try again.") + " Use a full TikTok video URL, not a shortened share link. SnapSave will not bypass TikTok access controls.",
      url.href,
      "Open original TikTok video ↗"
    );
    message.textContent = "TikTok preview could not be loaded.";
  } finally {
    button.disabled = false;
    resetMainButtonLabel();
  }
}

function previewFacebookVideo(url) {
  clearPreview();
  resultTitle.textContent = "Facebook video recognized";
  resultDescription.textContent = "SnapSave is opening Facebook's official embedded video player.";
  resultNote.textContent = "If the video owner allows embedding and the post is publicly accessible, you can watch it here. This official player does not provide a downloadable video file. Use Facebook's own download controls where available, or a direct media file you own or are authorized to download.";
  resultAction.hidden = false;
  resultAction.href = url.href;
  resultAction.textContent = "Open original Facebook video ↗";

  const frame = document.createElement("iframe");
  const embedUrl = new URL("https://www.facebook.com/plugins/video.php");
  embedUrl.searchParams.set("href", url.href);
  embedUrl.searchParams.set("show_text", "false");
  embedUrl.searchParams.set("width", "500");
  frame.src = embedUrl.href;
  frame.title = "Facebook video player";
  frame.loading = "lazy";
  frame.referrerPolicy = "strict-origin-when-cross-origin";
  frame.allow = "autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share";
  frame.allowFullscreen = true;
  frame.style.cssText = "display:block;width:100%;max-width:500px;height:320px;margin:16px auto;border:0;border-radius:12px;background:#111";
  mediaGallery.replaceChildren(frame);
  mediaGallery.hidden = false;
  resultPanel.hidden = false;
  message.textContent = "Facebook player loaded. Downloading a video file is not provided by this embed.";
  addHistory(url.href, "Facebook preview");
}

function previewYouTubeVideo(url) {
  const host = url.hostname.toLowerCase();
  let videoId = "";
  if (host === "youtu.be") videoId = url.pathname.split("/").filter(Boolean)[0] || "";
  else if (host === "youtube.com" || host.endsWith(".youtube.com")) {
    if (url.pathname === "/watch") videoId = url.searchParams.get("v") || "";
    else { const parts = url.pathname.split("/").filter(Boolean); if (["shorts", "embed", "live"].includes(parts[0])) videoId = parts[1] || ""; }
  }
  if (!/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
    showResult("YouTube link recognized", "SnapSave could not identify a standard YouTube video ID.", "Use a youtube.com/watch, youtu.be, /shorts/, or /live/ link. The official player previews eligible videos but does not provide a downloadable file.", url.href, "Open original YouTube video ↗");
    message.textContent = "Please check the YouTube link.";
    return;
  }
  clearPreview();
  resultTitle.textContent = "YouTube video recognized";
  resultDescription.textContent = "Watch this video using YouTube's official embedded player.";
  resultNote.textContent = "This is an official preview only, not a video-file download. Some videos may block embedding, require sign-in, be age-restricted, or be unavailable in your region. Use YouTube's own download feature where available, or a media file you own and are authorized to download.";
  resultAction.hidden = false;
  resultAction.href = "https://www.youtube.com/watch?v=" + videoId;
  resultAction.textContent = "Open original YouTube video ↗";
  const frame = document.createElement("iframe");
  frame.src = "https://www.youtube-nocookie.com/embed/" + videoId;
  frame.title = "YouTube video player";
  frame.loading = "lazy";
  frame.referrerPolicy = "strict-origin-when-cross-origin";
  frame.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
  frame.allowFullscreen = true;
  frame.style.cssText = "display:block;width:100%;max-width:720px;aspect-ratio:16/9;margin:16px auto;border:0;border-radius:12px;background:#111";
  mediaGallery.replaceChildren(frame);
  mediaGallery.hidden = false;
  resultPanel.hidden = false;
  message.textContent = "YouTube preview is ready. Video download is not provided by the embedded player.";
  addHistory("https://www.youtube.com/watch?v=" + videoId, "YouTube preview");
}

button.addEventListener("click", async () => {
  const raw = input.value.trim();
  clearPreview();
  resultPanel.hidden = true;

  if (!raw) {
    message.textContent = "Paste a media link to get started.";
    input.focus();
    return;
  }
  if (raw.length > 2048) {
    message.textContent = "This link is too long. Please use a URL under 2,048 characters.";
    return;
  }

  let url;
  try { url = new URL(raw); } catch {
    message.textContent = "Please enter a valid full URL.";
    return;
  }

  if (url.protocol !== "https:" || url.username || url.password) {
    message.textContent = "Please use a secure HTTPS link without embedded login details.";
    return;
  }

  const platform = detectPlatform(url);
  const isPreviewOnly = ["TikTok", "Facebook", "YouTube"].includes(platform?.name);
  const needsIntegration = ["Pinterest", "X"].includes(platform?.name);
  button.innerHTML = isPreviewOnly
    ? 'Preview Video <span>▶</span>'
    : needsIntegration
      ? 'Check Link <span>↗</span>'
      : 'Download <span>↓</span>';
  message.textContent = platform ? platform.name + " link detected." : "Checking media link…";

  if (platform?.name === "Instagram") {
    await lookupOwnedInstagramPost(url);
    return;
  }

  if (platform?.name === "TikTok") {
    await previewTikTokVideo(url);
    return;
  }

  if (platform?.name === "Facebook") {
    previewFacebookVideo(url);
    return;
  }

  if (platform?.name === "YouTube") {
    previewYouTubeVideo(url);
    return;
  }

  if (platform) {
    showResult(
      platform.name + " link detected",
      "This platform's authorized integration is not connected yet.",
      "A platform post URL cannot be treated as a direct media file. SnapSave will only enable downloads through an authorized source or a direct media URL that permits browser access.",
      url.href
    );
    message.textContent = platform.name + " integration is not available yet.";
    return;
  }

  await downloadDirectMedia(url);
});

if (pasteButton) {
  pasteButton.addEventListener("click", async () => {
    try {
      if (!navigator.clipboard?.readText) throw new Error("Clipboard access is not available in this browser.");
      const pasted = (await navigator.clipboard.readText()).trim();
      if (!pasted) throw new Error("Your clipboard is empty. Copy a link first.");
      input.value = pasted;
      resetMainButtonLabel();
      input.focus();
      message.textContent = "Link pasted. Tap the button to check it.";
    } catch (error) {
      message.textContent = error.message || "Could not read the clipboard. Press and hold the field to paste manually.";
      input.focus();
    }
  });
}

input.addEventListener("input", () => {
  resetMainButtonLabel();
  if (input.value.length > 2048) message.textContent = "This link is too long. Please check the URL.";
});

input.addEventListener("keydown", event => {
  if (event.key === "Enter") button.click();
});

window.addEventListener("pagehide", () => {
  if (activeObjectUrl) URL.revokeObjectURL(activeObjectUrl);
});
