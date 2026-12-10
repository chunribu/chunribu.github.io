import Image from "next/image";

export const metadata = {
  title: "Charlie | PCC",
  description: "Charlie | PCC",
};

export default function CharliePage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-white dark:bg-black">
      <a
        href="https://www.youtube.com/@charlie-pcc"
        target="_blank"
        rel="noopener noreferrer"
        className="flex flex-col items-center gap-6 transition-opacity hover:opacity-80"
      >
        <div className="relative h-40 w-40 sm:h-52 sm:w-52">
          <Image
            src="/charlie.svg"
            alt="Charlie | PCC"
            fill
            className="object-contain"
            priority
          />
        </div>
        <h1 className="text-2xl font-light tracking-widest text-zinc-800 dark:text-zinc-200 sm:text-3xl">
          Charlie | PCC
        </h1>
      </a>
    </div>
  );
}
