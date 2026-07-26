export const SOUND_EFFECTS = [
  "cardDraw",
  "cardReveal",
  "itemUsed",
  "bullet",
  "blank",
  "healthChanged",
  "reload",
  "privacyCurtain",
] as const;

export type SoundEffect = (typeof SOUND_EFFECTS)[number];

export interface SoundEffectsService {
  isEnabled(): boolean;
  setEnabled(enabled: boolean): void;
  play(effect: SoundEffect): void;
}

/**
 * Deliberately silent until original audio assets are supplied. Keeping the
 * service stable lets UI code opt into sounds later without changing game logic.
 */
export function createSoundEffectsService(): SoundEffectsService {
  let enabled = false;

  return {
    isEnabled: () => enabled,
    setEnabled: (nextEnabled) => {
      enabled = nextEnabled;
    },
    play: (_effect) => {
      // No-op by design: the complete game works without audio.
    },
  };
}

export const soundEffects = createSoundEffectsService();

export const MUSIC_TRACKS = {
  opener: "/cards/Opener.mp3",
  gameplay: ["/cards/Game.mp3", "/cards/Game2.mp3"],
} as const;

export const MUSIC_MUTE_STORAGE_KEY = "the-chamber.music-muted";
export const MUSIC_VOLUME = 0.42;

export type MusicMode = "stopped" | "opener" | "gameplay";

export interface MusicSnapshot {
  readonly mode: MusicMode;
  readonly muted: boolean;
  readonly currentTrack: string | null;
  /**
   * True when playback was requested but the browser rejected or could not
   * start it. A user gesture may call `resume()` safely.
   */
  readonly awaitingResume: boolean;
}

export interface MusicAudioElement {
  src: string;
  loop: boolean;
  muted: boolean;
  volume: number;
  currentTime: number;
  preload: "" | "none" | "metadata" | "auto";
  play(): Promise<void> | void;
  pause(): void;
  load?(): void;
  addEventListener(type: "ended", listener: () => void): void;
  removeEventListener(type: "ended", listener: () => void): void;
}

export type MusicAudioFactory = (
  source: string,
) => MusicAudioElement | null;

export interface MusicPreferenceStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface MusicServiceOptions {
  readonly audioFactory?: MusicAudioFactory;
  /**
   * Pass `null` to disable persistence. When omitted, guarded localStorage is
   * used when it is available.
   */
  readonly storage?: MusicPreferenceStorage | null;
  readonly storageKey?: string;
}

export interface MusicService {
  getSnapshot(): MusicSnapshot;
  isMuted(): boolean;
  setMuted(muted: boolean): void;
  toggleMuted(): boolean;
  playOpener(): Promise<boolean>;
  playGameplay(): Promise<boolean>;
  /** Alias for `playOpener`, useful at screen-level call sites. */
  startOpener(): Promise<boolean>;
  /** Alias for `playGameplay`, useful at screen-level call sites. */
  startGameplay(): Promise<boolean>;
  /**
   * Retries the current track without changing it. This is intended for a
   * click/touch handler after an autoplay rejection.
   */
  resume(): Promise<boolean>;
  stop(): void;
  subscribe(listener: (snapshot: MusicSnapshot) => void): () => void;
  destroy(): void;
}

function guardedBrowserStorage(): MusicPreferenceStorage | null {
  try {
    return typeof globalThis.localStorage === "undefined"
      ? null
      : globalThis.localStorage;
  } catch {
    return null;
  }
}

