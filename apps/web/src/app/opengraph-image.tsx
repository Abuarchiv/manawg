import { ImageResponse } from 'next/og';
import geometry from '@/shared/lib/brand-mark.json';

export const alt = 'ManaWG';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/** The brand mark in white, as `LogoMark` draws it; the image renderer takes it only as a picture. */
const MARK = `<svg xmlns="http://www.w3.org/2000/svg" width="${geometry.width}" height="${geometry.height}"><filter id="goo" x="-12%" y="-12%" width="124%" height="124%"><feGaussianBlur stdDeviation="${geometry.blur}"/><feColorMatrix type="matrix" values="${geometry.matrix}"/></filter><mask id="hole" maskUnits="userSpaceOnUse" x="0" y="0" width="${geometry.width}" height="${geometry.height}"><g filter="url(#goo)" fill="white">${geometry.bodies
	.map(({ cx, cy, r }) => `<circle cx="${cx}" cy="${cy}" r="${r}"/>`)
	.join(
		'',
	)}</g><circle cx="${geometry.aperture.cx}" cy="${geometry.aperture.cy}" r="${geometry.aperture.r}" fill="black"/></mask><rect width="${geometry.width}" height="${geometry.height}" fill="white" mask="url(#hole)"/></svg>`;

/**
 * Preview card for shared invite links (WhatsApp, iMessage, Slack): brand green with mark and
 * wordmark, no words to translate. Both stay inside the middle square that some chats crop to.
 */
export default function OpenGraphImage() {
	return new ImageResponse(
		<div
			style={{
				width: '100%',
				height: '100%',
				display: 'flex',
				flexDirection: 'column',
				alignItems: 'center',
				justifyContent: 'center',
				background: '#0a6938',
				color: '#ffffff',
			}}
		>
			{/* biome-ignore lint/performance/noImgElement: drawn into the image, not into a page. */}
			<img
				src={`data:image/svg+xml;base64,${Buffer.from(MARK).toString('base64')}`}
				width={geometry.width * 0.7}
				height={geometry.height * 0.7}
				alt=""
			/>
			<div style={{ marginTop: 40, fontSize: 132, fontWeight: 600, letterSpacing: -4 }}>ManaWG</div>
		</div>,
		size,
	);
}
