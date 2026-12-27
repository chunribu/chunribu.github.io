import Image from "next/image";
import {
  getAllSongs,
  MUSIC_COVER_PATH,
  MUSIC_COVER_URL,
  MUSIC_SITE_URL,
} from "@/lib/music";
import MusicList from "./MusicList";

export const metadata = {
  title: "Music | Shared by Charlie",
  description: "Shared by Charlie",
  openGraph: {
    title: "Music | Shared by Charlie",
    description: "Shared by Charlie",
    type: "website",
    url: `${MUSIC_SITE_URL}/`,
    images: [{ url: MUSIC_COVER_URL }],
  },
};

export default function MusicPage() {
  const songs = getAllSongs();

  return (
    <>
      <div className="hidden" aria-hidden="true">
        <Image
          src={MUSIC_COVER_PATH}
          alt="Shared by Charlie"
          width={300}
          height={300}
        />
      </div>
      <MusicList songs={songs} />
    </>
  );
}
