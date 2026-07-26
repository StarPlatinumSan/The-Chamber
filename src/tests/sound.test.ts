import { describe, expect, it, vi } from "vitest";
import {
  MUSIC_MUTE_STORAGE_KEY,
  MUSIC_TRACKS,
  MUSIC_VOLUME,
  createMusicService,
  createSoundEffectsService,
  type MusicAudioElement,
  type MusicPreferenceStorage,
  type MusicSnapshot,
} from "../game";

class FakeAudio implements MusicAudioElement {
  src: string;
  loop = false;
  muted = false;
  volume = 1;
  currentTime = 0;
  preload: "" | "none" | "metadata" | "auto" = "";
  playCalls = 0;
  pauseCalls = 0;
  loadCalls = 0;
  rejectNextPlay = false;
  private readonly endedListeners = new Set<() => void>();

  constructor(source: string) {
    this.src = source;
  }

  play(): Promise<void> {
    this.playCalls += 1;
    if (this.rejectNextPlay) {
      this.rejectNextPlay = false;
      return Promise.reject(new Error("Autoplay denied"));
    }
    return Promise.resolve();
  }

  pause(): void {
    this.pauseCalls += 1;
  }

  load(): void {
    this.loadCalls += 1;
  }

  addEventListener(_type: "ended", listener: () => void): void {
    this.endedListeners.add(listener);
  }

  removeEventListener(
    _type: "ended",
    listener: () => void,
  ): void {
    this.endedListeners.delete(listener);
  }

  emitEnded(): void {
    for (const listener of this.endedListeners) {
      listener();
    }
  }
}

class FakeStorage implements MusicPreferenceStorage {
  readonly values = new Map<string, string>();

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }
}

function serviceFixture(storage: MusicPreferenceStorage | null = null) {
  const players: FakeAudio[] = [];
  const audioFactory = vi.fn((source: string) => {
    const player = new FakeAudio(source);
    players.push(player);
    return player;
  });
  const service = createMusicService({
    storage,
    audioFactory,
  });

  return {
    service,
    audioFactory,
    players,
  };
}

describe("sound effects compatibility", () => {
  it("retains the existing optional no-op effects API", () => {
    const effects = createSoundEffectsService();
    expect(effects.isEnabled()).toBe(false);
    expect(() => effects.play("bullet")).not.toThrow();
    effects.setEnabled(true);
    expect(effects.isEnabled()).toBe(true);
    expect(() => effects.play("reload")).not.toThrow();
  });
});

describe("music tracks", () => {
  it("exports the exact public asset paths", () => {
    expect(MUSIC_TRACKS).toEqual({
      opener: "/cards/Opener.mp3",
      gameplay: ["/cards/Game.mp3", "/cards/Game2.mp3"],
    });
  });

  it("loops the opener", async () => {
    const { service, players, audioFactory } = serviceFixture();

    await expect(service.playOpener()).resolves.toBe(true);

    expect(audioFactory).toHaveBeenCalledOnce();
    expect(audioFactory).toHaveBeenCalledWith("/cards/Opener.mp3");
    expect(players[0]).toMatchObject({
      src: "/cards/Opener.mp3",
      loop: true,
      preload: "auto",
      volume: MUSIC_VOLUME,
      playCalls: 1,
      loadCalls: 1,
    });
    expect(service.getSnapshot()).toEqual({
      mode: "opener",
      muted: false,
      currentTrack: "/cards/Opener.mp3",
      awaitingResume: false,
    });
  });

  it("plays Game first and alternates Game2 then Game on ended", async () => {
    const { service, players } = serviceFixture();
    await service.playGameplay();
    const player = players[0];
    expect(player?.src).toBe("/cards/Game.mp3");
    expect(player?.loop).toBe(false);

    player?.emitEnded();
    await Promise.resolve();
    expect(player?.src).toBe("/cards/Game2.mp3");
    expect(service.getSnapshot().currentTrack).toBe(
      "/cards/Game2.mp3",
    );

    player?.emitEnded();
    await Promise.resolve();
    expect(player?.src).toBe("/cards/Game.mp3");
    expect(player?.playCalls).toBe(3);
  });

  it("switches from opener to gameplay on the same managed player", async () => {
    const { service, players, audioFactory } = serviceFixture();
    await service.startOpener();
    await service.startGameplay();

    expect(audioFactory).toHaveBeenCalledOnce();
    expect(players[0]?.src).toBe("/cards/Game.mp3");
    expect(players[0]?.loop).toBe(false);
    expect(service.getSnapshot().mode).toBe("gameplay");
  });

  it("does not restart tracks when the same screen mode is requested again", async () => {
    const { service, players } = serviceFixture();
    await service.playOpener();
    await service.playOpener();
    expect(players[0]?.playCalls).toBe(1);
    expect(players[0]?.loadCalls).toBe(1);

    await service.playGameplay();
    const player = players[0];
    player?.emitEnded();
    await Promise.resolve();
    expect(player?.src).toBe("/cards/Game2.mp3");
    const playCalls = player?.playCalls;

    await service.playGameplay();
    expect(player?.src).toBe("/cards/Game2.mp3");
    expect(player?.playCalls).toBe(playCalls);
  });
});

