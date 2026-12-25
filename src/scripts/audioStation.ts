declare const Chart: any;

const LB_USER = import.meta.env.PUBLIC_LISTENBRAINZ_USER || "yogip45";
const LB_BASE = "https://api.listenbrainz.org/1";
const MB_BASE = "https://musicbrainz.org/ws/2";
const CHART_JS_CDN = "https://cdn.jsdelivr.net/npm/chart.js";

let allTracks: any[] = [];
let currentPage = 1;
const tracksPerPage = 7;
let genreChart: any = null;
let lastGenreData: { labels: string[]; values: number[] } | null = null;

let collageType: "albums" | "artists" = "albums";
let collagePeriod = "1month";
let currentCollageItems: any[] = [];

let frequencyChart: any = null;
let freqDailyData: { labels: string[]; values: number[] } | null = null;
let freqHourlyData: { labels: string[]; values: number[] } | null = null;
let freqMode: "daily" | "hourly" = "daily";

let dashboardTimer: ReturnType<typeof setInterval> | null = null;
let themeObserver: MutationObserver | null = null;
let activeRunId = 0;

interface TrackMediaInfo {
  cover: string;
  previewUrl: string | null;
}

const imageCache: Record<string, string> = {};
const trackMediaCache: Record<string, TrackMediaInfo> = {};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const $id = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T | null;

const isAudioPage = () => Boolean($id("track-name") && $id("collage-grid"));

// --- CHART.JS LAZY LOADER ---
let chartJsPromise: Promise<boolean> | null = null;

function ensureChartJs(): Promise<boolean> {
  if (typeof (window as any).Chart !== "undefined") {
    return Promise.resolve(true);
  }
  if (chartJsPromise) return chartJsPromise;

  chartJsPromise = new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${CHART_JS_CDN}"]`);
    if (existing) {
      existing.addEventListener("load", () => resolve(true), { once: true });
      existing.addEventListener("error", () => resolve(false), { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = CHART_JS_CDN;
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });

  return chartJsPromise;
}

// --- TAB ACTIVE STATE HELPER ---
function setActiveTab(group: NodeListOf<HTMLButtonElement>, activeBtn: HTMLButtonElement) {
  group.forEach((btn) => {
    const isActive = btn === activeBtn;
    btn.classList.toggle("active", isActive);
    btn.classList.toggle("border-accent", isActive);
    btn.classList.toggle("text-brown-dark", isActive);
    btn.classList.toggle("font-medium", isActive);
    btn.classList.toggle("border-transparent", !isActive);
    btn.classList.toggle("text-brown-muted", !isActive);
  });
}

// --- AUDIO PREVIEW PLAYER STATE ---
let previewAudio: HTMLAudioElement | null = null;
let activePreviewUrl: string | null = null;

function syncPreviewButtons() {
  const isPlaying = Boolean(previewAudio && !previewAudio.paused && activePreviewUrl);

  document.querySelectorAll<HTMLButtonElement>("[data-preview-url]").forEach((btn) => {
    const url = btn.dataset.previewUrl || "";
    const isThisActive = isPlaying && url === activePreviewUrl;
    const iconEl = btn.querySelector("i");
    const labelEl = btn.querySelector(".preview-label");

    if (iconEl) {
      iconEl.className = isThisActive
        ? "fa-solid fa-pause text-[0.62rem]"
        : "fa-solid fa-play text-[0.62rem]";
    }
    if (labelEl) {
      labelEl.textContent = isThisActive ? "Pause" : "Preview";
    }
    btn.classList.toggle("border-accent", isThisActive);
    btn.classList.toggle("text-accent", isThisActive);
    btn.classList.toggle("bg-accent-soft", isThisActive);
  });

  const barToggleIcon = $id("miniPlayerToggleIcon");
  if (barToggleIcon) {
    barToggleIcon.className = isPlaying
      ? "fa-solid fa-pause text-[0.65rem]"
      : "fa-solid fa-play text-[0.65rem]";
  }
}

function stopPreviewPlayer(hideBar = false) {
  if (previewAudio) {
    previewAudio.pause();
    previewAudio.currentTime = 0;
  }
  activePreviewUrl = null;
  syncPreviewButtons();

  if (hideBar) {
    const bar = $id("audioPreviewBar");
    bar?.classList.add("translate-y-24", "opacity-0", "pointer-events-none");
  }
}

function attachImgFallback(img: HTMLImageElement, fallback: string) {
  img.addEventListener(
    "error",
    () => {
      img.src = fallback;
    },
    { once: true },
  );
}

function toggleTrackPreview(previewUrl: string, title: string, artist: string, cover: string) {
  if (!previewUrl) return;

  if (!previewAudio) {
    previewAudio = new Audio();
    previewAudio.volume = 0.75;

    previewAudio.addEventListener("timeupdate", () => {
      const fill = $id("miniPlayerProgress");
      const timeEl = $id("miniPlayerTime");
      if (previewAudio && previewAudio.duration) {
        const pct = (previewAudio.currentTime / previewAudio.duration) * 100;
        if (fill) fill.style.width = `${pct}%`;
        if (timeEl) {
          const cur = Math.floor(previewAudio.currentTime);
          const dur = Math.floor(previewAudio.duration);
          timeEl.textContent = `0:${String(cur).padStart(2, "0")} / 0:${String(dur).padStart(2, "0")}`;
        }
      }
    });

    previewAudio.addEventListener("ended", () => {
      activePreviewUrl = null;
      const fill = $id("miniPlayerProgress");
      if (fill) fill.style.width = "0%";
      syncPreviewButtons();
    });

    previewAudio.addEventListener("pause", syncPreviewButtons);
    previewAudio.addEventListener("play", syncPreviewButtons);
  }

  if (activePreviewUrl === previewUrl) {
    if (previewAudio.paused) {
      previewAudio.play().catch(() => {});
    } else {
      previewAudio.pause();
    }
    return;
  }

  activePreviewUrl = previewUrl;
  previewAudio.src = previewUrl;
  previewAudio.play().catch(() => {});

  const bar = $id("audioPreviewBar");
  const barTitle = $id("miniPlayerTitle");
  const barArtist = $id("miniPlayerArtist");
  const barCover = $id<HTMLImageElement>("miniPlayerCover");

  if (barTitle) barTitle.textContent = title;
  if (barArtist) barArtist.textContent = artist;
  if (barCover) {
    const fallback = getFallbackAvatar(artist);
    attachImgFallback(barCover, fallback);
    barCover.src = cover || fallback;
  }
  bar?.classList.remove("translate-y-24", "opacity-0", "pointer-events-none");
  syncPreviewButtons();
}

// --- LISTENBRAINZ & MEDIA HELPERS ---
async function fetchListenBrainz(path: string, params?: Record<string, string>) {
  const url = new URL(`${LB_BASE}${path}`);
  if (params) {
    Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  }
  const res = await fetch(url.toString());
  if (res.status === 204) return null;
  if (!res.ok) throw new Error(`LB HTTP ${res.status}`);
  return res.json();
}

async function fetchLbStatsWithFallback(
  type: "artists" | "releases" | "recordings",
  preferredRange: string,
  count: number,
) {
  const rangesToTry =
    preferredRange === "all_time" ? ["all_time", "year", "month"] : [preferredRange];

  for (const r of rangesToTry) {
    try {
      const res = await fetchListenBrainz(`/stats/user/${LB_USER}/${type}`, {
        range: r,
        count: String(count),
      });
      const list = res?.payload?.[type] || [];
      if (list.length > 0) return list;
    } catch {}
  }
  return [];
}

function mapPeriodToLbRange(period: string): string {
  if (period === "7day") return "week";
  if (period === "1month") return "month";
  return "all_time";
}

function escapeXml(str: string): string {
  return str.replaceAll("&", "&").replaceAll("<", "<").replaceAll(">", ">").replaceAll('"', "");
}

function getFallbackAvatar(name: string): string {
  const initials = escapeXml(
    (name || "?")
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => w[0])
      .join("")
      .substring(0, 2)
      .toUpperCase() || "?",
  );
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">
    <rect width="200" height="200" fill="#2c2422"/>
    <text x="50%" y="52%" dominant-baseline="middle" text-anchor="middle" fill="#d47633" font-family="monospace" font-weight="bold" font-size="60">${initials}</text>
  </svg>`;
  return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
}

function fetchJsonp(url: string, timeoutMs = 4000): Promise<any> {
  return new Promise((resolve) => {
    const cbName = `dz_cb_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
    const script = document.createElement("script");
    let settled = false;

    const cleanup = () => {
      if (settled) return;
      settled = true;
      delete (window as any)[cbName];
      script.remove();
    };

    const timer = setTimeout(() => {
      cleanup();
      resolve(null);
    }, timeoutMs);

    (window as any)[cbName] = (data: any) => {
      clearTimeout(timer);
      cleanup();
      resolve(data);
    };

    const sep = url.includes("?") ? "&" : "?";
    script.src = `${url}${sep}output=jsonp&callback=${cbName}`;
    script.onerror = () => {
      clearTimeout(timer);
      cleanup();
      resolve(null);
    };
    document.body.appendChild(script);
  });
}

