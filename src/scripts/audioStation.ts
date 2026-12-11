declare const Chart: any;

const LB_USER = import.meta.env.PUBLIC_LISTENBRAINZ_USER || "yogip45";
const LB_BASE = "https://api.listenbrainz.org/1";
const MB_BASE = "https://musicbrainz.org/ws/2";

let allTracks: any[] = [];
let currentPage = 1;
const tracksPerPage = 7;
let genreChart: any = null;

let collageType: "albums" | "artists" = "albums";
let collagePeriod = "1month";
let currentCollageItems: any[] = [];

let frequencyChart: any = null;
let freqDailyData: { labels: string[]; values: number[] } | null = null;
let freqHourlyData: { labels: string[]; values: number[] } | null = null;
let freqMode: "daily" | "hourly" = "daily";

interface TrackMediaInfo {
  cover: string;
  previewUrl: string | null;
}

const imageCache: Record<string, string> = {};
const trackMediaCache: Record<string, TrackMediaInfo> = {};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const $id = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T | null;

// --- AUDIO PREVIEW PLAYER STATE ---
let previewAudio: HTMLAudioElement | null = null;
let activePreviewUrl: string | null = null;

function syncPreviewButtons() {
  const isPlaying = Boolean(
    previewAudio && !previewAudio.paused && activePreviewUrl,
  );

  document
    .querySelectorAll<HTMLButtonElement>("[data-preview-url]")
    .forEach((btn) => {
      const url = btn.dataset.previewUrl || "";
      const isThisActive = isPlaying && url === activePreviewUrl;
      const iconEl = btn.querySelector("i");
      const labelEl = btn.querySelector(".preview-label");

      if (iconEl) {
        iconEl.className = isThisActive
          ? "fa-solid fa-pause"
          : "fa-solid fa-play";
      }
      if (labelEl) {
        labelEl.textContent = isThisActive ? "Pause" : "Preview";
      }
      btn.classList.toggle("bg-amber-eye", isThisActive);
      btn.classList.toggle("text-[#181413]", isThisActive);
      btn.classList.toggle("border-amber-eye", isThisActive);
    });

  const barToggleIcon = $id("miniPlayerToggleIcon");
  if (barToggleIcon) {
    barToggleIcon.className = isPlaying
      ? "fa-solid fa-pause"
      : "fa-solid fa-play";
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

function toggleTrackPreview(
  previewUrl: string,
  title: string,
  artist: string,
  cover: string,
) {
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
  if (barCover) barCover.src = cover || getFallbackAvatar(artist);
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
  if (!res.ok) throw new Error(`LB HTTP ${res.status}`);
  return res.json();
}

function mapPeriodToLbRange(period: string): string {
  if (period === "7day") return "week";
  if (period === "1month") return "month";
  return "all_time";
}

function getFallbackAvatar(name: string): string {
  const initials = (name || "?")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">
    <rect width="200" height="200" fill="#2c2422"/>
    <text x="50%" y="52%" dominant-baseline="middle" text-anchor="middle" fill="#d47633" font-family="monospace" font-weight="bold" font-size="64">${initials}</text>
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
      artists.find((a: any) => a.name?.toLowerCase() === name.toLowerCase()) ||
      artists[0];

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
        (data.results || []).find(
          (r: any) => r.artistName.toLowerCase() === name.toLowerCase(),
        ) ||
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

async function getTrackMedia(
  trackName: string,
  artistName: string,
): Promise<TrackMediaInfo> {
  const cacheKey = `${artistName.toLowerCase()}::${trackName.toLowerCase()}`;
  if (trackMediaCache[cacheKey]) return trackMediaCache[cacheKey];

  let cover = "";
  let previewUrl: string | null = null;

  try {
    const results = await searchDeezer(
      `artist:"${artistName}" track:"${trackName}"`,
    );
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

async function getTrackArtwork(
  trackName: string,
  artistName: string,
): Promise<string> {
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

  // 1. Cover Art Archive dari ListenBrainz jika tersedia
  if (caaReleaseMbid && caaId) {
    const caaUrl = `https://coverartarchive.org/release/${caaReleaseMbid}/${caaId}-500.jpg`;
    imageCache[cacheKey] = caaUrl;
    return caaUrl;
  }

  // 2. Deezer Album Search
  try {
    const results = await searchDeezer(
      `artist:"${artistName}" album:"${albumName}"`,
    );
    if (results[0]?.album?.cover_big) {
      imageCache[cacheKey] = results[0].album.cover_big;
      return results[0].album.cover_big;
    }
  } catch {}

  return getTrackArtwork(albumName, artistName);
}

function escapeAttr(str: string): string {
  return (str || "")
    .replaceAll('"', "&" + "quot;")
    .replaceAll("'", "&" + "#39;");
}

function buildListenBrainzSearchUrl(track: string, artist: string): string {
  return `https://listenbrainz.org/search/?search_term=${encodeURIComponent(`${track} ${artist}`)}`;
}

// --- PROFILE & TOTAL SCROBBLES ---
async function loadUserProfile() {
  const avatarEl = $id<HTMLImageElement>("user-avatar");
  const nameEl = $id("user-display-name");

  if (nameEl) nameEl.textContent = LB_USER;
  if (avatarEl && !avatarEl.getAttribute("src")) {
    avatarEl.src = getFallbackAvatar(LB_USER);
  }

  try {
    const countRes = await fetchListenBrainz(`/user/${LB_USER}/listen-count`);
    const total = countRes?.payload?.count;
    if (typeof total === "number" && $id("total-scrobbles")) {
      $id("total-scrobbles")!.textContent = total.toLocaleString();
    }
  } catch {}
}

// --- FAVORITE / CURATED TRACKS ---
async function loadFavoriteTracks(mode: "loved" | "top7d" = "loved") {
  const container = $id("favorite-tracks-grid");
  if (!container) return;

  container.innerHTML = `<div class="col-span-full font-mono text-brown-muted py-3 text-[0.85rem]">Fetching ${
    mode === "loved" ? "loved tracks" : "top rotation"
  }...</div>`;

  try {
    let items: { name: string; artist: string; badge: string; url: string }[] = [];

    if (mode === "loved") {
      // Ambil feedback 'Love' di ListenBrainz
      const fbRes = await fetchListenBrainz(
        `/feedback/user/${LB_USER}/get-feedback`,
        { score: "1", metadata: "true", count: "8" },
      );
      const feedbacks = fbRes?.feedback || [];
      items = feedbacks
        .filter((f: any) => f.track_metadata?.track_name)
        .map((f: any) => {
          const name = f.track_metadata.track_name;
          const artist = f.track_metadata.artist_name || "Unknown Artist";
          return {
            name,
            artist,
            badge: `<i class="fa-solid fa-heart"></i>`,
            url: buildListenBrainzSearchUrl(name, artist),
          };
        });

      // Fallback otomatis ke Top All-Time Recordings kalau belum ada feedback 'Love' di ListenBrainz
      if (!items.length) {
        const allTimeRes = await fetchListenBrainz(
          `/stats/user/${LB_USER}/recordings`,
          { range: "all_time", count: "8" },
        );
        const recs = allTimeRes?.payload?.recordings || [];
        items = recs.map((r: any) => ({
          name: r.track_name,
          artist: r.artist_name,
          badge: `${r.listen_count}x`,
          url: buildListenBrainzSearchUrl(r.track_name, r.artist_name),
        }));
      }
    } else {
      const topRes = await fetchListenBrainz(
        `/stats/user/${LB_USER}/recordings`,
        { range: "week", count: "8" },
      );
      const recs = topRes?.payload?.recordings || [];
      items = recs.map((r: any) => ({
        name: r.track_name,
        artist: r.artist_name,
        badge: `${r.listen_count}x`,
        url: buildListenBrainzSearchUrl(r.track_name, r.artist_name),
      }));
    }

    if (!items.length) {
      container.innerHTML = `<div class="col-span-full text-brown-muted py-2 text-[0.88rem]">Belum ada lagu di daftar ini.</div>`;
      return;
    }

    const cardsHtml: string[] = [];
    for (const t of items) {
      const media = await getTrackMedia(t.name, t.artist);
      const fallback = getFallbackAvatar(t.artist);

      const previewBtnHtml = media.previewUrl
        ? `<button
            type="button"
            data-preview-url="${escapeAttr(media.previewUrl)}"
            data-preview-title="${escapeAttr(t.name)}"
            data-preview-artist="${escapeAttr(t.artist)}"
            data-preview-cover="${escapeAttr(media.cover)}"
            title="Play 30s preview"
            class="preview-trigger-btn w-8 h-8 rounded-full border border-border-warm bg-bg-main text-brown-dark hover:border-amber-eye hover:text-amber-eye inline-flex items-center justify-center shrink-0 text-xs transition-colors cursor-pointer"
          >
            <i class="fa-solid fa-play"></i>
          </button>`
        : "";

      cardsHtml.push(`
        <div class="flex items-center gap-2.5 py-2.5 px-3 border border-border-warm rounded-[10px] bg-bg-warm transition-all duration-200 hover:border-accent hover:bg-bg-card">
          ${previewBtnHtml}
          <a href="${t.url}" target="_blank" rel="noopener" class="flex items-center gap-3 min-w-0 flex-1 no-underline text-inherit">
            <img src="${media.cover}" class="w-[44px] h-[44px] rounded-lg object-cover shrink-0" alt="${escapeAttr(t.name)}" loading="lazy" onerror="this.onerror=null;this.src='${fallback}'">
            <div class="overflow-hidden flex-1">
              <h6 class="font-bold mb-0 truncate text-[0.9rem] text-brown-dark">${t.name}</h6>
              <p class="text-brown-muted mb-0 truncate text-[0.82rem]">${t.artist}</p>
            </div>
            <span class="text-[0.72rem] text-amber-eye bg-amber-eye/12 py-0.5 px-2 rounded-md whitespace-nowrap font-semibold">${t.badge}</span>
          </a>
        </div>
      `);
      await sleep(80);
    }

    container.innerHTML = cardsHtml.join("");
    syncPreviewButtons();
  } catch {
    container.innerHTML = `<div class="col-span-full text-red-500 text-[0.88rem]">Gagal memuat daftar lagu favorit.</div>`;
  }
}

// --- RECENT HISTORY PAGINATION ---
async function renderRecentPage(page: number) {
  currentPage = page;
  const start = (page - 1) * tracksPerPage;
  const paged = allTracks.slice(start, start + tracksPerPage);
  const listEl = $id("recent-list");
  if (!listEl) return;

  listEl.innerHTML = paged
    .map((listen, idx) => {
      const meta = listen.track_metadata || {};
      const title = meta.track_name || "Unknown Track";
      const artist = meta.artist_name || "Unknown Artist";
      const fallback = getFallbackAvatar(artist);
      const cached =
        trackMediaCache[`${artist.toLowerCase()}::${title.toLowerCase()}`]?.cover;

      return `
        <div class="flex items-center gap-3 py-2.5 border-b border-border-warm last:border-b-0">
          <img id="recent-thumb-${start + idx}" src="${cached || fallback}" class="w-11 h-11 rounded-lg object-cover shrink-0" alt="${escapeAttr(title)}" onerror="this.onerror=null;this.src='${fallback}'">
          <div class="overflow-hidden">
            <h6 class="mb-0 truncate font-bold text-[0.9rem] text-brown-dark">${title}</h6>
            <p class="mb-0 text-brown-muted text-[0.82rem] truncate">${artist}</p>
          </div>
        </div>`;
    })
    .join("");

  const pageInfo = $id("page-info");
  const prevBtn = $id<HTMLButtonElement>("prev-page");
  const nextBtn = $id<HTMLButtonElement>("next-page");
  if (pageInfo) pageInfo.textContent = String(currentPage).padStart(2, "0");
  if (prevBtn) prevBtn.disabled = currentPage === 1;
  if (nextBtn) nextBtn.disabled = start + tracksPerPage >= allTracks.length;

  // Lazy-fetch artwork dari Deezer/iTunes untuk baris yang tampil
  for (let i = 0; i < paged.length; i++) {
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
async function fetchArtistInfo(name: string) {
  const bioEl = $id("artist-bio");
  if (!bioEl) return;

  try {
    const wikiRes = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(name)}`,
    );
    if (wikiRes.ok) {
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
    if (mbRes.ok) {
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

  bioEl.textContent = "No bio available.";
}

// --- SIMILAR ARTISTS (MUSICBRAINZ TAG ENGINE) ---
async function fetchSimilar(name: string) {
  const simEl = $id("similar-artists");
  if (!simEl) return;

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
      const filtered = (simData.artists || [])
        .filter((a: any) => a.name.toLowerCase() !== name.toLowerCase())
        .slice(0, 12);

      if (filtered.length) {
        simEl.innerHTML = filtered
          .map(
            (art: any) =>
              `<div class="py-2 px-2.5 rounded-lg text-[0.76rem] text-[#f2ece9] bg-[#382e2b] border border-[#4a3d39] truncate font-mono">${art.name}</div>`,
          )
          .join("");
        return;
      }
    }
  } catch {}

  // Fallback: pakai Top Artists user sendiri selain artis #1
  try {
    const lbTop = await fetchListenBrainz(`/stats/user/${LB_USER}/artists`, {
      range: "all_time",
      count: "13",
    });
    const list = (lbTop?.payload?.artists || [])
      .filter((a: any) => a.artist_name.toLowerCase() !== name.toLowerCase())
      .slice(0, 12);

    simEl.innerHTML = list
      .map(
        (art: any) =>
          `<div class="py-2 px-2.5 rounded-lg text-[0.76rem] text-[#f2ece9] bg-[#382e2b] border border-[#4a3d39] truncate font-mono">${art.artist_name}</div>`,
      )
      .join("");
  } catch {}
}

function renderGenreChart(labels: string[], data: number[]) {
  const canvas = $id<HTMLCanvasElement>("genreChart");
  if (!canvas || typeof Chart === "undefined") return;

  if (genreChart) genreChart.destroy();
  const mutedColor =
    getComputedStyle(document.documentElement)
      .getPropertyValue("--brown-muted")
      .trim() || "#7c6f6b";

  genreChart = new Chart(canvas.getContext("2d"), {
    type: "doughnut",
    data: {
      labels,
      datasets: [
        {
          data,
          backgroundColor: [
            "#d47633",
            "#87685d",
            "#2c2422",
            "#a68579",
            "#cbbeb9",
          ],
          borderWidth: 0,
        },
      ],
    },
    options: {
      cutout: "68%",
      plugins: {
        legend: {
          position: "bottom",
          labels: {
            color: mutedColor,
            boxWidth: 10,
            font: { size: 11, family: "JetBrains Mono" },
          },
        },
      },
    },
  });
}

// --- 3x3 VISUAL COLLAGE ---
async function loadCollage() {
  const grid = $id("collage-grid");
  if (!grid) return;

  grid.innerHTML = `<div class="py-12 text-center font-mono text-brown-muted col-span-full text-[0.85rem]">Preparing ${collageType} data...</div>`;

  const range = mapPeriodToLbRange(collagePeriod);
  const endpoint =
    collageType === "albums"
      ? `/stats/user/${LB_USER}/releases`
      : `/stats/user/${LB_USER}/artists`;

  try {
    const res = await fetchListenBrainz(endpoint, { range, count: "9" });
    const rawList =
      collageType === "albums"
        ? res?.payload?.releases || []
        : res?.payload?.artists || [];

    if (!rawList.length) {
      grid.innerHTML = `<div class="py-8 text-center text-brown-muted col-span-full text-[0.88rem]">No listening data for this period.</div>`;
      return;
    }

    const items = [];
    for (let i = 0; i < rawList.length; i++) {
      const entry = rawList[i];
      const isAlbum = collageType === "albums";
      const title = isAlbum ? entry.release_name : entry.artist_name;
      const artistName = entry.artist_name;
      const plays = entry.listen_count || 0;
      const subtitle = isAlbum
        ? `${artistName} · ${plays} plays`
        : `${plays} plays`;

      const imgUrl = isAlbum
        ? await getAlbumArtwork(
            title,
            artistName,
            entry.caa_release_mbid,
            entry.caa_id,
          )
        : await getArtistImage(artistName);

      items.push({
        rank: String(i + 1).padStart(2, "0"),
        title,
        subtitle,
        url: buildListenBrainzSearchUrl(title, isAlbum ? artistName : ""),
        imgUrl,
        fallback: getFallbackAvatar(artistName),
      });

      await sleep(80);
    }

    currentCollageItems = items;

    grid.innerHTML = items
      .map(
        (item, idx) => `
          <a href="${item.url}" target="_blank" rel="noopener" class="collage-tile" title="${escapeAttr(item.title)} (${escapeAttr(item.subtitle)})">
            <span class="collage-rank">${idx === 0 ? "#01" : "#" + item.rank}</span>
            <img src="${item.imgUrl}" alt="${escapeAttr(item.title)}" loading="lazy" onerror="this.onerror=null;this.src='${item.fallback}'">
            <div class="collage-overlay">
              <div class="collage-title truncate">${item.title}</div>
              <div class="collage-sub truncate">${item.subtitle}</div>
            </div>
          </a>`,
      )
      .join("");
  } catch {
    grid.innerHTML = `<div class="py-8 text-center text-red-500 col-span-full text-[0.88rem]">Failed to load ListenBrainz collage.</div>`;
  }
}

async function exportCollagePNG() {
  if (!currentCollageItems.length) return;
  const btn = $id<HTMLButtonElement>("downloadCollageBtn");
  const origHtml = btn?.innerHTML || "";
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1"></i>Rendering';
  }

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

    const grad = ctx.createLinearGradient(
      0,
      y + boxSize * 0.55,
      0,
      y + boxSize,
    );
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
    const label = isHero
      ? `#01 · ${item.subtitle}`
      : `#${item.rank} · ${item.subtitle}`;
    ctx.fillText(
      label.slice(0, isHero ? 36 : 25),
      x + pad,
      y + boxSize - (isHero ? 18 : 12),
    );
  }

  const link = document.createElement("a");
  link.download = `yog-listenbrainz-${collageType}-${collagePeriod}${
    isMobile ? "-3x4" : ""
  }.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();

  if (btn) {
    btn.disabled = false;
    btn.innerHTML = origHtml;
  }
}

// --- CURRENT OBSESSION (7-DAY PEAK TRACK) ---
async function loadObsession() {
  const card = $id("obsession-card");
  try {
    const res = await fetchListenBrainz(`/stats/user/${LB_USER}/recordings`, {
      range: "week",
      count: "1",
    });
    const topTrack = res?.payload?.recordings?.[0];
    if (!topTrack) {
      if (card) card.style.display = "none";
      return;
    }

    const trackName = topTrack.track_name;
    const artistName = topTrack.artist_name;

    if ($id("obsession-track")) $id("obsession-track")!.textContent = trackName;
    if ($id("obsession-artist"))
      $id("obsession-artist")!.textContent = artistName;
    if ($id("obsession-plays"))
      $id("obsession-plays")!.textContent = `${topTrack.listen_count}x`;
    if ($id("obsession-sublabel"))
      $id("obsession-sublabel")!.textContent = "THIS WEEK";
    if ($id("obsession-meta"))
      $id("obsession-meta")!.textContent = "7-DAY PEAK ROTATION";
    const linkEl = $id<HTMLAnchorElement>("obsession-link");
    if (linkEl) linkEl.href = `https://listenbrainz.org/user/${LB_USER}/`;

    const artEl = $id<HTMLImageElement>("obsession-art");
    if (artEl) artEl.src = getFallbackAvatar(artistName);

    const media = await getTrackMedia(trackName, artistName);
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
async function loadFrequencyGraph() {
  try {
    const nowSec = Math.floor(Date.now() / 1000);
    const sevenDaysAgo = nowSec - 7 * 24 * 60 * 60;
    const res = await fetchListenBrainz(`/user/${LB_USER}/listens`, {
      min_ts: String(sevenDaysAgo),
      count: "100",
    });

    const listens = res?.payload?.listens || [];

    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const dailyCounts: { key: string; label: string }[] = [];
    const dayMap: Record<string, number> = {};

    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      const label =
        i === 0 ? "Today" : `${dayNames[d.getDay()]} ${d.getDate()}`;
      dayMap[key] = 0;
      dailyCounts.push({ key, label });
    }

    const hourlyLabels = Array.from(
      { length: 24 },
      (_, h) => `${String(h).padStart(2, "0")}:00`,
    );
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

function renderFrequencyChart() {
  const canvasEl = $id<HTMLCanvasElement>("frequencyChart");
  if (
    !canvasEl ||
    !freqDailyData ||
    !freqHourlyData ||
    typeof Chart === "undefined"
  )
    return;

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
      maxVal > 0 ? `${activeData.labels[peakIdx]} (${maxVal}x)` : "—";
  }

  const mutedColor =
    getComputedStyle(document.documentElement)
      .getPropertyValue("--brown-muted")
      .trim() || "#87685d";
  const gridColor = "rgba(135, 104, 93, 0.14)";

  if (frequencyChart) frequencyChart.destroy();

  const ctx = canvasEl.getContext("2d")!;
  const gradient = ctx.createLinearGradient(0, 0, 0, 240);
  gradient.addColorStop(0, "rgba(212, 118, 51, 0.45)");
  gradient.addColorStop(1, "rgba(212, 118, 51, 0.02)");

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
                i === peakIdx ? "#d47633" : "rgba(135, 104, 93, 0.55)",
              )
            : gradient,
          borderColor: "#d47633",
          borderWidth: isDaily ? 0 : 2.5,
          borderRadius: isDaily ? 8 : 0,
          maxBarThickness: 44,
          fill: !isDaily,
          tension: 0.35,
          pointRadius: isDaily ? 0 : 3,
          pointHoverRadius: 5,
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
          padding: 10,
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
            color: mutedColor,
            font: { family: "JetBrains Mono", size: 11 },
            maxRotation: 0,
            autoSkip: !isDaily,
            maxTicksLimit: isDaily ? 7 : 8,
          },
        },
        y: {
          beginAtZero: true,
          border: { display: false },
          grid: { color: gridColor },
          ticks: {
            precision: 0,
            color: mutedColor,
            font: { family: "JetBrains Mono", size: 11 },
          },
        },
      },
    },
  });
}

