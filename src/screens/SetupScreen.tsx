import { type FormEvent, useState } from "react";

interface SetupScreenProps {
  onStart: (playerOne: string, playerTwo: string) => void;
  onBack: () => void;
}

export function SetupScreen({ onStart, onBack }: SetupScreenProps) {
  const [playerOne, setPlayerOne] = useState("Player 1");
  const [playerTwo, setPlayerTwo] = useState("Player 2");

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onStart(playerOne.trim() || "Player 1", playerTwo.trim() || "Player 2");
  };

  return (
    <main className="screen centered-screen setup-screen">
      <form className="ornament-panel setup-panel" onSubmit={submit}>
        <h1>Name the players</h1>

        <label className="field">
          <span>Player 1 name</span>
          <input
            value={playerOne}
            onChange={(event) => setPlayerOne(event.target.value)}
            maxLength={24}
            autoComplete="off"
            enterKeyHint="next"
          />
        </label>

        <label className="field">
          <span>Player 2 name</span>
          <input
            value={playerTwo}
            onChange={(event) => setPlayerTwo(event.target.value)}
            maxLength={24}
            autoComplete="off"
            enterKeyHint="done"
          />
        </label>

        <div className="form-actions">
          <button className="button button-primary button-large" type="submit">
            Start Match
          </button>
          <button className="button button-quiet" type="button" onClick={onBack}>
            Return to Title
          </button>
        </div>
      </form>
    </main>
  );
}