async function searchDeezer(query: string) {
  const res = await fetchJsonp(
    `https://api.deezer.com/search?q=${encodeURIComponent(query)}&limit=3`,
  );
  return res?.data || [];
}

async function searchDeezerArtist(name: string) {
  const res = await fetchJsonp(
    `https://api.deezer.com/search/artist?q=${encodeURIComponent(name)}&limit=3`,
  );
  return res?.data || [];
}

async function getArtistImage(name: string): Promise<string> {
  const cacheKey = `artist:${name.toLowerCase()}`;
  if (imageCache[cacheKey]) return imageCache[cacheKey];

  try {
    const artists = await searchDeezerArtist(name);
    const match =
      artists.find((a: any) => a.name?.toLowerCase() === name.toLowerCase()) || artists[0];

    if (
      match?.picture_medium &&
      !match.picture_medium.includes("/artist//") &&
      !match.picture_medium.includes("default")
    ) {
      imageCache[cacheKey] = match.picture_medium;
      return match.picture_medium;
    }
  } catch {}

  try {
    const res = await fetch(
      `https://itunes.apple.com/search?term=${encodeURIComponent(name)}&entity=album&limit=5`,
    );
    if (res.ok) {
      const data = await res.json();
      const itunesMatch =
        (data.results || []).find((r: any) => r.artistName.toLowerCase() === name.toLowerCase()) ||
        (data.results || []).find((r: any) =>
          r.artistName.toLowerCase().includes(name.toLowerCase()),
        );
      if (itunesMatch) {
        const url = itunesMatch.artworkUrl100.replace("100x100bb", "300x300bb");
        imageCache[cacheKey] = url;
        return url;
      }
    }
  } catch {}

  return getFallbackAvatar(name);
}

async function getTrackMedia(trackName: string, artistName: string): Promise<TrackMediaInfo> {
  const cacheKey = `${artistName.toLowerCase()}::${trackName.toLowerCase()}`;
  if (trackMediaCache[cacheKey]) return trackMediaCache[cacheKey];

  let cover = "";
  let previewUrl: string | null = null;

  try {
    const results = await searchDeezer(`artist:"${artistName}" track:"${trackName}"`);
    if (results[0]) {
      cover = results[0].album?.cover_medium || "";
      previewUrl = results[0].preview || null;
    }

    if (!cover || !previewUrl) {
      const loose = await searchDeezer(`${trackName} ${artistName}`);
      const validMatch = loose.find((item: any) =>
        item.artist?.name.toLowerCase().includes(artistName.toLowerCase()),
      );
      if (validMatch) {
        if (!cover) cover = validMatch.album?.cover_medium || "";
        if (!previewUrl) previewUrl = validMatch.preview || null;
      }
    }
  } catch {}

  if (!cover || !previewUrl) {
    try {
      const res = await fetch(
        `https://itunes.apple.com/search?term=${encodeURIComponent(
          trackName + " " + artistName,
        )}&entity=song&country=JP&limit=5`,
      );
      if (res.ok) {
        const data = await res.json();
        const itunesMatch = (data.results || []).find((r: any) =>
          r.artistName.toLowerCase().includes(artistName.toLowerCase()),
        );
        if (itunesMatch) {
          if (!cover) {
            cover = itunesMatch.artworkUrl100.replace("100x100bb", "200x200bb");
          }
          if (!previewUrl && itunesMatch.previewUrl) {
            previewUrl = itunesMatch.previewUrl;
          }
        }
      }
    } catch {}
  }

  const info: TrackMediaInfo = {
    cover: cover || getFallbackAvatar(artistName),
    previewUrl,
  };
  trackMediaCache[cacheKey] = info;
  return info;
}

async function getTrackArtwork(trackName: string, artistName: string): Promise<string> {
  const media = await getTrackMedia(trackName, artistName);
  return media.cover;
}

