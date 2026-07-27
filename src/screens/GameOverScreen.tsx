interface PlayerResult {
  id: string;
  name: string;
  health: number;
  itemsUsed: number;
}

interface GameOverScreenProps {
  winner: PlayerResult;
  loser: PlayerResult;
  turns: number;
  bulletsRevealed: number;
  blanksRevealed: number;
  onRematch: () => void;
  onTitle: () => void;
}

export function GameOverScreen({
  winner,
  loser,
  turns,
  bulletsRevealed,
  blanksRevealed,
  onRematch,
  onTitle,
}: GameOverScreenProps) {
  return (
    <main className="screen centered-screen game-over-screen">
      <section
        className="result-sheet result-sheet--winner"
        aria-labelledby="winner-heading"
      >
        <h1 id="winner-heading">{winner.name} wins</h1>

        <dl className="result-grid">
          <div>
            <dt>Turns</dt>
            <dd>{turns}</dd>
          </div>
          <div>
            <dt>Bullets revealed</dt>
            <dd>{bulletsRevealed}</dd>
          </div>
          <div>
            <dt>Blanks revealed</dt>
            <dd>{blanksRevealed}</dd>
          </div>
          <div>
            <dt>{winner.name} items</dt>
            <dd>{winner.itemsUsed}</dd>
          </div>
          <div>
            <dt>{loser.name} items</dt>
            <dd>{loser.itemsUsed}</dd>
          </div>
          <div>
            <dt>Final health</dt>
            <dd>{winner.health} vs {loser.health}</dd>
          </div>
        </dl>

        <div className="form-actions">
          <button className="button button-primary button-large" onClick={onRematch}>
            Rematch with Same Players
          </button>
          <button className="button button-secondary" onClick={onTitle}>
            Return to Title Screen
          </button>
        </div>
      </section>
    </main>
  );
}
