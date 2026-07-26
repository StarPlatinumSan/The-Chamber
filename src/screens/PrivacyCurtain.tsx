import { ConfirmHoldButton } from "../components";

interface PrivacyCurtainProps {
  playerName: string;
  holdMilliseconds: number;
  onReveal: () => void;
}

export function PrivacyCurtain({
  playerName,
  holdMilliseconds,
  onReveal,
}: PrivacyCurtainProps) {
  return (
    <main className="privacy-curtain" aria-labelledby="privacy-title">
      <section className="privacy-content">
        <h1 id="privacy-title">Pass to {playerName}</h1>
        <p>Do not continue until {playerName} has the device.</p>
        <ConfirmHoldButton holdMs={holdMilliseconds} onConfirm={onReveal}>
          Hold to reveal {playerName}&apos;s turn
        </ConfirmHoldButton>
      </section>
    </main>
  );
}