async function getAlbumArtwork(
  albumName: string,
  artistName: string,
  caaReleaseMbid?: string,
  caaId?: number,
): Promise<string> {
  const cacheKey = `album:${artistName.toLowerCase()}-${albumName.toLowerCase()}`;
  if (imageCache[cacheKey]) return imageCache[cacheKey];

  if (caaReleaseMbid && caaId) {
    const caaUrl = `https://coverartarchive.org/release/${caaReleaseMbid}/${caaId}-500.jpg`;
    imageCache[cacheKey] = caaUrl;
    return caaUrl;
  }

  try {
    const results = await searchDeezer(`artist:"${artistName}" album:"${albumName}"`);
    if (results[0]?.album?.cover_big) {
      imageCache[cacheKey] = results[0].album.cover_big;
      return results[0].album.cover_big;
    }
  } catch {}

  return getTrackArtwork(albumName, artistName);
}

function buildListenBrainzSearchUrl(track: string, artist: string): string {
  return `https://listenbrainz.org/search/?search_term=${encodeURIComponent(`${track} ${artist}`.trim())}`;
}

function makeMessageNode(text: string, isError = false): HTMLDivElement {
  const div = document.createElement("div");
  div.className = `col-span-full py-4 font-mono text-[0.8rem] ${
    isError ? "text-red-500" : "text-brown-muted"
  }`;
  div.textContent = text;
  return div;
}

// --- PROFILE & TOTAL SCROBBLES ---
async function loadUserProfile(runId: number) {
  const avatarEl = $id<HTMLImageElement>("user-avatar");
  const nameEl = $id("user-display-name");

  if (nameEl) nameEl.textContent = LB_USER;
  if (avatarEl && !avatarEl.getAttribute("src")) {
    avatarEl.src = getFallbackAvatar(LB_USER);
  }

  try {
    const countRes = await fetchListenBrainz(`/user/${LB_USER}/listen-count`);
    if (runId !== activeRunId || !isAudioPage()) return;
    const total = countRes?.payload?.count;
    if (typeof total === "number" && $id("total-scrobbles")) {
      $id("total-scrobbles")!.textContent = total.toLocaleString();
    }
  } catch {}
}

// --- FAVORITE / CURATED TRACKS ---
async function loadFavoriteTracks(mode: "loved" | "top7d" = "loved", runId = activeRunId) {
  const container = $id("favorite-tracks-grid");
  if (!container) return;

  container.replaceChildren(
    makeMessageNode(mode === "loved" ? "Fetching loved tracks..." : "Fetching 7-day rotation..."),
  );

  try {
    let items: { name: string; artist: string; badge: string; url: string }[] = [];

    if (mode === "loved") {
      const fbRes = await fetchListenBrainz(`/feedback/user/${LB_USER}/get-feedback`, {
        score: "1",
        metadata: "true",
        count: "8",
      });
      const feedbacks = fbRes?.feedback || [];
      items = feedbacks
        .filter((f: any) => f.track_metadata?.track_name)
        .map((f: any) => {
          const name = f.track_metadata.track_name;
          const artist = f.track_metadata.artist_name || "Unknown Artist";
          return {
            name,
            artist,
            badge: "loved",
            url: buildListenBrainzSearchUrl(name, artist),
          };
        });

      if (!items.length) {
        const recs = await fetchLbStatsWithFallback("recordings", "all_time", 8);
        items = recs.map((r: any) => ({
          name: r.track_name,
          artist: r.artist_name,
          badge: `${r.listen_count}×`,
          url: buildListenBrainzSearchUrl(r.track_name, r.artist_name),
        }));
      }
    } else {
      const recs = await fetchLbStatsWithFallback("recordings", "week", 8);
      items = recs.map((r: any) => ({
        name: r.track_name,
        artist: r.artist_name,
        badge: `${r.listen_count}×`,
        url: buildListenBrainzSearchUrl(r.track_name, r.artist_name),
      }));
    }

    if (runId !== activeRunId || !isAudioPage()) return;

    if (!items.length) {
      container.replaceChildren(makeMessageNode("No tracks found in this list yet."));
      return;
    }

    const frag = document.createDocumentFragment();
    for (const t of items) {
      const media = await getTrackMedia(t.name, t.artist);
      if (runId !== activeRunId || !isAudioPage()) return;
      const fallback = getFallbackAvatar(t.artist);

      const row = document.createElement("div");
      row.className = "flex items-center gap-2.5 py-3 border-b border-border-warm min-w-0";

      if (media.previewUrl) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.dataset.previewUrl = media.previewUrl;
        btn.dataset.previewTitle = t.name;
        btn.dataset.previewArtist = t.artist;
        btn.dataset.previewCover = media.cover;
        btn.title = "Play 30s preview";
        btn.className =
          "w-7 h-7 rounded-full border border-border-warm text-brown-muted hover:border-accent hover:text-accent inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer";
        const icon = document.createElement("i");
        icon.className = "fa-solid fa-play text-[0.62rem]";
        icon.setAttribute("aria-hidden", "true");
        btn.appendChild(icon);
        row.appendChild(btn);
      }

      const link = document.createElement("a");
      link.href = t.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.className = "group flex items-center gap-3 min-w-0 flex-1 no-underline text-inherit";

      const img = document.createElement("img");
      img.src = media.cover;
      img.alt = t.name;
      img.loading = "lazy";
      img.className = "w-10 h-10 rounded-md object-cover shrink-0 bg-bg-warm";
      attachImgFallback(img, fallback);
      link.appendChild(img);

      const info = document.createElement("div");
      info.className = "min-w-0 flex-1";
      const title = document.createElement("p");
      title.className =
        "font-medium text-[0.88rem] text-brown-dark group-hover:text-accent transition-colors truncate mb-0";
      title.textContent = t.name;
      const artist = document.createElement("p");
      artist.className = "text-[0.78rem] text-brown-muted truncate mb-0";
      artist.textContent = t.artist;
      info.append(title, artist);
      link.appendChild(info);

      const badge = document.createElement("span");
      badge.className = "font-mono text-[0.7rem] text-brown-muted shrink-0";
      badge.textContent = t.badge;
      link.appendChild(badge);

      row.appendChild(link);
      frag.appendChild(row);
      await sleep(70);
    }

    container.replaceChildren(frag);
    syncPreviewButtons();
  } catch {
    if (runId === activeRunId && isAudioPage()) {
      container.replaceChildren(makeMessageNode("Failed to load favorite tracks.", true));
    }
  }
}

