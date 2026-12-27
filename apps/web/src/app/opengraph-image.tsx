import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { ImageResponse } from 'next/og';

export const alt = 'ManaWG';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const GREEN = '#0a6938';

/** The house engraving of the start page, white lines on transparent, cut off at the lower edge. */
const HOUSE = { width: 1080, height: 400, top: 335 };

/** The mark as white glass, with room for its shadow. Same size as the file, which stays sharp only that way. */
const MARK = { width: 140, height: 120 };

const asset = (url: URL) => readFile(fileURLToPath(url));

/**
 * Preview card for shared links (WhatsApp, iMessage, Slack): the mark and wordmark on brand green
 * with the engraving rising from the lower edge, no words to translate. Everything that carries
 * the card stays inside the middle square that some chats crop to, and the wordmark is still
 * legible at 80 px.
 */
export default async function OpenGraphImage() {
	const [wordmark, house, mark] = await Promise.all([
		asset(new URL('./og-wordmark.ttf', import.meta.url)),
		asset(new URL('./og-house.png', import.meta.url)),
		asset(new URL('./og-mark.png', import.meta.url)),
	]);
	return new ImageResponse(
		<div
			style={{
				width: '100%',
				height: '100%',
				display: 'flex',
				justifyContent: 'center',
				position: 'relative',
				background: GREEN,
				color: '#ffffff',
			}}
		>
			{/* biome-ignore lint/performance/noImgElement: rendered to a picture, there is no page. */}
			<img
				alt=""
				src={`data:image/png;base64,${Buffer.from(house).toString('base64')}`}
				width={HOUSE.width}
				height={HOUSE.height}
				style={{ position: 'absolute', left: (size.width - HOUSE.width) / 2, top: HOUSE.top }}
			/>
			<div
				style={{
					display: 'flex',
					flexDirection: 'column',
					alignItems: 'center',
					gap: 22,
					marginTop: 40,
					fontFamily: 'ManaWG Wordmark',
					fontSize: 132,
					lineHeight: 1,
					letterSpacing: -4,
				}}
			>
				{/* biome-ignore lint/performance/noImgElement: rendered to a picture, there is no page. */}
				<img
					alt=""
					src={`data:image/png;base64,${Buffer.from(mark).toString('base64')}`}
					width={MARK.width}
					height={MARK.height}
					style={{ margin: '-2px 0 -9px' }}
				/>
				<span>ManaWG</span>
			</div>
		</div>,
		{
			...size,
			fonts: [{ name: 'ManaWG Wordmark', data: wordmark, weight: 400, style: 'normal' }],
		},
	);
}
