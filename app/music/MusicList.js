"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

const noopSubscribe = () => () => {};
const getClientBasePath = () =>
  window.location.pathname.startsWith("/music") ? "/music" : "";
const getServerBasePath = () => "";

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return "0:00";
  }
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export default function MusicList({ songs }) {
  const basePath = useSyncExternalStore(
    noopSubscribe,
    getClientBasePath,
    getServerBasePath,
  );
  const audioRef = useRef(null);
  const copyTimerRef = useRef(null);

  const [query, setQuery] = useState("");
  const [activeId, setActiveId] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [copiedId, setCopiedId] = useState(null);

  const activeSong = useMemo(
    () => songs.find((song) => song.id === activeId) ?? null,
    [songs, activeId],
  );

  const filteredSongs = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) {
      return songs;
    }
    return songs.filter(
      (song) =>
        song.title.toLowerCase().includes(trimmed) ||
        song.artist.toLowerCase().includes(trimmed),
    );
  }, [songs, query]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleToggleTrack = (song) => {
    const audio = audioRef.current;
    if (!audio) {
      return;
    }

    if (activeId === song.id) {
      if (audio.paused) {
        audio.play().catch(() => setIsPlaying(false));
      } else {
        audio.pause();
      }
      return;
    }

    setActiveId(song.id);
    setCurrentTime(0);
    setDuration(0);
    audio.src = song.audioSrc;
    audio.load();
    audio.play().catch(() => setIsPlaying(false));
  };

  const handleToggleMiniPlay = () => {
    const audio = audioRef.current;
    if (!audio || !activeSong) {
      return;
    }
    if (audio.paused) {
      audio.play().catch(() => setIsPlaying(false));
    } else {
      audio.pause();
    }
  };

  const handleSeek = (event) => {
    const audio = audioRef.current;
    const nextTime = Number(event.target.value);
    if (!audio || !Number.isFinite(nextTime)) {
      return;
    }
    audio.currentTime = nextTime;
    setCurrentTime(nextTime);
  };

  const handleCopyLink = async (song) => {
    try {
      await navigator.clipboard.writeText(song.shareUrl);
      setCopiedId(song.id);
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => {
        setCopiedId(null);
      }, 2000);
    } catch {
      // Clipboard API may be unavailable in restricted contexts.
    }
  };

  return (
    <div
      className={`min-h-screen bg-zinc-50 px-4 py-10 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 sm:px-6 ${
        activeSong ? "pb-32" : "pb-16"
      }`}
    >
      <main className="mx-auto max-w-2xl">
        <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium tracking-[0.2em] text-emerald-600 uppercase dark:text-emerald-400">
              music.pccfree.space
            </p>
            <h1 className="mt-1.5 text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
              Shared by Charlie
            </h1>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              共 {songs.length} 首
            </p>
          </div>

          {songs.length > 0 && (
            <div className="relative w-full sm:w-56">
              <svg
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="搜索歌名或歌手..."
                aria-label="搜索歌名或歌手"
                className="w-full rounded-xl border border-zinc-200 bg-white py-2 pr-3 pl-9 text-sm text-zinc-900 outline-none transition-colors placeholder:text-zinc-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500"
              />
            </div>
          )}
        </header>

        {songs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-12 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
            暂无音频文件。将音频放入{" "}
            <code className="rounded bg-zinc-100 px-1.5 py-0.5 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
              public/music/
            </code>{" "}
            后重新构建即可自动展示。
          </div>
        ) : filteredSongs.length === 0 ? (
          <div className="rounded-2xl border border-zinc-200 bg-white p-10 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
            未找到匹配「{query.trim()}」的歌曲
          </div>
        ) : (
          <ul className="divide-y divide-zinc-200/80 overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-sm dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">
            {filteredSongs.map((song) => {
              const isActive = activeId === song.id;
              const isSongPlaying = isActive && isPlaying;
              const isCopied = copiedId === song.id;

              return (
                <li
                  key={song.id}
                  className={`flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/50 sm:px-5 ${
                    isActive ? "bg-emerald-50/70 dark:bg-emerald-950/30" : ""
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleToggleTrack(song)}
                    aria-label={
                      isSongPlaying
                        ? `暂停 ${song.title}`
                        : `播放 ${song.title}`
                    }
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all ${
                      isActive
                        ? "bg-emerald-600 text-white shadow-sm hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400"
                        : "bg-zinc-100 text-zinc-700 hover:bg-emerald-100 hover:text-emerald-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-emerald-900/60 dark:hover:text-emerald-300"
                    }`}
                  >
                    {isSongPlaying ? (
                      <svg
                        className="h-4 w-4"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <rect x="6" y="5" width="4" height="14" rx="1" />
                        <rect x="14" y="5" width="4" height="14" rx="1" />
                      </svg>
                    ) : (
                      <svg
                        className="ml-0.5 h-4 w-4"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l10.64-6.86a1 1 0 0 0 0-1.7L9.52 4.29A1 1 0 0 0 8 5.14Z" />
                      </svg>
                    )}
                  </button>

                  <a
                    href={`${basePath}/${song.id}`}
                    className="group min-w-0 flex-1 py-0.5"
                  >
                    <div
                      className={`truncate text-sm font-medium sm:text-base ${
                        isActive
                          ? "text-emerald-700 dark:text-emerald-300"
                          : "text-zinc-900 group-hover:text-emerald-700 dark:text-zinc-100 dark:group-hover:text-emerald-300"
                      }`}
                    >
                      {song.title}
                    </div>
                    {song.artist && (
                      <div className="mt-0.5 truncate text-xs text-zinc-500 dark:text-zinc-400 sm:text-sm">
                        {song.artist}
                      </div>
                    )}
                  </a>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleCopyLink(song)}
                      aria-label={`复制 ${song.title} 的分享链接`}
                      className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                    >
                      {isCopied ? (
                        <span className="text-emerald-600 dark:text-emerald-400">
                          已复制
                        </span>
                      ) : (
                        "复制链接"
                      )}
                    </button>

                    <a
                      href={`${basePath}/${song.id}`}
                      aria-label={`打开 ${song.title} 播放页`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                    >
                      <svg
                        className="h-4 w-4"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="m9 18 6-6-6-6" />
                      </svg>
                    </a>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </main>

      {activeSong && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-zinc-200/80 bg-white/95 px-4 py-3 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-900/95">
          <div className="mx-auto flex max-w-2xl flex-col gap-2">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleToggleMiniPlay}
                aria-label={isPlaying ? "暂停" : "播放"}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white transition-colors hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400"
              >
                {isPlaying ? (
                  <svg
                    className="h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <rect x="6" y="5" width="4" height="14" rx="1" />
                    <rect x="14" y="5" width="4" height="14" rx="1" />
                  </svg>
                ) : (
                  <svg
                    className="ml-0.5 h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l10.64-6.86a1 1 0 0 0 0-1.7L9.52 4.29A1 1 0 0 0 8 5.14Z" />
                  </svg>
                )}
              </button>

              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  {activeSong.title}
                </div>
                {activeSong.artist && (
                  <div className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                    {activeSong.artist}
                  </div>
                )}
              </div>

              <a
                href={`${basePath}/${activeSong.id}`}
                className="shrink-0 rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 dark:border-zinc-700 dark:text-zinc-200 dark:hover:border-emerald-700 dark:hover:bg-emerald-950/50 dark:hover:text-emerald-300"
              >
                播放页
              </a>
            </div>

            <div className="flex items-center gap-2.5 text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
              <span>{formatTime(currentTime)}</span>
              <input
                type="range"
                min={0}
                max={duration || 0}
                step={0.1}
                value={Math.min(currentTime, duration || 0)}
                onChange={handleSeek}
                aria-label="播放进度"
                className="h-1 flex-1 cursor-pointer accent-emerald-600 dark:accent-emerald-400"
              />
              <span>{formatTime(duration)}</span>
            </div>
          </div>
        </div>
      )}

      <audio
        ref={audioRef}
        preload="none"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => setIsPlaying(false)}
        onLoadedMetadata={(event) => {
          const nextDuration = event.currentTarget.duration;
          setDuration(Number.isFinite(nextDuration) ? nextDuration : 0);
        }}
        onTimeUpdate={(event) => {
          setCurrentTime(event.currentTarget.currentTime);
        }}
      />
    </div>
  );
}
