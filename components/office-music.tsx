import { Volume2, VolumeX } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

type Playback = "paused" | "playing" | "blocked" | "error";
const musicPreference = "office-music";
const activationEvents = ["pointerup", "click", "keydown"] as const;

export function OfficeMusic() {
  const player = useRef<HTMLAudioElement>(null);
  const control = useRef<HTMLButtonElement>(null);
  const wantsMusic = useRef(true);
  const attempt = useRef(0);
  const [enabled, setEnabled] = useState(true);
  const [playback, setPlayback] = useState<Playback>("paused");

  const play = useCallback(() => {
    const audio = player.current;
    if (!audio || !wantsMusic.current || !audio.paused) return;

    if (audio.error) audio.load();
    audio.volume = 0.28;
    const request = ++attempt.current;
    void audio.play().catch((error: unknown) => {
      if (request !== attempt.current || !wantsMusic.current) return;
      if (error instanceof DOMException) {
        if (error.name === "AbortError") return;
        if (error.name === "NotAllowedError") {
          setPlayback("blocked");
          return;
        }
      }
      setPlayback("error");
    });
  }, []);

  useEffect(() => {
    const audio = player.current;
    try {
      wantsMusic.current = window.localStorage.getItem(musicPreference) !== "off";
    } catch {
      // Playback still works when storage is disabled.
    }
    setEnabled(wantsMusic.current);
    if (wantsMusic.current) play();

    return () => {
      attempt.current++;
      audio?.pause();
    };
  }, [play]);

  useEffect(() => {
    if (!enabled || playback !== "blocked") return;

    function retryAfterInteraction(event: Event) {
      if (!event.isTrusted || (control.current && event.composedPath().includes(control.current))) return;
      play();
    }

    for (const event of activationEvents) document.addEventListener(event, retryAfterInteraction, true);
    return () => {
      for (const event of activationEvents) document.removeEventListener(event, retryAfterInteraction, true);
    };
  }, [enabled, playback, play]);

  function toggle() {
    const next = !wantsMusic.current;
    wantsMusic.current = next;
    setEnabled(next);
    try {
      window.localStorage.setItem(musicPreference, next ? "on" : "off");
    } catch {
      // The switch remains usable for the current page.
    }

    if (next) {
      play();
    } else {
      attempt.current++;
      player.current?.pause();
      setPlayback("paused");
    }
  }

  const status = playback === "blocked"
    ? "Music starts after you interact with the page."
    : playback === "error" ? "The music could not start." : "";

  return (
    <div className="office-music">
      <button
        ref={control}
        type="button"
        role="switch"
        aria-checked={enabled}
        aria-label="Background music"
        data-playing={playback === "playing"}
        title={status || undefined}
        onClick={toggle}
      >
        {enabled ? <Volume2 size={16} aria-hidden="true" /> : <VolumeX size={16} aria-hidden="true" />}
        <span>Music {enabled ? "on" : "off"}</span>
      </button>
      <span className="sr-only" role="status">{status}</span>
      <audio
        ref={player}
        src="/audio/the_mountain-cozy-155575.mp3"
        preload="none"
        loop
        onPlaying={() => setPlayback("playing")}
        onPause={() => setPlayback((current) => current === "error" ? current : "paused")}
        onError={() => setPlayback("error")}
      />
    </div>
  );
}
