import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { CheckIcon, EyeIcon, HandIcon, type Icon } from '@/components/ui/icons';
import { useToast } from '@/components/ui/Toast';
import type { SwipeAction } from '@/components/wg/SwipeRow';
import { useOnlineStatus } from '@/core/hooks/use-online-status';
import { pickReactionOptions } from '@/features/announcements/announcement-card-model';
import type { PostReactionProps } from './AnnouncementActions';
import { focusBoardIfLost } from './AnnouncementDeleteDialog';
import type { Announcement, ReactionKey } from './announcement-types';

const REACTION_ICONS: Record<ReactionKey, Icon> = { seen: EyeIcon, take: HandIcon, ok: CheckIcon };

/** The second tap of a double tap lands on whatever has moved under the finger meanwhile. */
const SETTLE_MS = 600;
/** Shared by all posts: one that leaves the board puts the next one in its place. */
let movedAt = Number.NEGATIVE_INFINITY;

/** Whether a tap means what is under the finger, and not what was there a moment ago. */
export function tapCounts(): boolean {
	return performance.now() - movedAt > SETTLE_MS;
}

/** What the viewer can do with a post: acknowledge it, take it on, close it. */
export function usePostActions({
	announcement,
	actionSubject,
	hasSource,
	currentMemberId,
	pendingReactions,
	statusPending,
	onToggleReaction,
	onResolve,
}: {
	announcement: Announcement;
	actionSubject: string;
	/** An automatic post is answered on its own page. */
	hasSource: boolean;
	currentMemberId: string;
	/** Comma-separated reactions with a request in flight. */
	pendingReactions: string;
	statusPending: boolean;
	onToggleReaction: (announcement: Announcement, reaction: ReactionKey) => void;
	onResolve: (announcement: Announcement) => void;
}) {
	const t = useTranslations('pinboard');
	const toast = useToast();
	const online = useOnlineStatus();
	const [touched, setTouched] = useState<ReactionKey[]>([]);
	const { kind, myReactions, reactionCounts, takers } = announcement;
	const isAuthor = announcement.authorMemberId === currentMemberId;
	const isTaker = myReactions.includes('take');
	// Infos and decisions fade out by themselves; everything else gets closed by somebody.
	const isTopic = kind !== 'info' && kind !== 'decision';

	// Set by the actions that can take the post off the board under the viewer's finger.
	const mayLeaveRef = useRef(false);
	useEffect(
		() => () => {
			if (mayLeaveRef.current) focusBoardIfLost();
		},
		[],
	);
	// Taking it on and giving it back swap one button for another: the focus goes along.
	const wasTakerRef = useRef(isTaker);
	useEffect(() => {
		if (wasTakerRef.current === isTaker) return;
		wasTakerRef.current = isTaker;
		movedAt = performance.now();
		if (document.activeElement !== document.body) return;
		// The last one is in the open sheet, if there is one.
		const buttons = document.querySelectorAll<HTMLElement>(`[data-take="${announcement.id}"]`);
		buttons[buttons.length - 1]?.focus({ preventScroll: true });
	}, [isTaker, announcement.id]);

	/** Runs a change of the post, unless it was a stray tap or nothing can be sent. */
	function act(change: () => void): void {
		if (!tapCounts()) return;
		if (!online) {
			toast.info(t('card.offline'));
			return;
		}
		movedAt = performance.now();
		change();
	}

	function react(key: ReactionKey): void {
		if (pendingReactions.includes(key)) return;
		act(() => {
			mayLeaveRef.current = true;
			setTouched((current) => (current.includes(key) ? current : [...current, key]));
			onToggleReaction(announcement, key);
		});
	}

	function resolve(): void {
		if (statusPending) return;
		act(() => {
			mayLeaveRef.current = true;
			onResolve(announcement);
		});
	}

	// The author asked the others, and an automatic post is answered on its own page: there a
	// reaction only shows once somebody gave it.
	const asksViewer = !isAuthor && !hasSource;
	const options = pickReactionOptions(announcement, touched);
	const visible = options.filter(
		(key) =>
			// Somebody can still take it on: then nobody needs to press "seen" first.
			(asksViewer && (key === 'take' || !options.includes('take'))) ||
			myReactions.includes(key) ||
			touched.includes(key) ||
			(key !== 'take' && (reactionCounts[key] ?? 0) > 0),
	);
	// Once somebody else has it, the same tap means helping them.
	const joins = takers.some((taker) => taker.memberId !== currentMemberId);
	// Reading an info is all it asks for: acknowledged, it goes.
	const ticksOff = (key: ReactionKey) =>
		key === 'seen' && kind === 'info' && !announcement.pinnedAt && !myReactions.includes('seen');
	// The author only reads in the row how many it were, and finds the reaction itself in the menu.
	const readsOnly = (key: ReactionKey) => isAuthor && !myReactions.includes(key);
	const reaction = (key: ReactionKey, readOnly = false): PostReactionProps => {
		const leaves = ticksOff(key) && !readOnly;
		return {
			reaction: key,
			label: t(
				leaves ? 'reaction.check' : key === 'take' && joins ? 'reaction.join' : `reaction.${key}`,
			),
			icon: leaves ? CheckIcon : REACTION_ICONS[key],
			announcement,
			actionSubject,
			touched: touched.includes(key),
			pending: pendingReactions.includes(key),
			offline: !online,
			readOnly,
			leaves,
			onReact: react,
		};
	};
	const wanted: ReactionKey = kind === 'info' ? 'seen' : kind === 'decision' ? 'ok' : 'take';

	/** Swiping right does what the post asks for; the last step takes it off the board. */
	function mainSwipe(): SwipeAction | undefined {
		if (isAuthor && isTopic)
			return { icon: CheckIcon, label: t('footer.resolve'), leaves: true, onCommit: resolve };
		// A question nobody has taken on is only read, as its button says.
		const key = wanted === 'take' && !visible.includes('take') ? 'seen' : wanted;
		// Whoever took it on did so with this very swipe: a second one must not give it back.
		if (hasSource || isTaker || myReactions.includes(key)) return undefined;
		return {
			icon: ticksOff(key) ? CheckIcon : REACTION_ICONS[key],
			label: t(
				key === 'take' && joins ? 'swipe.join' : ticksOff(key) ? 'reaction.check' : `swipe.${key}`,
			),
			leaves: !isTopic && !announcement.pinnedAt,
			onCommit: () => react(key),
		};
	}

	return {
		isAuthor,
		isTaker,
		isTopic,
		act,
		resolve,
		mainSwipe,
		take: reaction('take'),
		offersTake: visible.includes('take') && !isTaker,
		quiet: visible.filter((key) => key !== 'take').map((key) => reaction(key, readsOnly(key))),
		/** What the post asks for, when its row has no button for it. */
		hidden: hasSource || (visible.includes(wanted) && !readsOnly(wanted)) ? null : reaction(wanted),
	};
}