// --- RECENT HISTORY PAGINATION ---
async function renderRecentPage(page: number) {
  currentPage = page;
  const start = (page - 1) * tracksPerPage;
  const paged = allTracks.slice(start, start + tracksPerPage);
  const listEl = $id("recent-list");
  if (!listEl) return;

  const frag = document.createDocumentFragment();
  paged.forEach((listen, idx) => {
    const meta = listen.track_metadata || {};
    const title = meta.track_name || "Unknown Track";
    const artist = meta.artist_name || "Unknown Artist";
    const fallback = getFallbackAvatar(artist);
    const cached = trackMediaCache[`${artist.toLowerCase()}::${title.toLowerCase()}`]?.cover;

    const link = document.createElement("a");
    link.href = buildListenBrainzSearchUrl(title, artist);
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.className =
      "group flex items-center gap-3.5 py-3 first:pt-0 last:pb-0 no-underline text-inherit";

    const img = document.createElement("img");
    img.id = `recent-thumb-${start + idx}`;
    img.src = cached || fallback;
    img.alt = title;
    img.className = "w-10 h-10 rounded-md object-cover shrink-0 bg-bg-warm";
    attachImgFallback(img, fallback);

    const textWrap = document.createElement("div");
    textWrap.className = "min-w-0 flex-1";
    const titleEl = document.createElement("p");
    titleEl.className =
      "font-medium text-[0.9rem] text-brown-dark group-hover:text-accent transition-colors truncate mb-0";
    titleEl.textContent = title;
    const artistEl = document.createElement("p");
    artistEl.className = "text-[0.8rem] text-brown-muted truncate mb-0";
    artistEl.textContent = artist;

    textWrap.append(titleEl, artistEl);
    link.append(img, textWrap);
    frag.appendChild(link);
  });

  listEl.replaceChildren(frag);

  const pageInfo = $id("page-info");
  const prevBtn = $id<HTMLButtonElement>("prev-page");
  const nextBtn = $id<HTMLButtonElement>("next-page");
  if (pageInfo) pageInfo.textContent = String(currentPage).padStart(2, "0");
  if (prevBtn) prevBtn.disabled = currentPage === 1;
  if (nextBtn) nextBtn.disabled = start + tracksPerPage >= allTracks.length;

  for (let i = 0; i < paged.length; i++) {
    if (!isAudioPage() || currentPage !== page) return;
    const meta = paged[i].track_metadata || {};
    const title = meta.track_name || "";
    const artist = meta.artist_name || "";
    if (!title || !artist) continue;

    const cover = await getTrackArtwork(title, artist);
    const imgEl = $id<HTMLImageElement>(`recent-thumb-${start + i}`);
    if (imgEl && cover) imgEl.src = cover;
    await sleep(60);
  }
}

// --- ARTIST BIO (WIKIPEDIA + MUSICBRAINZ) ---
async function fetchArtistInfo(name: string, runId: number) {
  const bioEl = $id("artist-bio");
  if (!bioEl) return;

  try {
    const wikiRes = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(name)}`,
    );
    if (wikiRes.ok && runId === activeRunId) {
      const wiki = await wikiRes.json();
      if (wiki.extract && wiki.type !== "disambiguation") {
        bioEl.textContent = wiki.extract;
        return;
      }
    }
  } catch {}

  try {
    const mbRes = await fetch(
      `${MB_BASE}/artist/?query=artist:${encodeURIComponent(name)}&limit=1&fmt=json`,
    );
    if (mbRes.ok && runId === activeRunId) {
      const mb = await mbRes.json();
      const art = mb.artists?.[0];
      if (art) {
        const tags = (art.tags || [])
          .slice(0, 5)
          .map((t: any) => t.name)
          .join(", ");
        const origin = art.area?.name || art.country || "";
        bioEl.textContent = `${art.name}${origin ? ` (${origin})` : ""} — ${
          art.disambiguation || (tags ? `Genres & tags: ${tags}.` : "Indexed on MusicBrainz.")
        }`;
        return;
      }
    }
  } catch {}

  if (runId === activeRunId) bioEl.textContent = "No bio available.";
}

// --- SIMILAR ARTISTS (MUSICBRAINZ TAG ENGINE) ---
function renderSimilarList(names: string[]) {
  const simEl = $id("similar-artists");
  if (!simEl) return;

  const frag = document.createDocumentFragment();
  names.forEach((name) => {
    const a = document.createElement("a");
    a.href = buildListenBrainzSearchUrl(name, "");
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.className =
      "text-[0.86rem] text-brown-mid hover:text-accent border-b border-border-warm hover:border-accent pb-px transition-colors no-underline";
    a.textContent = name;
    frag.appendChild(a);
  });
  simEl.replaceChildren(frag);
}

async function fetchSimilar(name: string, runId: number) {
  if (!$id("similar-artists")) return;

  try {
    const mbRes = await fetch(
      `${MB_BASE}/artist/?query=artist:${encodeURIComponent(name)}&limit=1&fmt=json`,
    );
    const mbData = await mbRes.json();
    const topTag = mbData.artists?.[0]?.tags?.[0]?.name;

    if (topTag) {
      const simRes = await fetch(
        `${MB_BASE}/artist/?query=tag:${encodeURIComponent(topTag)}&limit=15&fmt=json`,
      );
      const simData = await simRes.json();
      const filtered: string[] = (simData.artists || [])
        .filter((a: any) => a.name.toLowerCase() !== name.toLowerCase())
        .slice(0, 12)
        .map((a: any) => a.name);

      if (filtered.length && runId === activeRunId) {
        renderSimilarList(filtered);
        return;
      }
    }
  } catch {}

  try {
    const lbTop = await fetchLbStatsWithFallback("artists", "all_time", 13);
    const list: string[] = lbTop
      .filter((a: any) => a.artist_name.toLowerCase() !== name.toLowerCase())
      .slice(0, 12)
      .map((a: any) => a.artist_name);

    if (list.length && runId === activeRunId) renderSimilarList(list);
  } catch {}
}

function getThemeChartColors() {
  const styles = getComputedStyle(document.documentElement);
  return {
    muted: styles.getPropertyValue("--brown-muted").trim() || "#87685d",
    dark: styles.getPropertyValue("--brown-dark").trim() || "#2c2422",
    grid: "rgba(135, 104, 93, 0.16)",
  };
}

async function renderGenreChart(labels: string[], data: number[]) {
  lastGenreData = { labels, values: data };
  const ready = await ensureChartJs();
  const canvas = $id<HTMLCanvasElement>("genreChart");
  if (!ready || !canvas || typeof Chart === "undefined") return;

  if (genreChart) genreChart.destroy();
  const colors = getThemeChartColors();

  genreChart = new Chart(canvas.getContext("2d"), {
    type: "doughnut",
    data: {
      labels,
      datasets: [
        {
          data,
          backgroundColor: ["#d47633", "#87685d", "#a68579", "#5c4a44", "#cbbeb9"],
          borderWidth: 0,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "72%",
      plugins: {
        legend: {
          position: "right",
          labels: {
            color: colors.muted,
            boxWidth: 8,
            boxHeight: 8,
            padding: 12,
            font: { size: 11, family: "JetBrains Mono" },
          },
        },
      },
    },
  });
}

// --- 3x3 VISUAL COLLAGE ---
async function loadCollage(runId = activeRunId) {
  const grid = $id("collage-grid");
  if (!grid) return;

  grid.replaceChildren(makeMessageNode(`Loading ${collageType}...`));

  const range = mapPeriodToLbRange(collagePeriod);
  const statType = collageType === "albums" ? "releases" : "artists";

  try {
    const rawList = await fetchLbStatsWithFallback(statType, range, 9);
    if (runId !== activeRunId || !isAudioPage()) return;

    if (!rawList.length) {
      grid.replaceChildren(makeMessageNode("No listening data for this period."));
      return;
    }

    const items = [];
    for (let i = 0; i < rawList.length; i++) {
      if (runId !== activeRunId || !isAudioPage()) return;
      const entry = rawList[i];
      const isAlbum = collageType === "albums";
      const title = isAlbum ? entry.release_name : entry.artist_name;
      const artistName = entry.artist_name;
      const plays = entry.listen_count || 0;
      const subtitle = isAlbum ? `${artistName} · ${plays} plays` : `${plays} plays`;

      const imgUrl = isAlbum
        ? await getAlbumArtwork(title, artistName, entry.caa_release_mbid, entry.caa_id)
        : await getArtistImage(artistName);

      items.push({
        rank: String(i + 1).padStart(2, "0"),
        title,
        subtitle,
        url: buildListenBrainzSearchUrl(title, isAlbum ? artistName : ""),
        imgUrl,
        fallback: getFallbackAvatar(artistName),
      });

      await sleep(70);
    }

    if (runId !== activeRunId || !isAudioPage()) return;
    currentCollageItems = items;

    const frag = document.createDocumentFragment();
    items.forEach((item, idx) => {
      const tile = document.createElement("a");
      tile.href = item.url;
      tile.target = "_blank";
      tile.rel = "noopener noreferrer";
      tile.className = "collage-tile";
      tile.title = `${item.title} (${item.subtitle})`;

      const rank = document.createElement("span");
      rank.className = "collage-rank";
      rank.textContent = idx === 0 ? "#01" : `#${item.rank}`;

      const img = document.createElement("img");
      img.src = item.imgUrl;
      img.alt = item.title;
      img.loading = "lazy";
      attachImgFallback(img, item.fallback);

      const overlay = document.createElement("div");
      overlay.className = "collage-overlay";

      const titleEl = document.createElement("div");
      titleEl.className = "collage-title truncate";
      titleEl.textContent = item.title;

      const subEl = document.createElement("div");
      subEl.className = "collage-sub truncate";
      subEl.textContent = item.subtitle;

      overlay.append(titleEl, subEl);
      tile.append(rank, img, overlay);
      frag.appendChild(tile);
    });

    grid.replaceChildren(frag);
  } catch {
    if (runId === activeRunId && isAudioPage()) {
      grid.replaceChildren(makeMessageNode("Failed to load ListenBrainz collage.", true));
    }
  }
}

