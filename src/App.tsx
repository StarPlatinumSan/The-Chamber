import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import { CardArtwork, ItemCard, ItemUseConfirmModal, Modal, PrivateRevealModal, type ItemCardView, type StatusView } from "./components";
import {
	GAME_CONFIG,
	ITEM_DEFINITIONS,
	canUseItem,
	createInitialGameState,
	deleteSavedMatch,
	formatPublicEvent,
	gameActions,
	gameReducer,
	loadMatch,
	music,
	saveMatch,
	type GameAction,
	type GameState,
	type ItemType,
	type PlayerIndex,
	type StorageLike,
} from "./game";
import { GameOverScreen, GameScreen, PrivacyCurtain, ReloadAnnouncement, SetupScreen, TitleScreen, type GamePlayerView } from "./screens";

type AppModal = "howTo" | "about" | "settings" | null;
type AppAction = GameAction | { type: "restoreState"; state: GameState };
const ITEM_USE_ANIMATION_MS = 560;

interface PublicResolution {
	title: string;
	detail: string;
	card?: "bullet" | "blank";
	tone: "bullet" | "blank" | "neutral";
	continueLabel: string;
}

function MusicToggleButton({ muted, onToggle, floating = false }: { muted: boolean; onToggle: () => void; floating?: boolean }) {
	return (
		<button type="button" className={`button button-quiet music-toggle-button${floating ? " music-toggle-floating" : ""}`} aria-label={muted ? "Unmute music" : "Mute music"} aria-pressed={muted} data-music-toggle onClick={onToggle}>
			Music: {muted ? "Muted" : "On"}
		</button>
	);
}

export function shouldShowFloatingMusicToggle(phase: GameState["phase"], modalOpen: boolean, hasPublicResolution: boolean): boolean {
	const winnerScreenVisible = phase === "gameOver" && !hasPublicResolution;
	return !modalOpen && !winnerScreenVisible && phase !== "privateReveal" && (hasPublicResolution || (phase !== "playerTurn" && phase !== "resolvingShot"));
}

function appReducer(state: GameState, action: AppAction): GameState {
	if (action.type === "restoreState") {
		return action.state;
	}
	return gameReducer(state, action);
}

function browserStorage(): StorageLike | null {
	try {
		return window.localStorage;
	} catch {
		return null;
	}
}

function countUsedItems(state: GameState, player: PlayerIndex): number {
	return Object.values(state.stats.itemsUsed[player]).reduce((total, count) => total + count, 0);
}

function statusViews(state: GameState, player: PlayerIndex): StatusView[] {
	const statuses: StatusView[] = [];
	if (state.doubleDamageFor === player) {
		statuses.push({
			id: "cutter",
			label: "Cutter armed",
			description: "The next trigger pull consumes this and can deal 2 damage.",
			tone: "warning",
		});
	}
	if (state.players[player].skipNextTurn) {
		statuses.push({
			id: "handcuffs",
			label: "Handcuffed",
			description: "This player's next turn will be skipped.",
			tone: "danger",
		});
	}
	return statuses;
}

function PublicResolutionScreen({ resolution, onContinue }: { resolution: PublicResolution; onContinue: () => void }) {
	const headingRef = useRef<HTMLHeadingElement>(null);

	useEffect(() => {
		headingRef.current?.focus();
	}, []);

	return (
		<main className={`resolution-overlay resolution-overlay--${resolution.tone}`} aria-labelledby="resolution-title">
			<section className="resolution-sheet">
				{resolution.card ? (
					<div className={`resolution-round-stage resolution-round-stage--${resolution.card}`} data-round={resolution.card}>
						<span className="resolution-round-pulse" aria-hidden="true" />
						<CardArtwork kind={resolution.card} loading="eager" className="resolution-card" />
					</div>
				) : null}
				<h1 id="resolution-title" ref={headingRef} tabIndex={-1}>
					{resolution.title}
				</h1>
				<p className="resolution-detail">{resolution.detail}</p>
				<button type="button" className="button button-primary button-large" onClick={onContinue}>
					{resolution.continueLabel}
				</button>
			</section>
		</main>
	);
}

