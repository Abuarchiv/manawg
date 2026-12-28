import { useQuery } from '@tanstack/react-query';
import { api } from '~/lib/api';

/** The name given at sign-up, to fill in "your name in the flat". */
export function useAccountName(enabled = true): string {
	const { data } = useQuery({
		queryKey: ['account-name'],
		queryFn: () => api<{ name: string | null }>('/api/auth/identities'),
		enabled,
	});
	return data?.name ?? '';
}