function defaultAudioFactory(source: string): MusicAudioElement | null {
  try {
    const AudioConstructor = globalThis.Audio;
    if (typeof AudioConstructor !== "function") {
      return null;
    }

    const audio = new AudioConstructor(source);
    return {
      get src() {
        return audio.src;
      },
      set src(nextSource: string) {
        audio.src = nextSource;
      },
      get loop() {
        return audio.loop;
      },
      set loop(shouldLoop: boolean) {
        audio.loop = shouldLoop;
      },
      get muted() {
        return audio.muted;
      },
      set muted(shouldMute: boolean) {
        audio.muted = shouldMute;
      },
      get volume() {
        return audio.volume;
      },
      set volume(nextVolume: number) {
        audio.volume = nextVolume;
      },
      get currentTime() {
        return audio.currentTime;
      },
      set currentTime(time: number) {
        audio.currentTime = time;
      },
      get preload() {
        return audio.preload;
      },
      set preload(value: "" | "none" | "metadata" | "auto") {
        audio.preload = value;
      },
      play: () => audio.play(),
      pause: () => audio.pause(),
      load: () => audio.load(),
      addEventListener: (_type, listener) => {
        audio.addEventListener("ended", listener);
      },
      removeEventListener: (_type, listener) => {
        audio.removeEventListener("ended", listener);
      },
    };
  } catch {
    return null;
  }
}

function readMutedPreference(
  storage: MusicPreferenceStorage | null,
  key: string,
): boolean {
  if (!storage) {
    return false;
  }

  try {
    const value = storage.getItem(key);
    return value === "1" || value === "true";
  } catch {
    return false;
  }
}

function writeMutedPreference(
  storage: MusicPreferenceStorage | null,
  key: string,
  muted: boolean,
): void {
  if (!storage) {
    return;
  }

  try {
    storage.setItem(key, muted ? "1" : "0");
  } catch {
    // Storage may be denied, full, or unavailable in private browsing. Music
    // remains functional for the current page in all of those cases.
  }
}

