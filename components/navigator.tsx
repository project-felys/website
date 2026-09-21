"use client";

import Link from "next/link";
import { useConfig } from "@/lib/config/configProvider";
import { usePathname, useRouter } from "next/navigation";
import { BOOK_URL, LOCALE_LIST, type Locale } from "@/lib/config";
import { LanguageIcon, MusicNoteIcon } from "@/components/icons";
import {
  getIsVoiceActive,
  subscribeMusicDucking,
} from "@/components/musicDucking";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const FADE_TICK_MS = 20;
const DUCKED_VOLUME = 0.2;
const FADE_DURATION_MS = 200;

const clearFade = (timer: { current: number | null }) => {
  if (timer.current !== null) {
    clearInterval(timer.current);
    timer.current = null;
  }
};

const fadeVolume = (
  audio: HTMLAudioElement,
  timer: { current: number | null },
  target: number,
) => {
  clearFade(timer);
  const start = audio.volume;
  const delta = target - start;
  if (delta === 0) return;
  const startedAt = performance.now();
  timer.current = window.setInterval(() => {
    const progress = Math.min(
      (performance.now() - startedAt) / FADE_DURATION_MS,
      1,
    );
    audio.volume = start + delta * progress;
    if (progress === 1) clearFade(timer);
  }, FADE_TICK_MS);
};

export default function Navigator() {
  const { root, articleNamespace, chat, compiler, voice } = useConfig();
  const pathname = usePathname();
  const router = useRouter();
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fadeTimerRef = useRef<number | null>(null);
  const isVoiceActive = useSyncExternalStore(
    subscribeMusicDucking,
    getIsVoiceActive,
    () => false,
  );

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      fadeVolume(audio, fadeTimerRef, isVoiceActive ? DUCKED_VOLUME : 1);
    }
    return () => clearFade(fadeTimerRef);
  }, [isVoiceActive]);

  const switchTo = (locale: Locale) => {
    // Only the leading segment is the locale, so match it anchored.
    const newPathname = pathname.replace(
      new RegExp(`^/${root}(?=/|$)`),
      `/${locale}`,
    );
    router.push(newPathname);
  };

  const stopMusic = () => {
    audioRef.current?.pause();
    setIsPlaying(false);
  };

  const handleSwitchLanguage = () => {
    stopMusic();
    const index = LOCALE_LIST.indexOf(root);
    const next = LOCALE_LIST[(index + 1) % LOCALE_LIST.length];
    switchTo(next);
  };

  const handlePlayMusic = () => {
    if (!audioRef.current) {
      const audio = new Audio("/music.mp3");
      audio.loop = true;
      audio.volume = getIsVoiceActive() ? DUCKED_VOLUME : 1;
      audioRef.current = audio;
    }
    if (isPlaying) {
      stopMusic();
    } else {
      audioRef.current.play();
      setIsPlaying(true);
    }
  };

  return (
    <header className="h-10 w-dvw flex justify-between py-2 px-4 lg:px-6 space-x-4">
      <div className="flex-1 min-w-0 flex items-center space-x-4 font-medium text-shadow-2xs">
        <h1 className="text-xl font-bold">
          <Link href={`/${root}`} className="text-pink italic">
            Felys
          </Link>
        </h1>
        <div className="flex-1 min-w-0 flex items-center space-x-4 overflow-x-auto whitespace-nowrap">
          <Link href={`/${root}/${compiler.route}`}>{compiler.namespace}</Link>
          <Link href={`/${root}/${chat.route}`}>{chat.namespace}</Link>
          <Link href={`/${root}/${voice.route}`}>{voice.namespace}</Link>
          <Link href={BOOK_URL} target="_blank">
            {articleNamespace}
          </Link>
        </div>
      </div>
      <div className="flex items-center space-x-4">
        {root === "zh" && (
          <button className="hover:cursor-pointer" onClick={handlePlayMusic}>
            <MusicNoteIcon className={isPlaying ? "text-pink" : undefined} />
          </button>
        )}
        <button className="hover:cursor-pointer" onClick={handleSwitchLanguage}>
          <LanguageIcon />
        </button>
      </div>
    </header>
  );
}
