'use client';

import { Check, CircleAlert, Clock } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { cn } from '@/shared/lib/cn';

export type ActionNoticeTone = 'error' | 'warning' | 'success';

export interface ActionNotice {
	message: string;
	tone: ActionNoticeTone;
}

const TONES = {
	success: { ground: 'bg-leaf', icon: Check },
	warning: { ground: 'bg-lemon', icon: Clock },
	error: { ground: 'bg-rose', icon: CircleAlert },
} as const;

export function ActionNoticeBanner({ notice }: { notice: ActionNotice }) {
	const { ground, icon: Icon } = TONES[notice.tone];
	return (
		<Alert
			role={notice.tone === 'error' ? 'alert' : 'status'}
			aria-live={notice.tone === 'error' ? undefined : 'polite'}
			className={cn('rounded-2xl font-medium', ground)}
		>
			<Icon className="size-5" aria-hidden />
			<AlertDescription className="text-body text-pretty text-current">
				{notice.message}
			</AlertDescription>
		</Alert>
	);
}
