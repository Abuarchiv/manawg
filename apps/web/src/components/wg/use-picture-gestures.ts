import { animate, useMotionValue, useReducedMotion } from 'motion/react';
import { type PointerEvent, useRef, useState } from 'react';

/** Pulled this far or thrown this fast, the picture closes. */
const CLOSE_OFFSET = 110;
const CLOSE_VELOCITY = 600;
const ZOOM = 2.5;
const MAX_ZOOM = 5;
/** Below this a pinch springs back to the whole picture. */
const ZOOMED_FROM = 1.1;
const TAP_PX = 8;
const TAP_MS = 250;
const DOUBLE_TAP_MS = 300;

interface Point {
	x: number;
	y: number;
}
interface Anchor extends Point {
	/** Position and scale of the picture when the fingers came down. */
	left: number;
	top: number;
	scale: number;
	distance: number;
}

const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));

/**
 * The gestures of any photo app: pull to close, pinch or double tap to enlarge around the place
 * under the fingers, and move the enlarged picture as far as its edges.
 */
export function usePictureGestures(onClose: () => void) {
	const x = useMotionValue(0);
	const y = useMotionValue(0);
	const scale = useMotionValue(1);
	const [zoomed, setZoomed] = useState(false);
	const reducedMotion = useReducedMotion();
	const picture = useRef<HTMLImageElement>(null);
	const fingers = useRef(new Map<number, Point>());
	const anchor = useRef<Anchor | null>(null);
	const gesture = useRef({ time: 0, moved: false, pinched: false, onPicture: false });
	const lastTap = useRef(0);

	const spring = reducedMotion
		? { duration: 0 }
		: ({ type: 'spring', stiffness: 380, damping: 36 } as const);

	/** Middle of the fingers, seen from the middle of the screen, and how far they are apart. */
	function measure() {
		const [a, b] = [...fingers.current.values()];
		if (!a) return null;
		return {
			x: (b ? (a.x + b.x) / 2 : a.x) - window.innerWidth / 2,
			y: (b ? (a.y + b.y) / 2 : a.y) - window.innerHeight / 2,
			distance: b ? Math.max(Math.hypot(a.x - b.x, a.y - b.y), 1) : 0,
		};
	}

	function drop() {
		const at = measure();
		anchor.current = at && { ...at, left: x.get(), top: y.get(), scale: scale.get() };
	}

	/** Where the picture has to be, so that the place under `from` ends up under `to`. */
	const follow = (from: Anchor, to: Point, size: number) => ({
		left: to.x - (size * (from.x - from.left)) / from.scale,
		top: to.y - (size * (from.y - from.top)) / from.scale,
	});

	function settle(left: number, top: number, size: number) {
		const image = picture.current;
		const whole = size < ZOOMED_FROM;
		const next = whole ? 1 : Math.min(size, MAX_ZOOM);
		const roomX = Math.max(0, ((image?.offsetWidth ?? 0) * next - window.innerWidth) / 2);
		const roomY = Math.max(0, ((image?.offsetHeight ?? 0) * next - window.innerHeight) / 2);
		setZoomed(!whole);
		animate(scale, next, spring);
		animate(x, whole ? 0 : clamp(left, roomX), spring);
		animate(y, whole ? 0 : clamp(top, roomY), spring);
	}

	function toggleZoom(at: Point = { x: 0, y: 0 }) {
		if (scale.get() >= ZOOMED_FROM) return settle(0, 0, 1);
		const from = { ...at, left: x.get(), top: y.get(), scale: scale.get(), distance: 0 };
		const { left, top } = follow(from, at, ZOOM);
		settle(left, top, ZOOM);
	}

	function end(event: PointerEvent) {
		const at = measure();
		if (!fingers.current.delete(event.pointerId)) return;
		if (fingers.current.size > 0) return drop();
		anchor.current = null;
		const { time, moved, pinched, onPicture } = gesture.current;
		if (!moved && event.timeStamp - time < TAP_MS) {
			if (!onPicture) return onClose();
			const double = event.timeStamp - lastTap.current < DOUBLE_TAP_MS;
			lastTap.current = double ? 0 : event.timeStamp;
			if (double && at) toggleZoom(at);
			return;
		}
		const size = scale.get();
		const speed = y.getVelocity();
		if (pinched || size >= ZOOMED_FROM)
			return settle(x.get() + x.getVelocity() * 0.12, y.get() + speed * 0.12, size);
		if (Math.abs(y.get()) < CLOSE_OFFSET && Math.abs(speed) < CLOSE_VELOCITY)
			return settle(0, 0, 1);
		if (reducedMotion) return onClose();
		const way = Math.sign(y.get()) * window.innerHeight;
		void animate(y, way, { duration: 0.2 }).then(onClose);
	}

	return {
		picture,
		x,
		y,
		scale,
		zoomed,
		toggleZoom: () => toggleZoom(),
		handlers: {
			onPointerDown(event: PointerEvent<HTMLElement>) {
				if (event.button !== 0 || fingers.current.size > 1) return;
				event.currentTarget.setPointerCapture(event.pointerId);
				if (fingers.current.size === 0)
					gesture.current = {
						time: event.timeStamp,
						moved: false,
						pinched: false,
						onPicture: event.target === picture.current,
					};
				else gesture.current.pinched = true;
				fingers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
				for (const value of [x, y, scale]) value.stop();
				drop();
			},
			onPointerMove(event: PointerEvent) {
				const from = anchor.current;
				if (!from || !fingers.current.has(event.pointerId)) return;
				fingers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
				const at = measure();
				if (!at) return;
				if (Math.hypot(at.x - from.x, at.y - from.y) > TAP_PX || from.distance)
					gesture.current.moved = true;
				if (!gesture.current.moved) return;
				const size = from.distance
					? Math.max(0.7, Math.min((from.scale * at.distance) / from.distance, MAX_ZOOM))
					: from.scale;
				const { left, top } = follow(from, at, size);
				scale.set(size);
				// The whole picture only follows up and down, the way that closes it.
				x.set(from.distance || size >= ZOOMED_FROM ? left : 0);
				y.set(top);
			},
			onPointerUp: end,
			onPointerCancel(event: PointerEvent) {
				if (!fingers.current.delete(event.pointerId) || fingers.current.size > 0) return;
				anchor.current = null;
				settle(x.get(), y.get(), scale.get());
			},
		},
	};
}
