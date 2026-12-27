import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export const MUSIC_SITE_URL = "https://music.pccfree.space";
export const MUSIC_COVER_PATH = "/music/cover.png";
export const MUSIC_COVER_URL = `${MUSIC_SITE_URL}${MUSIC_COVER_PATH}`;

const MUSIC_DIR = path.join(process.cwd(), "public", "music");
const SUPPORTED_EXTENSIONS = new Set([
  ".mp3",
  ".m4a",
  ".wav",
  ".ogg",
  ".flac",
  ".aac",
]);

function createFallbackId(stem) {
  const isAscii = /^[\x20-\x7E]+$/.test(stem);
  if (isAscii) {
    const slug = stem
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40)
      .replace(/-+$/g, "");
    if (slug) {
      return slug;
    }
  }
  return crypto.createHash("sha256").update(stem).digest("hex").slice(0, 8);
}

function parseSongFilename(filename) {
  const rawExt = path.extname(filename);
  const ext = rawExt.slice(1).toUpperCase();
  const rawStem = filename.slice(0, filename.length - rawExt.length);
  const stem = rawStem.normalize("NFC").trim();

  let baseId;
  let order = -1;
  let title;
  let artist = "";

  const songNumbered = stem.match(/^song-(\d+)-(.+)-([^-]+)$/i);
  const plainNumbered = !songNumbered
    ? stem.match(/^(\d+)-(.+)-([^-]+)$/)
    : null;

  if (songNumbered) {
    baseId = songNumbered[1];
    order = Number(songNumbered[1]);
    title = songNumbered[2].trim();
    artist = songNumbered[3].trim();
  } else if (plainNumbered) {
    baseId = plainNumbered[1];
    order = Number(plainNumbered[1]);
    title = plainNumbered[2].trim();
    artist = plainNumbered[3].trim();
  } else {
    const lastDash = stem.lastIndexOf("-");
    if (lastDash > 0 && lastDash < stem.length - 1) {
      title = stem.slice(0, lastDash).trim();
      artist = stem.slice(lastDash + 1).trim();
    } else {
      title = stem;
    }
    baseId = createFallbackId(stem);
  }

  // Keep raw on-disk filename (NOT normalized) so URLs match exact bytes on macOS NFD & Linux NFC.
  const audioSrc = `/music/${encodeURIComponent(filename)}`;
  const audioUrl = `${MUSIC_SITE_URL}${audioSrc}`;

  return {
    baseId,
    order,
    title: title || stem,
    artist,
    ext,
    filename,
    audioSrc,
    audioUrl,
  };
}

export function getAllSongs() {
  if (!fs.existsSync(MUSIC_DIR)) {
    return [];
  }

  const entries = fs.readdirSync(MUSIC_DIR, { withFileTypes: true });
  const audioFiles = entries
    .filter((entry) => {
      if (!entry.isFile() || entry.name.startsWith(".")) {
        return false;
      }
      const ext = path.extname(entry.name).toLowerCase();
      return SUPPORTED_EXTENSIONS.has(ext);
    })
    .map((entry) => entry.name);

  const parsed = audioFiles.map(parseSongFilename);

  parsed.sort((a, b) => {
    const aNum = a.order >= 0;
    const bNum = b.order >= 0;
    if (aNum && bNum) {
      if (b.order !== a.order) {
        return b.order - a.order;
      }
      return a.title.localeCompare(b.title);
    }
    if (aNum !== bNum) {
      return aNum ? -1 : 1;
    }
    return a.title.localeCompare(b.title);
  });

  const usedIds = new Map();
  return parsed.map((item) => {
    const count = usedIds.get(item.baseId) ?? 0;
    usedIds.set(item.baseId, count + 1);
    const id = count === 0 ? item.baseId : `${item.baseId}-${count + 1}`;

    return {
      id,
      order: item.order,
      title: item.title,
      artist: item.artist,
      ext: item.ext,
      audioSrc: item.audioSrc,
      audioUrl: item.audioUrl,
      shareUrl: `${MUSIC_SITE_URL}/${id}`,
    };
  });
}

export function getSongById(id) {
  const songs = getAllSongs();
  const index = songs.findIndex((song) => song.id === id);
  if (index === -1) {
    return null;
  }

  const total = songs.length;
  const prevSong = total > 1 ? songs[(index - 1 + total) % total] : null;
  const nextSong = total > 1 ? songs[(index + 1) % total] : null;

  return {
    song: songs[index],
    prevSong,
    nextSong,
    index,
    total,
  };
}