export function createMusicService(
  options: MusicServiceOptions = {},
): MusicService {
  const storage =
    options.storage === undefined
      ? guardedBrowserStorage()
      : options.storage;
  const storageKey =
    options.storageKey ?? MUSIC_MUTE_STORAGE_KEY;
  const audioFactory = options.audioFactory ?? defaultAudioFactory;
  const listeners = new Set<(snapshot: MusicSnapshot) => void>();

  let audio: MusicAudioElement | null = null;
  let mode: MusicMode = "stopped";
  let muted = readMutedPreference(storage, storageKey);
  let currentTrack: string | null = null;
  let gameplayTrackIndex = 0;
  let awaitingResume = false;
  let destroyed = false;
  let playbackAttempt = 0;

  const snapshot = (): MusicSnapshot => ({
    mode,
    muted,
    currentTrack,
    awaitingResume,
  });

  const notify = (): void => {
    const current = snapshot();
    for (const listener of listeners) {
      try {
        listener(current);
      } catch {
        // A UI subscriber must not be able to interrupt track management.
      }
    }
  };

  const ensureAudio = (source: string): MusicAudioElement | null => {
    if (audio) {
      return audio;
    }

    try {
      audio = audioFactory(source);
    } catch {
      audio = null;
    }

    if (audio) {
      try {
        audio.preload = "auto";
        audio.volume = MUSIC_VOLUME;
        audio.muted = muted;
        audio.addEventListener("ended", handleEnded);
      } catch {
        audio = null;
      }
    }
    return audio;
  };

  const configureTrack = (
    source: string,
    shouldLoop: boolean,
  ): boolean => {
    currentTrack = source;
    const player = ensureAudio(source);
    if (!player) {
      awaitingResume = true;
      notify();
      return false;
    }

    try {
      player.pause();
      player.src = source;
      player.loop = shouldLoop;
      player.muted = muted;
      player.volume = MUSIC_VOLUME;
      player.currentTime = 0;
      player.load?.();
      return true;
    } catch {
      awaitingResume = true;
      notify();
      return false;
    }
  };

  const attemptPlayback = async (): Promise<boolean> => {
    const player =
      currentTrack === null ? null : ensureAudio(currentTrack);
    if (destroyed || mode === "stopped" || !player) {
      awaitingResume = mode !== "stopped" && !destroyed;
      notify();
      return false;
    }

    const attempt = ++playbackAttempt;
    try {
      await Promise.resolve(player.play());
      if (
        destroyed ||
        attempt !== playbackAttempt ||
        currentTrack === null
      ) {
        return false;
      }
      awaitingResume = false;
      notify();
      return true;
    } catch {
      if (
        !destroyed &&
        attempt === playbackAttempt &&
        currentTrack !== null
      ) {
        awaitingResume = true;
        notify();
      }
      return false;
    }
  };

  function handleEnded(): void {
    if (destroyed || mode !== "gameplay") {
      return;
    }

    gameplayTrackIndex =
      (gameplayTrackIndex + 1) % MUSIC_TRACKS.gameplay.length;
    const nextTrack = MUSIC_TRACKS.gameplay[gameplayTrackIndex];
    if (nextTrack && configureTrack(nextTrack, false)) {
      void attemptPlayback();
    }
  }

  const beginTrack = async (
    nextMode: Exclude<MusicMode, "stopped">,
    source: string,
    shouldLoop: boolean,
  ): Promise<boolean> => {
    if (destroyed) {
      return false;
    }

    playbackAttempt += 1;
    mode = nextMode;
    awaitingResume = false;
    if (!configureTrack(source, shouldLoop)) {
      return false;
    }
    notify();
    return attemptPlayback();
  };

  const playOpener = (): Promise<boolean> =>
    mode === "opener" && currentTrack === MUSIC_TRACKS.opener
      ? awaitingResume
        ? attemptPlayback()
        : Promise.resolve(true)
      : beginTrack("opener", MUSIC_TRACKS.opener, true);

  const playGameplay = (): Promise<boolean> => {
    if (mode === "gameplay" && currentTrack !== null) {
      return awaitingResume
        ? attemptPlayback()
        : Promise.resolve(true);
    }
    gameplayTrackIndex = 0;
    return beginTrack(
      "gameplay",
      MUSIC_TRACKS.gameplay[0],
      false,
    );
  };

  return {
    getSnapshot: snapshot,
    isMuted: () => muted,
    setMuted: (nextMuted) => {
      if (destroyed) {
        return;
      }
      muted = nextMuted;
      if (audio) {
        try {
          audio.muted = muted;
        } catch {
          // Keep the logical preference even if a detached player rejects it.
        }
      }
      writeMutedPreference(storage, storageKey, muted);
      notify();
    },
    toggleMuted: () => {
      if (!destroyed) {
        muted = !muted;
        if (audio) {
          try {
            audio.muted = muted;
          } catch {
            // Keep the logical preference even if a detached player rejects it.
          }
        }
        writeMutedPreference(storage, storageKey, muted);
        notify();
      }
      return muted;
    },
    playOpener,
    playGameplay,
    startOpener: playOpener,
    startGameplay: playGameplay,
    resume: () => attemptPlayback(),
    stop: () => {
      if (destroyed) {
        return;
      }
      playbackAttempt += 1;
      try {
        audio?.pause();
        if (audio) {
          audio.currentTime = 0;
        }
      } catch {
        // A detached media element can throw while stopping; state still resets.
      }
      mode = "stopped";
      currentTrack = null;
      awaitingResume = false;
      notify();
    },
    subscribe: (listener) => {
      if (destroyed) {
        return () => undefined;
      }
      listeners.add(listener);
      listener(snapshot());
      return () => {
        listeners.delete(listener);
      };
    },
    destroy: () => {
      if (destroyed) {
        return;
      }
      playbackAttempt += 1;
      try {
        audio?.pause();
        audio?.removeEventListener("ended", handleEnded);
      } catch {
        // Destruction must remain safe if the browser detached the element.
      }
      mode = "stopped";
      currentTrack = null;
      awaitingResume = false;
      destroyed = true;
      listeners.clear();
      audio = null;
    },
  };
}

/**
 * Browser singleton for the application. It is inert during SSR/tests when
 * `Audio` is unavailable, and never starts playback until explicitly requested.
 */
export const music = createMusicService();
export const musicService = music;