export function AdrenalineSelectionScreen({ opponentName, opponentItems, eligibleItemIds, onSelect }: { opponentName: string; opponentItems: readonly ItemCardView[]; eligibleItemIds: readonly string[]; onSelect: (cardId: string) => void }) {
	const headingRef = useRef<HTMLHeadingElement>(null);
	const selectionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const [pendingItem, setPendingItem] = useState<ItemCardView | null>(null);
	const [activatingItemId, setActivatingItemId] = useState<string | null>(null);

	useEffect(() => {
		headingRef.current?.focus();
		return () => {
			if (selectionTimerRef.current !== null) {
				clearTimeout(selectionTimerRef.current);
			}
		};
	}, []);

	const selectWithAnimation = (cardId: string) => {
		if (activatingItemId !== null) {
			return;
		}

		setActivatingItemId(cardId);
		const reduceMotion = typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		selectionTimerRef.current = setTimeout(
			() => {
				selectionTimerRef.current = null;
				onSelect(cardId);
			},
			reduceMotion ? 0 : ITEM_USE_ANIMATION_MS,
		);
	};

	return (
		<>
			<main className="adrenaline-overlay" aria-labelledby="adrenaline-title">
				<section className="adrenaline-sheet">
					<h1 className="adrenaline-title" id="adrenaline-title" ref={headingRef} tabIndex={-1}>
						Steal an item
					</h1>
					<p className="adrenaline-opponent">Choose one of {opponentName}&apos;s items</p>
					<div className="adrenaline-hand" role="list" aria-label={`Items held by ${opponentName}. Swipe horizontally to browse.`} aria-busy={activatingItemId !== null} tabIndex={0}>
						{opponentItems.map((item) => {
							const eligible = eligibleItemIds.includes(item.id);
							const itemType = item.type as ItemType;
							return (
								<div role="listitem" key={item.id}>
									<ItemCard
										item={item}
										onSelect={(selected) => setPendingItem(selected)}
										disabled={!eligible || (activatingItemId !== null && activatingItemId !== item.id)}
										isUsing={activatingItemId === item.id}
										actionLabel={eligible ? `Review ${ITEM_DEFINITIONS[itemType].name}` : `${ITEM_DEFINITIONS[itemType].name} cannot be stolen now`}
										badge={eligible ? "Eligible" : "Unavailable"}
									/>
								</div>
							);
						})}
					</div>
				</section>
			</main>
			{pendingItem === null ? null : (
				<ItemUseConfirmModal
					item={pendingItem}
					confirmLabel="Steal and Use"
					onCancel={() => setPendingItem(null)}
					onConfirm={() => {
						const itemId = pendingItem.id;
						setPendingItem(null);
						selectWithAnimation(itemId);
					}}
				/>
			)}
		</>
	);
}

