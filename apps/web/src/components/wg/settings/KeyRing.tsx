import type { CSSProperties } from 'react';
import { ThingPhoto } from '@/components/ui/thing';
import { memberTint } from '@/components/wg/MemberAvatar';
import { initials } from '@/shared/lib/initials';
import styles from './key-ring.module.css';

/** The keys to the flat with your letter on the tag, in the colour everyone else sees for you. */
export function KeyRing({ name, tucked }: { name: string; tucked: boolean }) {
	const tint = memberTint(name);
	const letter = initials(name, 1);
	return (
		<div
			aria-hidden
			className={styles.ring}
			data-tucked={tucked || undefined}
			style={{ '--face': tint.backgroundColor, '--ink': tint.color } as CSSProperties}
		>
			<ThingPhoto thing="keys" box={151} className={`thing-shadow ${styles.keys}`} />
			<div className={styles.hanging}>
				<i className={styles.hoop} />
				<div className={styles.tag}>
					<i className={styles.eyelet} />
					<span key={letter} className={styles.letter}>
						{letter}
					</span>
				</div>
				<i className={`${styles.hoop} ${styles.front}`} />
			</div>
		</div>
	);
}