async function exportCollagePNG() {
  if (!currentCollageItems.length) return;
  const btn = $id<HTMLButtonElement>("downloadCollageBtn");
  const origText = btn?.textContent || "save png";
  if (btn) {
    btn.disabled = true;
    btn.textContent = "rendering...";
  }

  try {
    const isMobile = window.innerWidth <= 768;
    const cols = isMobile ? 3 : 4;
    const rows = isMobile ? 4 : 3;
    const width = isMobile ? 900 : 1000;
    const unit = width / cols;
    const height = unit * rows;

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d")!;

    ctx.fillStyle = "#181413";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const layout = isMobile
      ? [
          [0, 0, 2],
          [2, 0, 1],
          [2, 1, 1],
          [0, 2, 1],
          [1, 2, 1],
          [2, 2, 1],
          [0, 3, 1],
          [1, 3, 1],
          [2, 3, 1],
        ]
      : [
          [0, 0, 2],
          [2, 0, 1],
          [3, 0, 1],
          [2, 1, 1],
          [3, 1, 1],
          [0, 2, 1],
          [1, 2, 1],
          [2, 2, 1],
          [3, 2, 1],
        ];

    const loadImg = (src: string, fallback: string): Promise<HTMLImageElement> =>
      new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => resolve(img);
        img.onerror = () => {
          const fb = new Image();
          fb.onload = () => resolve(fb);
          fb.src = fallback;
        };
        img.src = src;
      });

    for (let i = 0; i < Math.min(currentCollageItems.length, 9); i++) {
      const item = currentCollageItems[i];
      const [col, row, span] = layout[i];
      const x = col * unit;
      const y = row * unit;
      const boxSize = unit * span;

      const img = await loadImg(item.imgUrl, item.fallback);
      ctx.drawImage(img, x, y, boxSize, boxSize);

      const grad = ctx.createLinearGradient(0, y + boxSize * 0.55, 0, y + boxSize);
      grad.addColorStop(0, "rgba(24, 20, 19, 0)");
      grad.addColorStop(1, "rgba(24, 20, 19, 0.92)");
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, boxSize, boxSize);

      const isHero = span === 2;
      const pad = isHero ? 22 : 14;
      const titleFontSize = isHero ? 26 : 16;
      const subFontSize = isHero ? 16 : 12;

      ctx.fillStyle = "#ffffff";
      ctx.font = `bold ${titleFontSize}px sans-serif`;
      ctx.fillText(
        item.title.slice(0, isHero ? 30 : 21),
        x + pad,
        y + boxSize - (isHero ? 44 : 30),
      );

      ctx.fillStyle = "#d47633";
      ctx.font = `bold ${subFontSize}px monospace`;
      const label = isHero ? `#01 · ${item.subtitle}` : `#${item.rank} · ${item.subtitle}`;
      ctx.fillText(label.slice(0, isHero ? 36 : 25), x + pad, y + boxSize - (isHero ? 18 : 12));
    }

    const link = document.createElement("a");
    link.download = `yog-listenbrainz-${collageType}-${collagePeriod}${isMobile ? "-3x4" : ""}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = origText;
    }
  }
}

// --- CURRENT OBSESSION (7-DAY PEAK TRACK) ---
async function loadObsession(runId = activeRunId) {
  const card = $id("obsession-card");
  try {
    const recs = await fetchLbStatsWithFallback("recordings", "week", 1);
    if (runId !== activeRunId || !isAudioPage()) return;
    const topTrack = recs[0];
    if (!topTrack) {
      if (card) card.style.display = "none";
      return;
    }

    const trackName = topTrack.track_name;
    const artistName = topTrack.artist_name;

    if ($id("obsession-track")) $id("obsession-track")!.textContent = trackName;
    if ($id("obsession-artist")) $id("obsession-artist")!.textContent = artistName;
    if ($id("obsession-plays")) $id("obsession-plays")!.textContent = `${topTrack.listen_count}×`;
    if ($id("obsession-sublabel")) $id("obsession-sublabel")!.textContent = "this week";
    if ($id("obsession-meta")) $id("obsession-meta")!.textContent = "7-day peak";
    const linkEl = $id<HTMLAnchorElement>("obsession-link");
    if (linkEl) linkEl.href = `https://listenbrainz.org/user/${LB_USER}/`;

    const artEl = $id<HTMLImageElement>("obsession-art");
    const fallback = getFallbackAvatar(artistName);
    if (artEl) {
      attachImgFallback(artEl, fallback);
      artEl.src = fallback;
    }

    const media = await getTrackMedia(trackName, artistName);
    if (runId !== activeRunId || !isAudioPage()) return;
    if (artEl) artEl.src = media.cover;

    const obsPreviewBtn = $id<HTMLButtonElement>("obsession-preview-btn");
    if (obsPreviewBtn && media.previewUrl) {
      obsPreviewBtn.dataset.previewUrl = media.previewUrl;
      obsPreviewBtn.dataset.previewTitle = trackName;
      obsPreviewBtn.dataset.previewArtist = artistName;
      obsPreviewBtn.dataset.previewCover = media.cover;
      obsPreviewBtn.classList.remove("hidden");
      obsPreviewBtn.classList.add("inline-flex");
      syncPreviewButtons();
    }
  } catch {
    if (card) card.style.display = "none";
  }
}

