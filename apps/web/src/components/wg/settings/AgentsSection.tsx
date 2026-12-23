'use client';

import { Bot, Copy } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { useToast } from '@/components/ui/Toast';
import { Group, Row, RowIcon } from '@/components/wg/settings/rows';
import { useCachedFetch } from '@/core/hooks/use-cached-fetch';
import { apiFetch } from '@/core/infra/api-client';
import { copyText } from '@/core/utils/clipboard';
import { dateTimeFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';

/** Public URL of the instance's MCP server; without it the instance offers no agent access. */
const MCP_URL = process.env.NEXT_PUBLIC_MCP_URL?.trim() || null;

interface ConnectedAgent {
	clientId: string;
	name: string | null;
	grantedAt: string;
}

function grantedDate(grantedAt: string, locale: Locale): string {
	return dateTimeFormat(locale, {
		day: 'numeric',
		month: 'short',
		year: 'numeric',
		timeZone: 'Europe/Berlin',
	}).format(new Date(grantedAt));
}

/** AI assistants: the MCP address to add in an agent, and the agents connected to this account. */
export function AgentsSection({ memberId }: { memberId: string }) {
	if (!MCP_URL) return null;
	return <ConnectedAgents mcpUrl={MCP_URL} memberId={memberId} />;
}

function ConnectedAgents({ mcpUrl, memberId }: { mcpUrl: string; memberId: string }) {
	const t = useTranslations('settings.agents');
	const locale = useLocale();
	const toast = useToast();
	const {
		data,
		error: loadError,
		refresh,
	} = useCachedFetch<{ agents: ConnectedAgent[] }>('/api/auth/agent-grants', { memberId });
	const [revokingId, setRevokingId] = useState<string | null>(null);
	const busyRef = useRef(false);

	async function copy(): Promise<void> {
		if (await copyText(mcpUrl)) toast.success(t('copied'));
		else toast.error(t('copyFailed'));
	}

	async function disconnect(agent: ConnectedAgent, name: string): Promise<void> {
		if (busyRef.current) return;
		busyRef.current = true;
		setRevokingId(agent.clientId);
		try {
			const res = await apiFetch<{ ok: true }>('/api/auth/agent-grants/revoke', {
				method: 'POST',
				body: JSON.stringify({ clientId: agent.clientId }),
			});
			if (!res.ok) {
				toast.error(t('disconnectFailed'));
				return;
			}
			toast.success(t('disconnected', { name }));
			void refresh({ afterMutation: true });
		} finally {
			busyRef.current = false;
			setRevokingId(null);
		}
	}

	const agents = data?.agents ?? [];

	return (
		<Group id="agents" title={t('title')} hint={t('hint')}>
			<button
				type="button"
				aria-label={t('copyAria')}
				onClick={() => void copy()}
				className="flex min-h-15 items-center gap-3 rounded-3xl bg-secondary py-2.5 pr-3 pl-5 text-left outline-none transition-transform duration-150 focus-visible:ring-3 focus-visible:ring-ring motion-safe:active:scale-[0.98]"
			>
				<span className="min-w-0 flex-1">
					<span className="block text-xs text-muted-foreground">{t('addressLabel')}</span>
					<span className="block font-mono text-sm break-all">{mcpUrl}</span>
				</span>
				<span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-background">
					<Copy className="size-5" aria-hidden />
				</span>
			</button>
			<p className="text-meta text-muted-foreground">{t('howTo')}</p>
			{loadError && (
				<Alert variant="destructive">
					<AlertDescription>{t('loadFailed')}</AlertDescription>
				</Alert>
			)}
			{agents.length > 0 && (
				<ul aria-label={t('listLabel')}>
					{agents.map((agent) => {
						const name = agent.name ?? t('unnamed');
						return (
							<li key={agent.clientId}>
								<Row
									lead={
										<RowIcon>
											<Bot />
										</RowIcon>
									}
									label={name}
									detail={t('connectedAt', { date: grantedDate(agent.grantedAt, locale) })}
								>
									<Button
										type="button"
										variant="secondary"
										size="sm"
										className="ml-auto shrink-0"
										disabled={revokingId !== null}
										aria-label={t('disconnectAria', { name })}
										onClick={() => void disconnect(agent, name)}
									>
										{revokingId === agent.clientId && <Spinner aria-hidden />}
										{t('disconnect')}
									</Button>
								</Row>
							</li>
						);
					})}
				</ul>
			)}
		</Group>
	);
}
