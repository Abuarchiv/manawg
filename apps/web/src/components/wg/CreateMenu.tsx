'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { PlusIcon } from '@/components/ui/icons';
import { ThingPhoto } from '@/components/ui/thing';
import { ThumbAction } from '@/components/wg/ThumbAction';
import type { Thing } from '@/shared/things';

export interface CreateChoice {
	thing: Thing;
	label: string;
	/** Another page's form, or `onSelect` for one of this page. */
	href?: string;
	onSelect?: () => void;
}

/** The round button of a page that can create several things: a tap asks which one. */
export function CreateMenu({
	label,
	choices,
	children,
}: {
	label: string;
	choices: readonly CreateChoice[];
	/** Sign on the button, e.g. that a draft waits. */
	children?: ReactNode;
}) {
	return (
		<ThumbAction>
			<DropdownMenu>
				<DropdownMenuTrigger render={<Button type="button" />}>
					<PlusIcon aria-hidden />
					{label}
					{children}
				</DropdownMenuTrigger>
				<DropdownMenuContent
					side="top"
					align="end"
					sideOffset={12}
					backdrop
					className="w-64 max-w-[calc(100vw-1.5rem)] rounded-3xl p-2"
				>
					{choices.map(({ thing, label: choice, href, onSelect }) => (
						<DropdownMenuItem
							key={choice}
							className="min-h-13! gap-4 rounded-2xl px-3 text-body font-semibold"
							// Without the click event: a form would take it for its first argument.
							onClick={onSelect && (() => onSelect())}
							{...(href ? { render: <Link href={href} /> } : {})}
						>
							<span aria-hidden className="flex size-11 items-center justify-center">
								<ThingPhoto thing={thing} box={44} />
							</span>
							{choice}
						</DropdownMenuItem>
					))}
				</DropdownMenuContent>
			</DropdownMenu>
		</ThumbAction>
	);
}
