import { CardArtwork } from "../components";

interface ReloadAnnouncementProps {
  playerName: string;
  bullets: number;
  blanks: number;
  onContinue: () => void;
}

export function ReloadAnnouncement({
  playerName,
  bullets,
  blanks,
  onContinue,
}: ReloadAnnouncementProps) {
  return (
    <main className="screen centered-screen reload-screen">
      <section
        className="ornament-panel reload-ledger"
        aria-labelledby="reload-heading"
      >
        <h1 id="reload-heading">Reload</h1>

        <div
          className="reload-counts"
          aria-label={`${bullets} bullets and ${blanks} empty chambers`}
        >
          <div className="reload-count reload-count-bullet">
            <CardArtwork
              kind="bullet"
              decorative
              loading="eager"
              className="reload-count__artwork"
            />
            <strong>{bullets}</strong>
            <span>Bullet{bullets === 1 ? "" : "s"}</span>
          </div>
          <div className="reload-count reload-count-blank">
            <CardArtwork
              kind="blank"
              decorative
              loading="eager"
              className="reload-count__artwork"
            />
            <strong>{blanks}</strong>
            <span>Empty chamber{blanks === 1 ? "" : "s"}</span>
          </div>
        </div>

        <button
          className="button button-primary button-large"
          onClick={onContinue}
        >
          {playerName} Begins
        </button>
      </section>
    </main>
  );
}