export function HowToPlayContent() {
	return (
		<div className="rules-guide">
			<section className="rules-section">
				<p className="rules-section__number" aria-hidden="true">
					01
				</p>
				<h3>The Chamber</h3>
				<p>
					Every reload shuffles {GAME_CONFIG.chamberSize.minimum} to {GAME_CONFIG.chamberSize.maximum} cards with at least one Bullet and one Blank Round. The two counts never differ by more than 2. You can see how many cards remain and the original load,
					but never their order.
				</p>
			</section>

			<section className="rules-section">
				<p className="rules-section__number" aria-hidden="true">
					02
				</p>
				<h3>Bullets and Blanks</h3>
				<p>A Bullet deals 1 damage. A Blank Round deals no damage. A Cutter can make the next Bullet deal 2 damage.</p>
			</section>

			<section className="rules-section">
				<p className="rules-section__number" aria-hidden="true">
					03
				</p>
				<h3>Target Yourself</h3>
				<p>A Bullet hurts you and ends your turn. A Blank Round lets you keep the turn, so the device does not need to change hands.</p>
			</section>

			<section className="rules-section">
				<p className="rules-section__number" aria-hidden="true">
					04
				</p>
				<h3>Target Your Opponent</h3>
				<p>A Bullet hurts your opponent. A Blank Round causes no damage. Either result normally ends your turn.</p>
			</section>

			<section className="rules-section rules-section--wide">
				<p className="rules-section__number" aria-hidden="true">
					05
				</p>
				<h3>Items</h3>
				<p>
					Each player draws 2 items in rounds 1 and 2, 3 items in round 3, and 4 items from round 4 onward. An inventory can hold up to 8 items. Use valid items before pulling the trigger. Select a card to read its effect, then confirm whether you want to
					use it.
				</p>
				<dl className="rules-items">
					{Object.values(ITEM_DEFINITIONS).map((item) => (
						<div key={item.name}>
							<dt>{item.name}</dt>
							<dd>{item.effect}</dd>
						</div>
					))}
				</dl>
			</section>

			<section className="rules-section">
				<p className="rules-section__number" aria-hidden="true">
					06
				</p>
				<h3>Health</h3>
				<p>Each player starts with {GAME_CONFIG.maximumHealth} health slots. Healing cannot take you above that limit. Reaching 0 health ends the match immediately.</p>
			</section>

			<section className="rules-section">
				<p className="rules-section__number" aria-hidden="true">
					07
				</p>
				<h3>Privacy Screen</h3>
				<p>When the turn changes, pass the device. The next player must hold the reveal button before their private hand appears.</p>
			</section>

			<section className="rules-section rules-section--wide">
				<p className="rules-section__number" aria-hidden="true">
					08
				</p>
				<h3>Winning</h3>
				<p>Reduce the other player to 0 health before they do the same to you. The last player standing wins The Chamber.</p>
			</section>
		</div>
	);
}

function AboutContent() {
	return (
		<div className="modal-copy">
			<p>
				<strong>THE CHAMBER is a fan-made local multiplayer adaptation inspired directly by Buckshot Roulette. It is not affiliated with or endorsed by the original game&apos;s creators or publisher.</strong>
			</p>
			<p>This private personal project uses original frontend code and custom cards generated with AI due to my lack of drawing skills. If an artist wishes to recreate the artwork, they are welcome to do so and will be credited for it.</p>
		</div>
	);
}

