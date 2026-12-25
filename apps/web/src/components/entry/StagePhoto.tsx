import type { CSSProperties } from 'react';

/** Width by height of the engravings of the website, white lines without a ground; files in public/entry. */
const PLATES = {
	banquet: 1.5,
	bath: 1.5,
	cornucopia: 1.5,
	frieze: 3.51,
	house: 1.5,
	labyrinth: 1.5,
	loom: 1.5,
	lyre: 1.384,
	market: 1.5,
	messenger: 1.5,
	pegasus: 1.5,
	sandal: 1.5,
	scales: 1.5,
	ship: 1.5,
	sphinx: 0.667,
	theatre: 1.5,
} as const;

export type StagePicture = keyof typeof PLATES;

/**
 * An engraving across the stage. It stands on the lower edge; where the room is too low for it, it
 * begins below the words and the sheet covers the rest, so its lines never get too fine to read.
 * With hardly any room it stays away instead of showing a cut-off edge.
 * The next page showing the same one takes it over from here (StageMotion).
 */
export function StagePhoto({ picture, lazy = false }: { picture: StagePicture; lazy?: boolean }) {
	const ratio = PLATES[picture];
	// Out of the flow, because Chromium resolves `cqh` to 0 when the size container itself grows as
	// an item of nested flex columns.
	return (
		<div className="absolute inset-0 [container-type:size]">
			<div
				aria-hidden
				data-flies={picture}
				className="absolute left-1/2 -translate-x-1/2 [@container(max-height:4.9rem)]:invisible"
				style={
					{
						'--h': `${Math.round((ratio < 1 ? 74 : 112) / ratio)}cqw`,
						top: 'max(0px, 100cqh + 1.75rem - var(--h))',
						height: 'var(--h)',
						aspectRatio: ratio,
					} as CSSProperties
				}
			>
				<div className="size-full origin-bottom">
					{/* biome-ignore lint/performance/noImgElement: a file in its final size. */}
					<img
						src={`/entry/${picture}.avif`}
						alt=""
						loading={lazy ? 'lazy' : undefined}
						draggable={false}
						className="stage-plate pointer-events-none size-full max-w-none object-contain"
					/>
				</div>
			</div>
		</div>
	);
}
