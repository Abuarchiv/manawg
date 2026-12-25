import { ImageResponse } from 'next/og';

export const alt = 'ManaWG';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/**
 * Preview card for shared invite links (WhatsApp, iMessage, Slack): the wordmark on brand green,
 * no words to translate. It stays inside the middle square that some chats crop to.
 */
export default function OpenGraphImage() {
	return new ImageResponse(
		<div
			style={{
				width: '100%',
				height: '100%',
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'center',
				background: '#0a6938',
				color: '#ffffff',
				fontSize: 132,
				fontWeight: 600,
				letterSpacing: -4,
			}}
		>
			ManaWG
		</div>,
		size,
	);
}
