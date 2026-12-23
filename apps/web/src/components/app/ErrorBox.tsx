import type { ReactNode } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertIcon } from '@/components/ui/icons';

export function ErrorBox({ children, id }: { children: ReactNode; id?: string }) {
	return (
		<Alert role="alert" id={id} className="rounded-2xl bg-rose text-body font-medium">
			<AlertIcon className="size-5 text-destructive-text" aria-hidden />
			<AlertDescription className="text-body text-pretty hyphens-manual text-current">
				{children}
			</AlertDescription>
		</Alert>
	);
}