describe("music resilience and preferences", () => {
  it("contains autoplay rejection and retries the same track with resume", async () => {
    const players: FakeAudio[] = [];
    const service = createMusicService({
      storage: null,
      audioFactory: (source) => {
        const player = new FakeAudio(source);
        player.rejectNextPlay = true;
        players.push(player);
        return player;
      },
    });

    await expect(service.playOpener()).resolves.toBe(false);
    expect(service.getSnapshot()).toMatchObject({
      mode: "opener",
      currentTrack: "/cards/Opener.mp3",
      awaitingResume: true,
    });

    await expect(service.resume()).resolves.toBe(true);
    expect(service.getSnapshot().awaitingResume).toBe(false);
    expect(players[0]?.src).toBe("/cards/Opener.mp3");
  });

  it("loads, applies, toggles, and persists mute preference", async () => {
    const storage = new FakeStorage();
    storage.values.set(MUSIC_MUTE_STORAGE_KEY, "1");
    const { service, players } = serviceFixture(storage);

    expect(service.isMuted()).toBe(true);
    await service.playOpener();
    expect(players[0]?.muted).toBe(true);

    expect(service.toggleMuted()).toBe(false);
    expect(service.isMuted()).toBe(false);
    expect(players[0]?.muted).toBe(false);
    expect(storage.values.get(MUSIC_MUTE_STORAGE_KEY)).toBe("0");

    service.setMuted(true);
    expect(storage.values.get(MUSIC_MUTE_STORAGE_KEY)).toBe("1");
    const restored = serviceFixture(storage).service;
    expect(restored.isMuted()).toBe(true);
  });

  it("survives storage access failures", () => {
    const storage: MusicPreferenceStorage = {
      getItem: () => {
        throw new Error("Storage denied");
      },
      setItem: () => {
        throw new Error("Storage denied");
      },
    };
    const { service } = serviceFixture(storage);

    expect(service.isMuted()).toBe(false);
    expect(() => service.setMuted(true)).not.toThrow();
    expect(service.isMuted()).toBe(true);
  });

  it("is inert and resumable-safe when Audio is unavailable", async () => {
    const service = createMusicService({
      storage: null,
      audioFactory: () => null,
    });

    await expect(service.playGameplay()).resolves.toBe(false);
    expect(service.getSnapshot()).toEqual({
      mode: "gameplay",
      muted: false,
      currentTrack: "/cards/Game.mp3",
      awaitingResume: true,
    });
    await expect(service.resume()).resolves.toBe(false);
    expect(() => service.stop()).not.toThrow();
    expect(service.getSnapshot().mode).toBe("stopped");
  });

  it("stops ended transitions and safely destroys the service", async () => {
    const { service, players } = serviceFixture();
    await service.playGameplay();
    const player = players[0];
    service.stop();
    player?.emitEnded();
    expect(player?.src).toBe("/cards/Game.mp3");
    expect(service.getSnapshot()).toMatchObject({
      mode: "stopped",
      currentTrack: null,
      awaitingResume: false,
    });

    service.destroy();
    await expect(service.resume()).resolves.toBe(false);
    await expect(service.playOpener()).resolves.toBe(false);
  });

  it("publishes snapshots and supports unsubscription", async () => {
    const { service } = serviceFixture();
    const snapshots: MusicSnapshot[] = [];
    const unsubscribe = service.subscribe((state) => {
      snapshots.push(state);
    });

    service.setMuted(true);
    await service.playOpener();
    unsubscribe();
    const lengthAfterUnsubscribe = snapshots.length;
    service.setMuted(false);

    expect(snapshots[0]?.mode).toBe("stopped");
    expect(
      snapshots.some(
        (state) =>
          state.mode === "opener" &&
          state.currentTrack === "/cards/Opener.mp3",
      ),
    ).toBe(true);
    expect(snapshots).toHaveLength(lengthAfterUnsubscribe);
  });
});
