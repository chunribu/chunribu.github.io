import Image from "next/image";
import { notFound } from "next/navigation";
import {
  getAllSongs,
  getSongById,
  MUSIC_COVER_PATH,
  MUSIC_COVER_URL,
} from "@/lib/music";
import MusicPlayer from "./MusicPlayer";

export const dynamicParams = false;

export function generateStaticParams() {
  return getAllSongs().map((song) => ({ id: song.id }));
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const result = getSongById(id);
  if (!result) {
    return { title: "Not Found" };
  }

  const { song } = result;
  return {
    title: song.artist ? `${song.title} - ${song.artist}` : song.title,
    description: song.artist || "Shared by Charlie",
    openGraph: {
      title: song.title,
      description: song.artist || "Shared by Charlie",
      type: "music.song",
      url: song.shareUrl,
      images: [{ url: MUSIC_COVER_URL }],
      audio: [{ url: song.audioUrl }],
    },
  };
}

export default async function SongPage({ params }) {
  const { id } = await params;
  const result = getSongById(id);
  if (!result) {
    notFound();
  }

  const { song, prevSong, nextSong } = result;

  return (
    <>
      <div className="hidden" aria-hidden="true">
        <Image
          src={MUSIC_COVER_PATH}
          alt={song.title}
          width={300}
          height={300}
        />
      </div>
      <MusicPlayer song={song} prevSong={prevSong} nextSong={nextSong} />
    </>
  );
}
