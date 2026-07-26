import { CardArtwork } from "./CardArtwork";

export interface ChamberStatusProps {
	readonly cardsLeft: number;
	readonly loadedBullets: number;
	readonly loadedBlanks: number;
}

function safeCount(value: number): number {
	return Math.max(0, Math.floor(value));
}

export function ChamberStatus({ cardsLeft, loadedBullets, loadedBlanks }: ChamberStatusProps) {
	const safeCardsLeft = safeCount(cardsLeft);
	const safeLoadedBullets = safeCount(loadedBullets);
	const safeLoadedBlanks = safeCount(loadedBlanks);

	return (
		<section className="chamber-status" aria-label="Chamber information">
			<div className="chamber-status__total" role="status" aria-live="polite" aria-atomic="true" aria-label={`${safeCardsLeft} ${safeCardsLeft === 1 ? "card" : "cards"} left in the Chamber`} data-cards-left={safeCardsLeft}>
				<strong>{safeCardsLeft}</strong>
				<span>{safeCardsLeft === 1 ? "Card left" : "Cards left"}</span>
			</div>

			<p className="chamber-status__load-label">Initial load</p>
			<dl className="chamber-status__load" aria-label={`Initial load: ${safeLoadedBullets} ${safeLoadedBullets === 1 ? "bullet" : "bullets"} and ${safeLoadedBlanks} empty ${safeLoadedBlanks === 1 ? "chamber" : "chambers"}`}>
				<div className="chamber-status__round chamber-status__round--bullet" data-round="bullet" data-loaded={safeLoadedBullets}>
					<dt>
						<CardArtwork kind="bullet" decorative loading="eager" className="chamber-status__round-image" />
						<span className="chamber-status__round-label">Bullets</span>
					</dt>
					<dd>
						<strong>{safeLoadedBullets}</strong>
					</dd>
				</div>
				<div className="chamber-status__round chamber-status__round--blank" data-round="blank" data-loaded={safeLoadedBlanks}>
					<dt>
						<CardArtwork kind="blank" decorative loading="eager" className="chamber-status__round-image" />
						<span className="chamber-status__round-label">Empty chambers</span>
					</dt>
					<dd>
						<strong>{safeLoadedBlanks}</strong>
					</dd>
				</div>
			</dl>
		</section>
	);
}
