interface TitleScreenProps {
  hasSavedMatch: boolean;
  onStart: () => void;
  onContinue: () => void;
  onHowToPlay: () => void;
  onAbout: () => void;
}

export function TitleScreen({
  hasSavedMatch,
  onStart,
  onContinue,
  onHowToPlay,
  onAbout,
}: TitleScreenProps) {
  return (
    <main className="screen title-screen">
      <section className="title-poster" aria-labelledby="game-title">
        <h1 id="game-title">The Chamber</h1>
        <p className="title-subtitle">
          A local two-player game inspired directly by Buckshot Roulette
        </p>

        <div className="title-actions" aria-label="Main menu">
          <button className="button button-primary button-large" onClick={onStart}>
            Start New Match
          </button>
          {hasSavedMatch ? (
            <button className="button button-secondary button-large" onClick={onContinue}>
              Continue Match
            </button>
          ) : null}
          <div className="button-row">
            <button className="button button-quiet" onClick={onHowToPlay}>
              How to Play
            </button>
            <button className="button button-quiet" onClick={onAbout}>
              About
            </button>
          </div>
        </div>
      </section>

      <p className="legal-note">
        THE CHAMBER is a fan-made local multiplayer adaptation inspired directly by
        Buckshot Roulette. It is not affiliated with or endorsed by the original
        game&apos;s creators or publisher.
      </p>
    </main>
  );
}
