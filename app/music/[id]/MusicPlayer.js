"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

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

export default function MusicPlayer({ song, prevSong, nextSong }) {
  const basePath = useSyncExternalStore(
    noopSubscribe,
    getClientBasePath,
    getServerBasePath,
  );
  const audioRef = useRef(null);
  const copyTimerRef = useRef(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isLooping, setIsLooping] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [copied, setCopied] = useState(false);

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) {
      return;
    }
    if (audio.paused) {
      audio.play().catch(() => setIsPlaying(false));
    } else {
      audio.pause();
    }
  }, []);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.code !== "Space") {
        return;
      }
      const tag = event.target?.tagName;
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "BUTTON" ||
        tag === "A"
      ) {
        return;
      }
      event.preventDefault();
      togglePlay();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [togglePlay]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleSeek = (event) => {
    const audio = audioRef.current;
    const nextTime = Number(event.target.value);
    if (!audio || !Number.isFinite(nextTime)) {
      return;
    }
    audio.currentTime = nextTime;
    setCurrentTime(nextTime);
  };

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(song.shareUrl);
      setCopied(true);
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch {
      // Clipboard API may be unavailable in restricted contexts.
    }
  };

  const backHref = basePath || "/";

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-emerald-50 via-white to-zinc-100 px-4 py-8 text-zinc-900 dark:from-zinc-950 dark:via-zinc-950 dark:to-emerald-950/30 dark:text-zinc-100">
      <div className="w-full max-w-sm rounded-3xl border border-emerald-100 bg-white/90 p-6 shadow-xl shadow-emerald-900/5 backdrop-blur-sm dark:border-zinc-800 dark:bg-zinc-900/90 dark:shadow-black/40 sm:p-7">
        <div className="mb-6 flex items-center justify-between gap-2 text-xs font-medium">
          <a
            href={backHref}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            <svg
              className="h-3.5 w-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m15 18-6-6 6-6" />
            </svg>
            歌曲列表
          </a>

          <button
            type="button"
            onClick={handleCopyShareLink}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-emerald-700 transition-colors hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/60"
          >
            {copied ? "已复制链接" : "复制分享链接"}
          </button>
        </div>

        <div className="relative mb-6 flex items-center justify-center rounded-2xl bg-emerald-50/80 p-6 dark:bg-zinc-800/60">
          <div
            className="relative flex h-52 w-52 animate-[spin_6s_linear_infinite] items-center justify-center rounded-full bg-zinc-950 shadow-lg ring-1 ring-black/10 dark:ring-white/10"
            style={{ animationPlayState: isPlaying ? "running" : "paused" }}
          >
            <div className="absolute inset-3 rounded-full border border-white/10" />
            <div className="absolute inset-6 rounded-full border border-white/10" />
            <div className="absolute inset-10 rounded-full border border-white/10" />
            <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-inner">
              <div className="h-3.5 w-3.5 rounded-full bg-zinc-900/90" />
            </div>
          </div>
          <span className="pointer-events-none absolute right-3 bottom-2 text-[10px] font-medium tracking-wider text-emerald-800/50 dark:text-emerald-300/40">
            @charlie
          </span>
        </div>

        <div className="mb-6 text-center">
          <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-2xl">
            {song.title}
          </h1>
          {song.artist && (
            <p className="mt-1.5 text-sm text-emerald-700/80 dark:text-emerald-300/80">
              {song.artist}
            </p>
          )}
        </div>

        <div className="mb-6">
          <input
            type="range"
            min={0}
            max={duration || 0}
            step={0.1}
            value={Math.min(currentTime, duration || 0)}
            onChange={handleSeek}
            aria-label="播放进度"
            className="h-1.5 w-full cursor-pointer accent-emerald-600 dark:accent-emerald-400"
          />
          <div className="mt-1.5 flex justify-between text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        <div className="flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => setIsLooping((prev) => !prev)}
            aria-label={isLooping ? "关闭单曲循环" : "开启单曲循环"}
            aria-pressed={isLooping}
            title={isLooping ? "单曲循环：开" : "单曲循环：关"}
            className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
              isLooping
                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300"
                : "text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
            }`}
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
              <path d="m17 2 4 4-4 4" />
              <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
              <path d="m7 22-4-4 4-4" />
              <path d="M21 13v1a4 4 0 0 1-4 4H3" />
            </svg>
          </button>

          {prevSong ? (
            <a
              href={`${basePath}/${prevSong.id}`}
              aria-label={`上一首：${prevSong.title}`}
              title={prevSong.title}
              className="flex h-10 w-10 items-center justify-center rounded-full text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M6 6h2v12H6zm3.5 6 8.5 6V6z" />
              </svg>
            </a>
          ) : (
            <span className="h-10 w-10" aria-hidden="true" />
          )}

          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? "暂停" : "播放"}
            className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg shadow-emerald-600/25 transition-transform hover:scale-105 hover:bg-emerald-700 active:scale-95 dark:bg-emerald-500 dark:shadow-emerald-950/50 dark:hover:bg-emerald-400"
          >
            {isPlaying ? (
              <svg
                className="h-6 w-6"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <rect x="6" y="5" width="4" height="14" rx="1" />
                <rect x="14" y="5" width="4" height="14" rx="1" />
              </svg>
            ) : (
              <svg
                className="ml-0.5 h-6 w-6"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l10.64-6.86a1 1 0 0 0 0-1.7L9.52 4.29A1 1 0 0 0 8 5.14Z" />
              </svg>
            )}
          </button>

          {nextSong ? (
            <a
              href={`${basePath}/${nextSong.id}`}
              aria-label={`下一首：${nextSong.title}`}
              title={nextSong.title}
              className="flex h-10 w-10 items-center justify-center rounded-full text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M16 6h2v12h-2zM6 18l8.5-6L6 6z" />
              </svg>
            </a>
          ) : (
            <span className="h-10 w-10" aria-hidden="true" />
          )}

          <span className="h-10 w-10" aria-hidden="true" />
        </div>

        <audio
          ref={audioRef}
          src={song.audioSrc}
          loop={isLooping}
          preload="metadata"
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
    </div>
  );
}
