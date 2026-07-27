import { useAutoFitText } from "../components";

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
  const titleRef = useAutoFitText<HTMLHeadingElement>("The Chamber");

  return (
    <main className="screen title-screen">
      <section className="title-poster" aria-labelledby="game-title">
        <div className="title-hero">
          <header className="title-copy">
            <p className="title-kicker">Local - Two Players - One Device</p>
            <div className="title-heading-slot">
              <h1
                id="game-title"
                ref={titleRef}
                data-fit-text="title"
              >
                The Chamber
              </h1>
            </div>
            <p className="title-subtitle">
              A local two-player game inspired directly by Buckshot Roulette
            </p>
          </header>

          <div className="title-artwork" aria-hidden="true">
            <img
              src="/Chamber.png"
              alt=""
              decoding="async"
              fetchPriority="high"
            />
          </div>

          <div className="title-actions" aria-label="Main menu">
            <button
              type="button"
              className="button button-primary button-large title-menu-button title-menu-button--primary"
              onClick={onStart}
            >
              Start New Match
            </button>
            {hasSavedMatch ? (
              <button
                type="button"
                className="button button-secondary button-large title-menu-button title-menu-button--continue"
                onClick={onContinue}
              >
                Continue Match
              </button>
            ) : null}
            <div className="button-row title-secondary-actions">
              <button
                type="button"
                className="button button-quiet title-menu-button title-menu-button--quiet"
                onClick={onHowToPlay}
              >
                How to Play
              </button>
              <button
                type="button"
                className="button button-quiet title-menu-button title-menu-button--quiet"
                onClick={onAbout}
              >
                About
              </button>
            </div>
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