// --- SCROBBLE FREQUENCY GRAPH ---
async function loadFrequencyGraph(runId = activeRunId) {
  try {
    const nowSec = Math.floor(Date.now() / 1000);
    const sevenDaysAgo = nowSec - 7 * 24 * 60 * 60;
    const res = await fetchListenBrainz(`/user/${LB_USER}/listens`, {
      min_ts: String(sevenDaysAgo),
      count: "100",
    });
    if (runId !== activeRunId || !isAudioPage()) return;

    const listens = res?.payload?.listens || [];

    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const dailyCounts: { key: string; label: string }[] = [];
    const dayMap: Record<string, number> = {};

    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      const label = i === 0 ? "Today" : `${dayNames[d.getDay()]} ${d.getDate()}`;
      dayMap[key] = 0;
      dailyCounts.push({ key, label });
    }

    const hourlyLabels = Array.from({ length: 24 }, (_, h) => `${String(h).padStart(2, "0")}:00`);
    const hourlyCounts = new Array(24).fill(0);

    listens.forEach((item: any) => {
      if (!item.listened_at) return;
      const dt = new Date(item.listened_at * 1000);
      const key = `${dt.getFullYear()}-${dt.getMonth()}-${dt.getDate()}`;
      if (Object.prototype.hasOwnProperty.call(dayMap, key)) {
        dayMap[key] += 1;
      }
      hourlyCounts[dt.getHours()] += 1;
    });

    freqDailyData = {
      labels: dailyCounts.map((d) => d.label),
      values: dailyCounts.map((d) => dayMap[d.key]),
    };

    freqHourlyData = {
      labels: hourlyLabels,
      values: hourlyCounts,
    };

    if ($id("freq-total-7d")) {
      $id("freq-total-7d")!.textContent = listens.length.toLocaleString();
    }
    renderFrequencyChart();
  } catch (e) {
    console.error("Failed to load frequency graph:", e);
  }
}

async function renderFrequencyChart() {
  const ready = await ensureChartJs();
  const canvasEl = $id<HTMLCanvasElement>("frequencyChart");
  if (!ready || !canvasEl || !freqDailyData || !freqHourlyData || typeof Chart === "undefined") {
    return;
  }

  const isDaily = freqMode === "daily";
  const activeData = isDaily ? freqDailyData : freqHourlyData;

  let maxVal = 0;
  let peakIdx = 0;
  activeData.values.forEach((v, idx) => {
    if (v > maxVal) {
      maxVal = v;
      peakIdx = idx;
    }
  });

  if ($id("freq-peak-label")) {
    $id("freq-peak-label")!.textContent =
      maxVal > 0 ? `${activeData.labels[peakIdx]} (${maxVal}×)` : "—";
  }

  const colors = getThemeChartColors();
  if (frequencyChart) frequencyChart.destroy();

  const ctx = canvasEl.getContext("2d")!;
  const gradient = ctx.createLinearGradient(0, 0, 0, 220);
  gradient.addColorStop(0, "rgba(212, 118, 51, 0.3)");
  gradient.addColorStop(1, "rgba(212, 118, 51, 0.0)");

  frequencyChart = new Chart(ctx, {
    type: isDaily ? "bar" : "line",
    data: {
      labels: activeData.labels,
      datasets: [
        {
          label: "Listens",
          data: activeData.values,
          backgroundColor: isDaily
            ? activeData.values.map((_, i) =>
                i === peakIdx ? "#d47633" : "rgba(135, 104, 93, 0.38)",
              )
            : gradient,
          borderColor: "#d47633",
          borderWidth: isDaily ? 0 : 2,
          borderRadius: isDaily ? 4 : 0,
          maxBarThickness: 36,
          fill: !isDaily,
          tension: 0.35,
          pointRadius: isDaily ? 0 : 2.5,
          pointHoverRadius: 4,
          pointBackgroundColor: "#d47633",
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: "#181413",
          titleFont: { family: "JetBrains Mono", size: 11 },
          bodyFont: { family: "JetBrains Mono", size: 12 },
          padding: 9,
          displayColors: false,
          callbacks: {
            label: (ctx: any) => `${ctx.parsed.y} listens`,
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            color: colors.muted,
            font: { family: "JetBrains Mono", size: 10 },
            maxRotation: 0,
            autoSkip: !isDaily,
            maxTicksLimit: isDaily ? 7 : 8,
          },
        },
        y: {
          beginAtZero: true,
          border: { display: false },
          grid: { color: colors.grid },
          ticks: {
            precision: 0,
            color: colors.muted,
            font: { family: "JetBrains Mono", size: 10 },
          },
        },
      },
    },
  });
}

