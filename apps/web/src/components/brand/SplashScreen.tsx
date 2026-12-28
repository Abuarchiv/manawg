import { LogoMark } from '@/components/ui/LogoMark';

/**
 * Cold-start overlay. It is part of the SSR HTML so the app never flashes underneath;
 * the bootstrap script sets html[data-splash=off] before paint when it must not show
 * (already shown, browser tab instead of the installed app, automation) and globals.css hides it then.
 * globals.css also ends it: its time runs from the first paint, not from the end of the scripts.
 */
export function SplashScreen() {
	return (
		<div
			data-splash-overlay
			aria-hidden="true"
			inert
			className="pointer-events-none fixed inset-0 z-[9999] flex items-center justify-center bg-(--stage-top)"
		>
			<LogoMark size={96} tile={false} grow glass aria-hidden />
		</div>
	);
}