export function App() {
	const [state, dispatch] = useReducer(appReducer, undefined, () => createInitialGameState());
	const [modal, setModal] = useState<AppModal>(null);
	const [publicResolution, setPublicResolution] = useState<PublicResolution | null>(null);
	const [savedMatchAvailable, setSavedMatchAvailable] = useState(() => {
		const storage = browserStorage();
		return storage ? loadMatch(storage) !== null : false;
	});
	const [musicMuted, setMusicMuted] = useState(() => music.isMuted());
	const pendingItemDrawIdsRef = useRef<[Set<string>, Set<string>]>([new Set<string>(), new Set<string>()]);
	const musicMode = state.phase === "title" || state.phase === "setup" || state.phase === "gameOver" ? "opener" : "gameplay";

	useEffect(() => {
		const currentMode = music.getSnapshot().mode;
		if (currentMode === musicMode) {
			void music.resume();
			return;
		}

		if (musicMode === "opener") {
			void music.playOpener();
		} else {
			void music.playGameplay();
		}
	}, [musicMode]);

	useEffect(() => {
		let listening = true;

		const removeResumeListeners = () => {
			if (!listening) {
				return;
			}
			listening = false;
			document.removeEventListener("click", resumeAfterInteraction);
			document.removeEventListener("keydown", resumeAfterInteraction);
		};

		const resumeAfterInteraction = (event: Event) => {
			if (event.target instanceof Element && event.target.closest("[data-music-toggle]")) {
				return;
			}

			void music.resume().then((started) => {
				if (started) {
					removeResumeListeners();
				}
			});
		};

		document.addEventListener("click", resumeAfterInteraction);
		document.addEventListener("keydown", resumeAfterInteraction);

		return removeResumeListeners;
	}, []);

	const toggleMusic = () => {
		const nextMuted = music.toggleMuted();
		setMusicMuted(nextMuted);
		if (!nextMuted) {
			void music.resume();
		}
	};

	useEffect(() => {
		const storage = browserStorage();
		if (!storage) {
			return;
		}

		const isMatchState = !["title", "setup", "gameOver"].includes(state.phase);
		if (isMatchState) {
			const saved = saveMatch(storage, state);
			if (saved) {
				setSavedMatchAvailable(loadMatch(storage) !== null);
			}
		} else if (state.phase === "gameOver") {
			deleteSavedMatch(storage);
			setSavedMatchAvailable(false);
		}
	}, [state]);

	useEffect(() => {
		const pendingByPlayer = pendingItemDrawIdsRef.current;
		if (state.phase === "title" || state.phase === "setup" || state.phase === "gameOver") {
			pendingByPlayer[0].clear();
			pendingByPlayer[1].clear();
			return;
		}

		([0, 1] as const).forEach((playerIndex) => {
			const player = state.players[playerIndex];
			const currentIds = new Set(player.items.map((item) => item.id));
			for (const pendingId of pendingByPlayer[playerIndex]) {
				if (!currentIds.has(pendingId)) {
					pendingByPlayer[playerIndex].delete(pendingId);
				}
			}
		});

		const reloadOutcome = state.lastOutcome;
		if (reloadOutcome?.kind === "reload") {
			([0, 1] as const).forEach((playerIndex) => {
				const itemIds = reloadOutcome.drawnItemIds[playerIndex];
				for (const itemId of itemIds) {
					pendingByPlayer[playerIndex].add(itemId);
				}
			});
		}
	}, [state.lastOutcome, state.phase, state.players]);

	const players: readonly [GamePlayerView, GamePlayerView] = useMemo(
		() => [
			{
				id: 0,
				name: state.players[0].name,
				health: state.players[0].health,
				maxHealth: state.players[0].maxHealth,
				itemCount: state.players[0].items.length,
				statuses: statusViews(state, 0),
			},
			{
				id: 1,
				name: state.players[1].name,
				health: state.players[1].health,
				maxHealth: state.players[1].maxHealth,
				itemCount: state.players[1].items.length,
				statuses: statusViews(state, 1),
			},
		],
		[state],
	);

	const publicEvents = useMemo(() => state.publicLog.filter((event) => event.kind !== "shotRevealed" && event.kind !== "beerEjected").map((event) => formatPublicEvent(event, state.players)), [state.players, state.publicLog]);

	const activeItems: readonly ItemCardView[] = state.players[state.activePlayer].items;
	const newlyDrawnActiveItemIds = activeItems.filter((item) => pendingItemDrawIdsRef.current[state.activePlayer].has(item.id)).map((item) => item.id);

	const acknowledgeItemDrawAnimation = (itemIds: readonly string[]) => {
		const pendingIds = pendingItemDrawIdsRef.current[state.activePlayer];
		for (const itemId of itemIds) {
			pendingIds.delete(itemId);
		}
	};

	const continueLabelFor = (nextState: GameState): string => {
		switch (nextState.phase) {
			case "passDevice":
				return "Cover the Table";
			case "reloadAnnouncement":
				return "Continue to Reload";
			case "gameOver":
				return "See Final Results";
			default:
				return "Return to the Table";
		}
	};

	const handlePullTrigger = () => {
		const actor = state.activePlayer;
		const target = state.selectedTarget;
		const card = state.chamber[0];
		if (target === null || card === undefined) {
			return;
		}

		const healthBefore = state.players[target].health;
		const nextState = gameReducer(state, gameActions.pullTrigger());
		const damage = healthBefore - nextState.players[target].health;
		const retainedTurn = card === "blank" && target === actor;
		dispatch({ type: "restoreState", state: nextState });
		setModal(null);
		setPublicResolution({
			title: card === "bullet" ? "Bullet revealed" : "Blank Round revealed",
			detail: damage > 0 ? `${state.players[target].name} lost ${damage} health.` : retainedTurn ? `No damage. ${state.players[actor].name} keeps the turn.` : "No damage. The turn will change players.",
			card,
			tone: card,
			continueLabel: continueLabelFor(nextState),
		});
	};

	const showItemResolution = (itemType: ItemType, actor: PlayerIndex, nextState: GameState, ejectedCard?: "bullet" | "blank") => {
		if (itemType === "beer" && ejectedCard) {
			setPublicResolution({
				title: ejectedCard === "bullet" ? "Bullet ejected" : "Blank Round ejected",
				detail: "The card entered the public discard without dealing damage.",
				card: ejectedCard,
				tone: ejectedCard,
				continueLabel: continueLabelFor(nextState),
			});
			return;
		}

		if (itemType === "expiredMedicine" && nextState.lastOutcome?.kind === "medicine") {
			const outcome = nextState.lastOutcome;
			setPublicResolution({
				title: outcome.result === "healed" ? "Medicine restored health" : "Medicine caused harm",
				detail: outcome.amount > 0 ? `${state.players[actor].name} ${outcome.result === "healed" ? "gained" : "lost"} ${outcome.amount} health.` : "Health was already at its limit.",
				tone: outcome.result === "healed" ? "neutral" : "bullet",
				continueLabel: continueLabelFor(nextState),
			});
		}
	};

	const handleUseItem = (cardId: string) => {
		const actor = state.activePlayer;
		const item = state.players[actor].items.find((candidate) => candidate.id === cardId);
		if (!item || !canUseItem(state, cardId)) {
			return;
		}

		const ejectedCard = item.type === "beer" ? state.chamber[0] : undefined;
		const nextState = gameReducer(state, gameActions.useItem(cardId));
		dispatch({ type: "restoreState", state: nextState });
		showItemResolution(item.type, actor, nextState, ejectedCard);
	};

	const handleStealItem = (cardId: string) => {
		const actor = state.activePlayer;
		const opponent: PlayerIndex = actor === 0 ? 1 : 0;
		const item = state.players[opponent].items.find((candidate) => candidate.id === cardId);
		if (!item) {
			return;
		}

		const ejectedCard = item.type === "beer" ? state.chamber[0] : undefined;
		const nextState = gameReducer(state, gameActions.stealItem(cardId));
		if (nextState === state) {
			return;
		}
		dispatch({ type: "restoreState", state: nextState });
		showItemResolution(item.type, actor, nextState, ejectedCard);
	};

	const finishPublicResolution = () => {
		setPublicResolution(null);
		dispatch(gameActions.clearLastOutcome());
	};

	const continueSavedMatch = () => {
		const storage = browserStorage();
		const restored = storage ? loadMatch(storage) : null;
		if (restored) {
			dispatch({ type: "restoreState", state: restored });
		} else {
			setSavedMatchAvailable(false);
		}
	};

	const revealTurn = () => {
		dispatch(gameActions.revealTurn());
		dispatch(gameActions.clearLastOutcome());
	};

	const deleteSaveAndAbandon = () => {
		const storage = browserStorage();
		if (storage) {
			deleteSavedMatch(storage);
		}
		setSavedMatchAvailable(false);
		setModal(null);
		setPublicResolution(null);
		dispatch(gameActions.showTitle());
	};

	let content;

	switch (state.phase) {
		case "title":
			content = <TitleScreen hasSavedMatch={savedMatchAvailable} onStart={() => dispatch(gameActions.showSetup())} onContinue={continueSavedMatch} onHowToPlay={() => setModal("howTo")} onAbout={() => setModal("about")} />;
			break;
		case "setup":
			content = <SetupScreen onStart={(playerOne, playerTwo) => dispatch(gameActions.startMatch(playerOne, playerTwo))} onBack={() => dispatch(gameActions.showTitle())} />;
			break;
		case "reloadAnnouncement": {
			content = <ReloadAnnouncement playerName={state.players[state.activePlayer].name} bullets={state.announcedChamber.bullet} blanks={state.announcedChamber.blank} onContinue={() => dispatch(gameActions.acknowledgeReload())} />;
			break;
		}
		case "passDevice": {
			const nextPlayer = state.passTo ?? state.activePlayer;
			content = <PrivacyCurtain playerName={state.players[nextPlayer].name} holdMilliseconds={GAME_CONFIG.privacyHoldMilliseconds} onReveal={revealTurn} />;
			break;
		}
		case "privateReveal": {
			const reveal = state.privateReveal;
			content = reveal ? <PrivateRevealModal card={reveal.card} playerName={state.players[reveal.viewer].name} position={reveal.source === "loupe" ? "next" : "last"} onHide={() => dispatch(gameActions.hidePrivateReveal())} /> : null;
			break;
		}
		case "adrenalineSelection": {
			const pending = state.pendingAdrenaline;
			const opponentIndex: PlayerIndex = state.activePlayer === 0 ? 1 : 0;
			const opponent = state.players[opponentIndex];
			content = pending ? <AdrenalineSelectionScreen opponentName={opponent.name} opponentItems={opponent.items} eligibleItemIds={pending.eligibleItemIds} onSelect={handleStealItem} /> : null;
			break;
		}
		case "gameOver": {
			const winnerIndex = state.winner ?? 0;
			const loserIndex: PlayerIndex = winnerIndex === 0 ? 1 : 0;
			content = (
				<GameOverScreen
					winner={{
						id: String(winnerIndex),
						name: state.players[winnerIndex].name,
						health: state.players[winnerIndex].health,
						itemsUsed: countUsedItems(state, winnerIndex),
					}}
					loser={{
						id: String(loserIndex),
						name: state.players[loserIndex].name,
						health: state.players[loserIndex].health,
						itemsUsed: countUsedItems(state, loserIndex),
					}}
					turns={state.stats.turnsStarted}
					bulletsRevealed={state.stats.roundsRevealed.bullet}
					blanksRevealed={state.stats.roundsRevealed.blank}
					onRematch={() => dispatch(gameActions.rematch())}
					onTitle={() => dispatch(gameActions.showTitle())}
				/>
			);
			break;
		}
		case "resolvingShot":
		case "playerTurn":
		default:
			content = (
				<GameScreen
					players={players}
					activePlayer={state.activePlayer}
					cardsLeft={state.chamber.length}
					announcedBullets={state.announcedChamber.bullet}
					announcedBlanks={state.announcedChamber.blank}
					activeItems={activeItems}
					newlyDrawnItemIds={newlyDrawnActiveItemIds}
					selectedTarget={state.selectedTarget}
					publicEvents={publicEvents}
					canUseItem={(itemId) => canUseItem(state, itemId)}
					onUseItem={handleUseItem}
					onSelectTarget={(target) => dispatch(gameActions.selectTarget(target))}
					onPullTrigger={handlePullTrigger}
					musicMuted={musicMuted}
					onToggleMusic={toggleMusic}
					onOpenSettings={() => setModal("settings")}
					onItemDrawAnimationStart={acknowledgeItemDrawAnimation}
				/>
			);
			break;
	}

	if (publicResolution) {
		content = <PublicResolutionScreen resolution={publicResolution} onContinue={finishPublicResolution} />;
	}

	const showFloatingMusicToggle = shouldShowFloatingMusicToggle(state.phase, modal !== null, publicResolution !== null);

	return (
		<>
			{content}
			{showFloatingMusicToggle ? <MusicToggleButton muted={musicMuted} onToggle={toggleMusic} floating /> : null}
			{modal === "howTo" ? (
				<Modal title="How to Play" variant="instructions" dismissible closeOnEscape showCloseButton onClose={() => setModal(null)}>
					<HowToPlayContent />
				</Modal>
			) : null}
			{modal === "about" ? (
				<Modal title="About The Chamber" dismissible closeOnEscape showCloseButton onClose={() => setModal(null)}>
					<AboutContent />
				</Modal>
			) : null}
			{modal === "settings" ? (
				<Modal title="Match Settings" variant="settings" dismissible closeOnEscape showCloseButton onClose={() => setModal(null)}>
					<div className="settings-list">
						<button type="button" className="button button-secondary" onClick={() => setModal("howTo")}>
							How to Play
						</button>
						<button type="button" className="button button-quiet" onClick={() => setModal("about")}>
							About
						</button>
						<button type="button" className="button button-danger" onClick={deleteSaveAndAbandon}>
							Delete Saved Match &amp; Return to Title
						</button>
					</div>
				</Modal>
			) : null}
		</>
	);
}