// --- MAIN DASHBOARD ---
async function updateDashboard(runId = activeRunId, fullRefresh = true) {
  if (!isAudioPage() || runId !== activeRunId) return;

  // 1. Playing Now + Recent Listens
  Promise.all([
    fetchListenBrainz(`/user/${LB_USER}/playing-now`).catch(() => null),
    fetchListenBrainz(`/user/${LB_USER}/listens`, { count: "50" }),
  ])
    .then(async ([playingNowRes, listensRes]) => {
      if (runId !== activeRunId || !isAudioPage()) return;
      allTracks = listensRes?.payload?.listens || [];
      const activeListen = playingNowRes?.payload?.listens?.[0];
      const current = activeListen || allTracks[0];
      if (!current) return;

      const meta = current.track_metadata || {};
      const trackTitle = meta.track_name || "Unknown Track";
      const artistTitle = meta.artist_name || "Unknown Artist";
      const releaseTitle = meta.release_name || "Single / Unknown Release";

      if ($id("track-name")) $id("track-name")!.textContent = trackTitle;
      if ($id("artist-name")) $id("artist-name")!.textContent = artistTitle;
      if ($id("album-name")) $id("album-name")!.textContent = releaseTitle;

      const statusEl = $id("status-text");
      const statusDot = $id("status-dot");
      const vizEl = $id("viz");

      if (activeListen) {
        if (statusEl) statusEl.textContent = "now playing";
        if (statusDot) {
          statusDot.classList.add("bg-amber-eye");
          statusDot.classList.remove("bg-brown-muted/60");
        }
        if (vizEl) {
          vizEl.classList.remove("hidden");
          vizEl.classList.add("flex");
        }
      } else {
        if (statusEl) statusEl.textContent = "last played";
        if (statusDot) {
          statusDot.classList.remove("bg-amber-eye");
          statusDot.classList.add("bg-brown-muted/60");
        }
        if (vizEl) {
          vizEl.classList.add("hidden");
          vizEl.classList.remove("flex");
        }
      }

      fetchArtistInfo(artistTitle, runId);
      renderRecentPage(1);

      const artEl = $id<HTMLImageElement>("album-art");
      const fallback = getFallbackAvatar(artistTitle);
      if (artEl && !artEl.getAttribute("src")) {
        attachImgFallback(artEl, fallback);
        artEl.src = fallback;
      }

      const media = await getTrackMedia(trackTitle, artistTitle);
      if (runId !== activeRunId || !isAudioPage()) return;
      if (artEl) artEl.src = media.cover;

      const npPreviewBtn = $id<HTMLButtonElement>("np-preview-btn");
      if (npPreviewBtn) {
        if (media.previewUrl) {
          npPreviewBtn.dataset.previewUrl = media.previewUrl;
          npPreviewBtn.dataset.previewTitle = trackTitle;
          npPreviewBtn.dataset.previewArtist = artistTitle;
          npPreviewBtn.dataset.previewCover = media.cover;
          npPreviewBtn.classList.remove("hidden");
          npPreviewBtn.classList.add("inline-flex");
          syncPreviewButtons();
        } else {
          npPreviewBtn.classList.add("hidden");
          npPreviewBtn.classList.remove("inline-flex");
        }
      }
    })
    .catch(() => {});

  if (!fullRefresh) return;

  // 2. Top Artist 30D for Similar Artists
  fetchLbStatsWithFallback("artists", "month", 1)
    .then((artists) => {
      if (runId !== activeRunId || !isAudioPage()) return;
      if (artists.length > 0) {
        if ($id("fav-artist-name")) $id("fav-artist-name")!.textContent = artists[0].artist_name;
        fetchSimilar(artists[0].artist_name, runId);
      }
    })
    .catch(() => {});

  loadCollage(runId);

  // 3. All-Time Top 10 Artists
  fetchLbStatsWithFallback("artists", "all_time", 10)
    .then(async (artists) => {
      const listEl = $id("all-time-top-list");
      if (!artists.length || !listEl || runId !== activeRunId) return;

      const maxPlays = artists[0].listen_count || 1;
      const frag = document.createDocumentFragment();
      const thumbs: HTMLImageElement[] = [];

      artists.forEach((top: any, index: number) => {
        const rank = String(index + 1).padStart(2, "0");
        const plays = top.listen_count || 0;
        const pct = Math.max(6, Math.round((plays / maxPlays) * 100));
        const fallback = getFallbackAvatar(top.artist_name);

        const row = document.createElement("a");
        row.href = buildListenBrainzSearchUrl(top.artist_name, "");
        row.target = "_blank";
        row.rel = "noopener noreferrer";
        row.className =
          "group flex items-center gap-3.5 py-3 first:pt-0 last:pb-0 no-underline text-inherit";

        const rankEl = document.createElement("span");
        rankEl.className = `font-mono text-[0.74rem] w-5 shrink-0 ${
          index === 0 ? "text-amber-eye font-medium" : "text-brown-muted"
        }`;
        rankEl.textContent = rank;

        const img = document.createElement("img");
        img.src = fallback;
        img.alt = top.artist_name;
        img.loading = "lazy";
        img.className = "w-9 h-9 rounded-full object-cover shrink-0 bg-bg-warm";
        attachImgFallback(img, fallback);
        thumbs.push(img);

        const body = document.createElement("div");
        body.className = "min-w-0 flex-1";

        const head = document.createElement("div");
        head.className = "flex items-baseline justify-between gap-2";

        const nameEl = document.createElement("span");
        nameEl.className =
          "font-medium text-[0.88rem] text-brown-dark group-hover:text-accent transition-colors truncate";
        nameEl.textContent = top.artist_name;

        const playsEl = document.createElement("span");
        playsEl.className = "font-mono text-[0.72rem] text-brown-muted shrink-0";
        playsEl.textContent = plays.toLocaleString();

        head.append(nameEl, playsEl);

        const barTrack = document.createElement("div");
        barTrack.className = "w-full h-[2px] bg-border-warm/70 rounded-full overflow-hidden mt-2";
        const barFill = document.createElement("div");
        barFill.className = `h-full rounded-full ${
          index === 0 ? "bg-amber-eye" : "bg-brown-muted/55"
        }`;
        barFill.style.width = `${pct}%`;
        barTrack.appendChild(barFill);

        body.append(head, barTrack);
        row.append(rankEl, img, body);
        frag.appendChild(row);
      });

      listEl.replaceChildren(frag);

      for (let i = 0; i < artists.length; i++) {
        if (runId !== activeRunId || !isAudioPage()) return;
        const realImg = await getArtistImage(artists[i].artist_name);
        if (thumbs[i]) thumbs[i].src = realImg;
        await sleep(80);
      }
    })
    .catch(() => {});

  // 4. 7-Day Genre Mix (via MusicBrainz Artist Tags)
  fetchLbStatsWithFallback("artists", "week", 5)
    .then(async (artists) => {
      const tagCounts: Record<string, number> = {};

      for (const art of artists) {
        if (runId !== activeRunId || !isAudioPage()) return;
        try {
          const mbRes = await fetch(
            `${MB_BASE}/artist/?query=artist:${encodeURIComponent(art.artist_name)}&limit=1&fmt=json`,
          );
          if (mbRes.ok) {
            const mbData = await mbRes.json();
            const topTags = (mbData.artists?.[0]?.tags || []).slice(0, 3);
            topTags.forEach((t: any) => {
              const name = (t.name || "").trim();
              if (name && name.length < 24) {
                tagCounts[name] = (tagCounts[name] || 0) + 1;
              }
            });
          }
          await sleep(1100);
        } catch {}
      }

      if (runId !== activeRunId || !isAudioPage()) return;

      const sortedTags = Object.entries(tagCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5);

      if (sortedTags.length > 0) {
        renderGenreChart(
          sortedTags.map((t) => t[0]),
          sortedTags.map((t) => t[1]),
        );
      }
    })
    .catch(() => {});
}

