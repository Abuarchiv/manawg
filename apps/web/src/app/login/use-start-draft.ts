'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useSuggestedCurrency } from '@/components/wg/CurrencyRow';
import { readDraft, removeDraft, writeDraft } from '@/core/offline/drafts';
import { isSupportedCurrency } from '@/core/validators/currencies';
import {
	CREATED_PARAM,
	getLoginIntentFromSearch,
	START_DRAFT_KEY,
	type StartDraft,
	type StartStep,
} from './start-flow';

/**
 * Step and form inputs of the start flow, restored once from the saved draft
 * (or the URL intent) on mount. `interactive` turns true after that restore.
 */
export function useStartDraft() {
	const searchParams = useSearchParams();
	const [step, setStep] = useState<StartStep>('choose');
	const [wgName, setWgName] = useState('');
	const [creatorName, setCreatorName] = useState('');
	const [inviteLink, setInviteLink] = useState('');
	/** Null until the person chooses; the suggestion never overwrites a choice. */
	const [pickedCurrency, setPickedCurrency] = useState<string | null>(null);
	const suggestedCurrency = useSuggestedCurrency();
	const [interactive, setInteractive] = useState(false);

	// biome-ignore lint/correctness/useExhaustiveDependencies: mount-only initializer that reads the saved draft and initial URL params once; adding searchParams would re-run on navigation and clobber in-progress step/draft state.
	useEffect(() => {
		const initialSearch =
			typeof window === 'undefined' ? searchParams.toString() : window.location.search;
		const initialParams = new URLSearchParams(initialSearch);
		const intent = getLoginIntentFromSearch(initialSearch);
		const draft = readDraft<StartDraft>(START_DRAFT_KEY);
		if (draft?.wgName) setWgName(draft.wgName);
		if (draft?.creatorName) setCreatorName(draft.creatorName);
		if (isSupportedCurrency(draft?.currency)) setPickedCurrency(draft.currency);
		// The create form is not reopened from a draft: the typed values stay, but a bare /login
		// opens the choose step (the create link carries its own step in the URL).
		if (intent.create || initialParams.get('action') === 'create') setStep('create');
		// A reload on the invite step keeps it; LoginClient restores the WG from the account's list.
		else if (initialParams.get(CREATED_PARAM)) setStep('invite');
		setInteractive(true);
	}, []);

	function resetDraft(intent: { create: boolean }): void {
		removeDraft(START_DRAFT_KEY);
		setStep(intent.create ? 'create' : 'choose');
		setWgName('');
		setCreatorName('');
		setInviteLink('');
		setPickedCurrency(null);
	}

	return {
		step,
		setStep,
		wgName,
		setWgName,
		creatorName,
		setCreatorName,
		inviteLink,
		setInviteLink,
		currency: pickedCurrency ?? suggestedCurrency,
		pickedCurrency,
		setPickedCurrency,
		interactive,
		resetDraft,
	};
}

/**
 * Persists the in-progress inputs under START_DRAFT_KEY and drops the draft
 * once the WG exists. Separate from useStartDraft so the draft is written
 * after the account-WG effects have run.
 */
export function useSaveStartDraft({
	interactive,
	step,
	wgName,
	creatorName,
	pickedCurrency,
}: {
	interactive: boolean;
	step: StartStep;
	wgName: string;
	creatorName: string;
	pickedCurrency: string | null;
}): void {
	useEffect(() => {
		if (!interactive) return;
		if (step === 'invite') {
			removeDraft(START_DRAFT_KEY);
			return;
		}
		const draft: StartDraft = {
			wgName,
			creatorName,
			...(pickedCurrency ? { currency: pickedCurrency } : {}),
		};
		const hasDraft =
			pickedCurrency !== null || [wgName, creatorName].some((value) => value.trim().length > 0);
		if (hasDraft) writeDraft(START_DRAFT_KEY, draft);
		else removeDraft(START_DRAFT_KEY);
	}, [creatorName, interactive, pickedCurrency, step, wgName]);
}