// --- MAIN DASHBOARD ---
async function updateDashboard() {
  // 1. Playing Now + Recent Listens
  Promise.all([
    fetchListenBrainz(`/user/${LB_USER}/playing-now`).catch(() => null),
    fetchListenBrainz(`/user/${LB_USER}/listens`, { count: "50" }),
  ])
    .then(async ([playingNowRes, listensRes]) => {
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
      const vizEl = $id("viz");
      if (activeListen) {
        if (statusEl) {
          statusEl.textContent = "NOW PLAYING";
          statusEl.style.backgroundColor = "var(--eye-amber)";
        }
        if (vizEl) vizEl.style.display = "flex";
      } else {
        if (statusEl) {
          statusEl.textContent = "LAST PLAYED";
          statusEl.style.backgroundColor = "var(--accent-color)";
        }
        if (vizEl) vizEl.style.display = "none";
      }

      fetchArtistInfo(artistTitle);
      renderRecentPage(1);

      const media = await getTrackMedia(trackTitle, artistTitle);
      const artEl = $id<HTMLImageElement>("album-art");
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

  // 2. Top Artist 30D for Recommendation Engine
  fetchListenBrainz(`/stats/user/${LB_USER}/artists`, {
    range: "month",
    count: "1",
  })
    .then((data) => {
      const artists = data?.payload?.artists || [];
      if (artists.length > 0) {
        if ($id("fav-artist-name"))
          $id("fav-artist-name")!.textContent = artists[0].artist_name;
        fetchSimilar(artists[0].artist_name);
      }
    })
    .catch(() => {});

  loadCollage();

  // 3. All-Time Top 10 Artists
  fetchListenBrainz(`/stats/user/${LB_USER}/artists`, {
    range: "all_time",
    count: "10",
  })
    .then(async (data) => {
      const artists = data?.payload?.artists || [];
      const listEl = $id("all-time-top-list");
      if (!artists.length || !listEl) return;

      const maxPlays = artists[0].listen_count || 1;
      listEl.innerHTML = artists
        .map((top: any, index: number) => {
          const rank = String(index + 1).padStart(2, "0");
          const plays = top.listen_count || 0;
          const pct = Math.max(8, Math.round((plays / maxPlays) * 100));
          const fallback = getFallbackAvatar(top.artist_name);
          const url = buildListenBrainzSearchUrl(top.artist_name, "");

          return `
            <a href="${url}" target="_blank" rel="noopener" class="group flex items-center gap-3 pb-2.5 border-b border-border-warm last:border-b-0 last:pb-0 no-underline text-inherit transition-transform duration-200 hover:translate-x-0.5">
              <div class="font-mono text-[0.82rem] font-bold w-6 shrink-0 ${
                index === 0 ? "text-amber-eye" : "text-brown-muted"
              }">${rank}</div>
              <img src="${fallback}" class="top-artist-thumb w-10 h-10 rounded-full object-cover shrink-0 border-[1.5px] ${
                index === 0 ? "border-amber-eye" : "border-border-warm"
              } bg-[#2c2422]" alt="${escapeAttr(top.artist_name)}" loading="lazy" />
              <div class="overflow-hidden flex-1">
                <div class="flex justify-between items-baseline gap-2">
                  <h6 class="font-bold mb-0 truncate text-[0.9rem] text-brown-dark">${top.artist_name}</h6>
                  <span class="font-mono text-brown-muted text-[0.72rem] whitespace-nowrap">${plays.toLocaleString()}</span>
                </div>
                <div class="w-full h-1 bg-bg-warm rounded-full overflow-hidden mt-1.5">
                  <div class="h-full rounded-full transition-all duration-500 ${
                    index === 0 ? "bg-amber-eye" : "bg-accent"
                  }" style="width: ${pct}%;"></div>
                </div>
              </div>
            </a>`;
        })
        .join("");

      const thumbs =
        listEl.querySelectorAll<HTMLImageElement>(".top-artist-thumb");
      for (let i = 0; i < artists.length; i++) {
        const realImg = await getArtistImage(artists[i].artist_name);
        if (thumbs[i]) thumbs[i].src = realImg;
        await sleep(90);
      }
    })
    .catch(() => {});

  // 4. 7-Day Genre Mix (via MusicBrainz Artist Tags)
  fetchListenBrainz(`/stats/user/${LB_USER}/artists`, {
    range: "week",
    count: "5",
  })
    .then(async (data) => {
      const artists = data?.payload?.artists || [];
      const tagCounts: Record<string, number> = {};

      for (const art of artists) {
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
          await sleep(1100); // hormati rate-limit MusicBrainz (1 req/sec)
        } catch {}
      }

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

// Event Bindings
export function initAudioStation() {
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

  $id("miniPlayerToggleBtn")?.addEventListener("click", () => {
    if (!previewAudio) return;
    if (previewAudio.paused) {
      previewAudio.play().catch(() => {});
    } else {
      previewAudio.pause();
    }
  });

  $id("miniPlayerCloseBtn")?.addEventListener("click", () => {
    stopPreviewPlayer(true);
  });

  $id("miniPlayerSeekWrap")?.addEventListener("click", (e) => {
    if (!previewAudio || !previewAudio.duration) return;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const ratio = Math.max(
      0,
      Math.min(1, (e.clientX - rect.left) / rect.width),
    );
    previewAudio.currentTime = ratio * previewAudio.duration;
  });

  $id("prev-page")?.addEventListener("click", () => {
    if (currentPage > 1) renderRecentPage(currentPage - 1);
  });

  $id("next-page")?.addEventListener("click", () => {
    if (currentPage * tracksPerPage < allTracks.length) {
      renderRecentPage(currentPage + 1);
    }
  });

  document
    .querySelectorAll<HTMLButtonElement>(".fav-tab-btn")
    .forEach((btn) => {
      btn.addEventListener("click", () => {
        document
          .querySelectorAll(".fav-tab-btn")
          .forEach((b) =>
            b.classList.remove(
              "active",
              "bg-accent",
              "text-white",
              "border-accent",
            ),
          );
        btn.classList.add("active", "bg-accent", "text-white", "border-accent");
        const mode = (btn.dataset.mode as "loved" | "top7d") || "loved";
        loadFavoriteTracks(mode);
      });
    });

  document
    .querySelectorAll<HTMLButtonElement>("[data-collage-type]")
    .forEach((btn) => {
      btn.addEventListener("click", () => {
        document
          .querySelectorAll("[data-collage-type]")
          .forEach((b) =>
            b.classList.remove("active", "bg-accent", "text-white"),
          );
        btn.classList.add("active", "bg-accent", "text-white");
        collageType =
          (btn.dataset.collageType as "albums" | "artists") || "albums";
        loadCollage();
      });
    });

  document
    .querySelectorAll<HTMLButtonElement>("[data-collage-period]")
    .forEach((btn) => {
      btn.addEventListener("click", () => {
        document
          .querySelectorAll("[data-collage-period]")
          .forEach((b) =>
            b.classList.remove("active", "bg-accent", "text-white"),
          );
        btn.classList.add("active", "bg-accent", "text-white");
        collagePeriod = btn.dataset.collagePeriod || "1month";
        loadCollage();
      });
    });

  $id("downloadCollageBtn")?.addEventListener("click", exportCollagePNG);

  document
    .querySelectorAll<HTMLButtonElement>("[data-freq-mode]")
    .forEach((btn) => {
      btn.addEventListener("click", () => {
        document
          .querySelectorAll("[data-freq-mode]")
          .forEach((b) =>
            b.classList.remove("active", "bg-accent", "text-white"),
          );
        btn.classList.add("active", "bg-accent", "text-white");
        freqMode = (btn.dataset.freqMode as "daily" | "hourly") || "daily";
        renderFrequencyChart();
      });
    });

  (async function boot() {
    loadUserProfile();
    await updateDashboard();
    loadObsession();
    loadFrequencyGraph();
    await sleep(600);
    await loadFavoriteTracks("loved");
  })();

  setInterval(updateDashboard, 50000);
}