function cleanupAudioStation() {
  activeRunId += 1;
  if (dashboardTimer) {
    clearInterval(dashboardTimer);
    dashboardTimer = null;
  }
  if (genreChart) {
    genreChart.destroy();
    genreChart = null;
  }
  if (frequencyChart) {
    frequencyChart.destroy();
    frequencyChart = null;
  }
  themeObserver?.disconnect();
  themeObserver = null;
  stopPreviewPlayer(true);
}

// --- INIT & EVENT BINDINGS ---
export function initAudioStation() {
  if (!isAudioPage()) return;

  cleanupAudioStation();
  const runId = activeRunId;

  // Global preview click handler (bound once)
  if (!(window as any).__yogAudioGlobalBound) {
    (window as any).__yogAudioGlobalBound = true;

    document.addEventListener("click", (e) => {
      const btn = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>(
        "[data-preview-url]",
      );
      if (!btn) return;
      e.preventDefault();
      e.stopPropagation();

      toggleTrackPreview(
        btn.dataset.previewUrl || "",
        btn.dataset.previewTitle || "Unknown Track",
        btn.dataset.previewArtist || "Unknown Artist",
        btn.dataset.previewCover || "",
      );
    });

    document.addEventListener("astro:before-swap", cleanupAudioStation);
  }

  // Mini player controls
  $id("miniPlayerToggleBtn")?.addEventListener("click", () => {
    if (!previewAudio) return;
    if (previewAudio.paused) previewAudio.play().catch(() => {});
    else previewAudio.pause();
  });

  $id("miniPlayerCloseBtn")?.addEventListener("click", () => {
    stopPreviewPlayer(true);
  });

  $id("miniPlayerSeekWrap")?.addEventListener("click", (e) => {
    if (!previewAudio || !previewAudio.duration) return;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    previewAudio.currentTime = ratio * previewAudio.duration;
  });

  // Pagination
  $id("prev-page")?.addEventListener("click", () => {
    if (currentPage > 1) renderRecentPage(currentPage - 1);
  });

  $id("next-page")?.addEventListener("click", () => {
    if (currentPage * tracksPerPage < allTracks.length) {
      renderRecentPage(currentPage + 1);
    }
  });

  // Favorite tabs
  const favTabs = document.querySelectorAll<HTMLButtonElement>(".fav-tab-btn");
  favTabs.forEach((btn) => {
    btn.addEventListener("click", () => {
      setActiveTab(favTabs, btn);
      const mode = (btn.dataset.mode as "loved" | "top7d") || "loved";
      loadFavoriteTracks(mode, activeRunId);
    });
  });

  // Collage type & period tabs
  const collageTypeTabs = document.querySelectorAll<HTMLButtonElement>("[data-collage-type]");
  collageTypeTabs.forEach((btn) => {
    btn.addEventListener("click", () => {
      setActiveTab(collageTypeTabs, btn);
      collageType = (btn.dataset.collageType as "albums" | "artists") || "albums";
      loadCollage(activeRunId);
    });
  });

  const collagePeriodTabs = document.querySelectorAll<HTMLButtonElement>("[data-collage-period]");
  collagePeriodTabs.forEach((btn) => {
    btn.addEventListener("click", () => {
      setActiveTab(collagePeriodTabs, btn);
      collagePeriod = btn.dataset.collagePeriod || "1month";
      loadCollage(activeRunId);
    });
  });

  $id("downloadCollageBtn")?.addEventListener("click", exportCollagePNG);

  // Frequency mode tabs
  const freqTabs = document.querySelectorAll<HTMLButtonElement>("[data-freq-mode]");
  freqTabs.forEach((btn) => {
    btn.addEventListener("click", () => {
      setActiveTab(freqTabs, btn);
      freqMode = (btn.dataset.freqMode as "daily" | "hourly") || "daily";
      renderFrequencyChart();
    });
  });

  // Keep charts synced with theme toggle
  themeObserver = new MutationObserver(() => {
    if (!isAudioPage()) return;
    if (freqDailyData && freqHourlyData) renderFrequencyChart();
    if (lastGenreData) renderGenreChart(lastGenreData.labels, lastGenreData.values);
  });
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });

  // Boot
  (async () => {
    loadUserProfile(runId);
    await updateDashboard(runId, true);
    loadObsession(runId);
    loadFrequencyGraph(runId);
    await sleep(500);
    if (runId === activeRunId && isAudioPage()) {
      await loadFavoriteTracks("loved", runId);
    }
  })();

  // Poll only live playback + recent plays every 50s (hemat API call)
  dashboardTimer = setInterval(() => updateDashboard(runId, false), 50000);
}
