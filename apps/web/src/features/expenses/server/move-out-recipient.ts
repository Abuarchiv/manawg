import 'server-only';
import { loadConfirmedEmails } from '@/core/auth/auth-user-emails';
import { isRecipientAllowed } from '@/core/mail/availability';

/**
 * The address a move-out mail would go to: the confirmed account address, and only when the
 * instance's mail allowlist lets the app mail it. `null` when the mail would be skipped (no
 * confirmed address, address not allowed, account lookup unresolved). Shared by the sender and
 * the move-out dialog hint, so the dialog promises the mail only when it will be attempted.
 */
export async function resolveMoveOutRecipient(authUserId: string): Promise<string | null> {
	const { emails } = await loadConfirmedEmails([authUserId]);
	const to = emails.get(authUserId);
	return to && isRecipientAllowed(to) ? to : null;
}
