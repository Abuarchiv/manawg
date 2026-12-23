import type { ComponentType, ReactNode, SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;
export type Icon = ComponentType<IconProps>;

function Drawing(props: IconProps) {
	return (
		<svg
			viewBox="0 0 24 24"
			width={24}
			height={24}
			fill="none"
			stroke="currentColor"
			strokeWidth={2.4}
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
			{...props}
		/>
	);
}

/**
 * Drawn for the app on 24 x 24, in the weight of the filled tab icons: things are solid shapes
 * with their details cut out, signs are one heavy round line.
 */
const icon =
	(drawing: ReactNode): Icon =>
	(props) => <Drawing {...props}>{drawing}</Drawing>;

const line = (d: string) => icon(<path d={d} />);
/** A solid shape (inner outlines are holes), with lines of its own if it needs any. */
const solid = (shape: string, lines?: string, width = 2.4) =>
	icon(
		<>
			<path fill="currentColor" fillRule="evenodd" stroke="none" d={shape} />
			{lines && <path d={lines} strokeWidth={width} />}
		</>,
	);

const dot = (x: number, y: number, r: number) =>
	`M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
/** A round-ended bar, lying or standing. */
const bar = (x: number, y: number, length: number, r = 0.95) =>
	`M${x} ${y - r}h${length}a${r} ${r} 0 0 1 0 ${2 * r}h${-length}a${r} ${r} 0 0 1 0 ${-2 * r}Z`;
const post = (x: number, y: number, length: number, r = 1.1) =>
	`M${x - r} ${y}a${r} ${r} 0 0 1 ${2 * r} 0v${length}a${r} ${r} 0 0 1 ${-2 * r} 0Z`;
const DISC = dot(12, 12, 10);

// Signs
export const CheckIcon = line('M4.5 12.8 9.6 18 19.5 6.5');
export const ReadIcon = line('M1.8 13 6 17.4 14.4 7M11.4 16.6l.8.8L22 7');
export const PlusIcon = line('M12 4.5v15M4.5 12h15');
export const MinusIcon = line('M4.5 12h15');
export const CloseIcon = line('M6 6l12 12M18 6 6 18');
export const ChevronLeftIcon = line('M15 5l-7 7 7 7');
export const ChevronRightIcon = line('M9 5l7 7-7 7');
export const ChevronDownIcon = line('M5 9l7 7 7-7');
export const MoreIcon = solid(`${dot(4.5, 12, 2.1)}${dot(12, 12, 2.1)}${dot(19.5, 12, 2.1)}`);
export const MoreVerticalIcon = solid(
	`${dot(12, 4.5, 2.1)}${dot(12, 12, 2.1)}${dot(12, 19.5, 2.1)}`,
);
export const SearchIcon = line('M17.5 10.5a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM15.8 15.8 21 21');
export const ZoomInIcon = line(
	'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM15.8 15.8 21 21M10.5 8v5M8 10.5h5',
);
export const ZoomOutIcon = line(
	'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM15.8 15.8 21 21M8 10.5h5',
);
export const ReloadIcon = line('M19.5 13.5A7.7 7.7 0 1 1 17.6 6.6L20 9M20 4v5h-5');
export const UndoIcon = line('M8.5 4 4 8.5 8.5 13M4 8.5h10a5.7 5.7 0 0 1 0 11.5H9');
export const ReplyIcon = line('M9 5 3.5 10.5 9 16M3.5 10.5H14q6.5 0 6.5 7.5');
export const ForwardIcon = line('M15 5l5.5 5.5L15 16M20.5 10.5H10q-6.5 0-6.5 7.5');
export const SkipIcon = solid(
	'M4 6.8c0-1.9 1.6-2.8 3.2-1.8l8 5.2c1.5 1 1.5 2.7 0 3.7l-8 5.1C5.6 20 4 19.1 4 17.2Z',
	'M20 5v14',
);
export const ShareIcon = line(
	'M12 14.5V3M7.5 7 12 2.6 16.5 7M5 12v5.5Q5 21 8.5 21h7q3.5 0 3.5-3.5V12',
);
export const DownloadIcon = line(
	'M12 3v11.5M7.5 10.3 12 14.8l4.5-4.5M4 16.5Q4 21 8 21h8q4 0 4-4.5',
);
export const ImportIcon = line(
	'M3 12h11.5M10.5 7.7 14.8 12l-4.3 4.3M13 3.5h4q3.5 0 3.5 3.5v10q0 3.5-3.5 3.5h-4',
);
export const LeaveIcon = line(
	'M9.5 12H21M16.8 7.7 21 12l-4.2 4.3M11 3.5H7Q3.5 3.5 3.5 7v10q0 3.5 3.5 3.5h4',
);
export const AtIcon = line(
	'M15.7 12a3.7 3.7 0 1 1-7.4 0 3.7 3.7 0 0 1 7.4 0ZM15.7 8.3v4.7a2.7 2.7 0 0 0 5.3 0v-1a9 9 0 1 0-3.5 7.1',
);
export const FilterIcon = line(
	'M4 7h7M19.5 7h.5M4 17h.5M13 17h7M17.5 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM11.5 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
);
export const ListPlusIcon = line('M4 6h16M4 12h8M4 18h6M17.5 12.5v8M13.5 16.5h8');
export const LinkOffIcon = line(
	'M10 6.5l1.6-1.6a5 5 0 0 1 7.2 7.2L17.2 13.7M13.7 17.2l-1.6 1.6a5 5 0 0 1-7.2-7.2L6.5 10M3.5 3.5l17 17',
);

// Things
export const PlayIcon = solid(
	'M6 5.3c0-2 1.8-3 3.5-2l10 6.3c1.9 1.2 1.9 3.6 0 4.8l-10 6.3c-1.7 1-3.5 0-3.5-2Z',
);
export const PauseIcon = solid(`${post(7.5, 5.5, 13, 2.5)}${post(16.5, 5.5, 13, 2.5)}`);
export const ChatIcon = solid(
	'M12 2.5c5.8 0 10 3.9 10 9s-4.2 9-10 9c-1.3 0-2.5-.2-3.7-.6l-4.4 1.7c-.8.3-1.5-.4-1.2-1.2l1-3.7A8.5 8.5 0 0 1 2 11.5c0-5.1 4.2-9 10-9Z',
);
export const BellIcon = solid(
	'M12 2a7 7 0 0 1 7 7c0 3.2.8 4.7 1.9 6.1.9 1.2.2 2.9-1.4 2.9h-15c-1.6 0-2.3-1.7-1.4-2.9C4.2 13.7 5 12.2 5 9a7 7 0 0 1 7-7ZM9 19.7h6a3 3 0 0 1-6 0Z',
);
export const BellOffIcon = solid(
	'M12 2a7 7 0 0 1 7 7c0 2.7.6 4.2 1.4 5.5L8.7 2.8A7 7 0 0 1 12 2ZM5.5 6.7 16.8 18H4.5c-1.6 0-2.3-1.7-1.4-2.9C4.2 13.7 5 12.2 5 9c0-.8.2-1.6.5-2.3ZM9 19.7h6a3 3 0 0 1-6 0Z',
	'M3 3l18 18',
	2.2,
);
const CALENDAR =
	'M7 2a1.2 1.2 0 0 1 1.2 1.2V4h7.6v-.8a1.2 1.2 0 0 1 2.4 0v.9C20.5 4.4 22 6 22 8.5V17q0 5-5 5H7q-5 0-5-5V8.5C2 6 3.5 4.4 5.8 4.1v-.9A1.2 1.2 0 0 1 7 2Z';
export const CalendarIcon = solid(
	`${CALENDAR}M4.4 10v7q0 2.6 2.6 2.6h10q2.6 0 2.6-2.6v-7ZM7 12.5h4v4H7Z`,
);
export const CalendarPlusIcon = solid(
	`${CALENDAR}M10.9 10.5v2.6H8.3a1.1 1.1 0 0 0 0 2.2h2.6v2.6a1.1 1.1 0 0 0 2.2 0v-2.6h2.6a1.1 1.1 0 0 0 0-2.2h-2.6v-2.6a1.1 1.1 0 0 0-2.2 0Z`,
);
export const CalendarOffIcon = solid(
	`${CALENDAR}M8.2 10.3a1.1 1.1 0 0 0 0 1.6l2.2 2.2-2.2 2.2a1.1 1.1 0 0 0 1.6 1.6l2.2-2.2 2.2 2.2a1.1 1.1 0 0 0 1.6-1.6l-2.2-2.2 2.2-2.2a1.1 1.1 0 0 0-1.6-1.6L12 12.5l-2.2-2.2a1.1 1.1 0 0 0-1.6 0Z`,
);
export const ClockIcon = solid(
	`${DISC}M12 5.7a1.2 1.2 0 0 0-1.2 1.2V12c0 .4.2.8.5 1l3.2 2.5a1.2 1.2 0 0 0 1.5-1.9l-2.8-2.2V6.9A1.2 1.2 0 0 0 12 5.7Z`,
);
export const AlertIcon = solid(`${DISC}${post(12, 7.2, 5.3, 1.3)}${dot(12, 16.8, 1.45)}`);
export const InfoIcon = solid(`${DISC}${dot(12, 7.3, 1.45)}${post(12, 11.5, 5.3, 1.3)}`);
export const DoneIcon = solid(
	`${DISC}M7.2 11.7a1.2 1.2 0 0 0 0 1.7l2.7 2.7a1.2 1.2 0 0 0 1.8-.1l5.2-6.3a1.2 1.2 0 0 0-1.9-1.5l-4.3 5.3-1.8-1.8a1.2 1.2 0 0 0-1.7 0Z`,
);
export const CopyIcon = solid(
	'M11.5 7.5h6.5q4 0 4 4V18q0 4-4 4h-6.5q-4 0-4-4v-6.5q0-4 4-4Z',
	'M4 15.2Q3.2 14.5 3.2 13V6.2q0-3 3-3H13q1.5 0 2.2.8',
);
export const TrashIcon = solid(
	`M4.6 8.2h14.8l-.9 10.1Q18.2 22 14.5 22h-5q-3.7 0-4-3.7ZM8.9 11.8l.4 6a1 1 0 0 0 2-.1l-.4-6a1 1 0 0 0-2 .1ZM13.1 11.7l-.4 6a1 1 0 0 0 2 .1l.4-6a1 1 0 0 0-2-.1Z`,
	'M3.5 5.5h17M9 5l.6-1.6q.3-.9 1.2-.9h2.4q.9 0 1.2.9L15 5',
);
export const PencilIcon = solid(
	'M14.3 4.7a3.3 3.3 0 0 1 4.7 4.7l-1.2 1.2-4.7-4.7ZM11.7 7.3l4.7 4.7-8.3 8.3q-.6.6-1.5.8l-3.3.7c-.7.1-1.2-.4-1.1-1.1l.7-3.3q.2-.9.8-1.5Z',
);
export const EyeIcon = solid(
	`M12 4.5c4.8 0 8.3 3 10 6.2q.7 1.3 0 2.6c-1.7 3.2-5.2 6.2-10 6.2s-8.3-3-10-6.2q-.7-1.3 0-2.6c1.7-3.2 5.2-6.2 10-6.2Z${dot(12, 12, 4)}${dot(12, 12, 2)}`,
);
export const EyeOffIcon = solid(
	'M9.2 4.9c.9-.3 1.8-.4 2.8-.4 4.8 0 8.3 3 10 6.2q.7 1.3 0 2.6a13 13 0 0 1-2.4 3.1ZM5.6 6.9 17 18.3c-1.5.8-3.2 1.2-5 1.2-4.8 0-8.3-3-10-6.2q-.7-1.3 0-2.6a13 13 0 0 1 3.6-3.8Z',
	'M4 3.5 20.5 20',
	2,
);
export const CrownIcon = solid(
	'M12 3.5c.6 0 1 .3 1.3.8l3.2 5 3.6-2.6c1-.7 2.2.1 2 1.3l-1.6 8.5Q20 19 17.5 19h-11Q4 19 3.5 16.5L1.9 8c-.2-1.2 1-2 2-1.3l3.6 2.6 3.2-5c.3-.5.7-.8 1.3-.8Z',
);
export const KeyIcon = solid(
	`M15.5 2a6.5 6.5 0 1 1-2 12.7L11.7 16.5H9.5v2.2H7.3V21q-.2 1-1.2 1H3q-1 0-1-1v-3q0-.8.6-1.4l6.7-6.7A6.5 6.5 0 0 1 15.5 2Z${dot(16.7, 7.3, 1.7)}`,
);
const HEAD = dot(9.5, 7.3, 5);
const SHOULDERS = 'M9.5 13.8c4.7 0 8 2.4 8 5.5 0 3.6-16 3.6-16 0 0-3.1 3.3-5.5 8-5.5Z';
export const PeopleIcon = solid(
	`${HEAD}${SHOULDERS}`,
	'M17 3.7a4 4 0 0 1 0 7.2M19.5 14.7q2.5 1.3 2.5 4',
);
export const InviteIcon = solid(`${HEAD}${SHOULDERS}`, 'M19 5.5v6.5M15.8 8.7h6.5');
export const RemovePersonIcon = solid(`${HEAD}${SHOULDERS}`, 'M16.7 6.5l5 5M21.7 6.5l-5 5');
export const PersonIcon = solid(
	`${dot(12, 7.3, 5)}M12 13.8c4.9 0 8.5 2.4 8.5 5.5 0 3.6-17 3.6-17 0 0-3.1 3.6-5.5 8.5-5.5Z`,
);
export const ReceiptIcon = solid(
	`M4 5q0-3 3-3h10q3 0 3 3v15.3c0 1.2-1 1.7-1.9 1l-1.3-1-1.7 1.3q-.7.5-1.4 0L12 20.3l-1.7 1.3q-.7.5-1.4 0l-1.7-1.3-1.3 1c-.9.7-1.9.2-1.9-1Z${bar(8.5, 8, 7)}${bar(8.5, 12.5, 4)}`,
);
export const CashIcon = solid(
	`M5.5 5h13Q22 5 22 8.5v7q0 3.5-3.5 3.5h-13Q2 19 2 15.5v-7Q2 5 5.5 5Z${dot(12, 12, 3.2)}${dot(5.8, 12, 1.2)}${dot(18.2, 12, 1.2)}`,
);
export const BasketIcon = solid(
	`M3.5 9.5h17c1.2 0 1.9.9 1.6 2l-1.9 7.3Q19.4 22 16.2 22H7.8q-3.2 0-4-3.2L1.9 11.5c-.3-1.1.4-2 1.6-2Z${post(8.5, 13.5, 4)}${post(12, 13.5, 4)}${post(15.5, 13.5, 4)}`,
	'M6.7 9.5 10 3M17.3 9.5 14 3',
);
export const HandIcon = solid(
	'M11.7 1.5c1 0 1.7.7 1.7 1.7v7.3h.8V4.7a1.6 1.6 0 0 1 3.2 0v7.3h.8V8a1.5 1.5 0 0 1 3 0v7.2c0 4.3-3 7.3-7.3 7.3-3.3 0-5.3-1.3-6.9-3.9L3.6 13c-.6-1-.2-2 .6-2.5s1.9-.2 2.5.6l1.5 2V5a1.6 1.6 0 0 1 3.2 0Z',
);
export const PinIcon = solid(
	'M8.5 2h7c1.6 0 2.1 1.6 1 2.5l-.9.8.6 5.2 2.5 2.6c1.2 1.2.6 2.9-1 2.9H6.3c-1.6 0-2.2-1.7-1-2.9l2.5-2.6.6-5.2-.9-.8C6.4 3.6 6.9 2 8.5 2Z',
	'M12 16v6',
);
export const UnpinIcon = solid(
	'M8.5 2h7c1.6 0 2.1 1.6 1 2.5l-.9.8.6 5.2 2.5 2.6q.6.6.6 1.3L7.2 2.3Q7.7 2 8.5 2ZM7.8 8.5 15.3 16H6.3c-1.6 0-2.2-1.7-1-2.9l2.3-2.4Z',
	'M12 17v5M3 3l18 18',
	2.2,
);
const PICTURE = `M7 3h10q5 0 5 5v8q0 5-5 5H7q-5 0-5-5V8q0-5 5-5Z`;
export const PhotoIcon = solid(
	`${PICTURE}${dot(8, 8.5, 1.9)}M4.5 16.5q0 2 2.5 2h10q2.5 0 2.5-2v-1l-3.4-3.4q-1.1-1-2.2 0L10 16l-1.3-1.3q-1-1-2.1 0Z`,
);
export const PhotoOffIcon = solid(
	`${PICTURE}M8.2 8.2a1.2 1.2 0 0 0 0 1.7l2.1 2.1-2.1 2.1a1.2 1.2 0 0 0 1.7 1.7l2.1-2.1 2.1 2.1a1.2 1.2 0 0 0 1.7-1.7L13.7 12l2.1-2.1a1.2 1.2 0 0 0-1.7-1.7L12 10.3 9.9 8.2a1.2 1.2 0 0 0-1.7 0Z`,
);
export const MailIcon = solid(
	'M6 4h12q3 0 3.8 2.5L13 12q-1 .6-2 0L2.2 6.5Q3 4 6 4ZM2 9l8 5q2 1.2 4 0l8-5v7q0 4-4 4H6q-4 0-4-4Z',
);
export const PhoneIcon = solid(
	`M9 1.5h6q4 0 4 4v13q0 4-4 4H9q-4 0-4-4v-13q0-4 4-4Z${bar(10.5, 18.7, 3)}`,
);
export const ScreenIcon = solid(`M6 3h12q4 0 4 4v7q0 4-4 4H6q-4 0-4-4V7q0-4 4-4Z`, 'M8 21h8');
export const RobotIcon = solid(
	`M7 7h10q4.5 0 4.5 4.5v5Q21.5 21 17 21H7q-4.5 0-4.5-4.5v-5Q2.5 7 7 7Z${dot(8.5, 14, 1.6)}${dot(15.5, 14, 1.6)}`,
	'M12 7V3',
);
export const SendIcon = solid('M20.8 4.6 4.2 10.2q-1.6.6 0 1.4l5.6 2.6 2.6 5.6q.8 1.6 1.4 0Z');
export const ArrowDownIcon = line('M12 4v15.5M5.5 13.5 12 20l6.5-6.5');
