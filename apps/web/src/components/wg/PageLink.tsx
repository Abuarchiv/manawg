import Link from 'next/link';
import type { ComponentProps, MouseEvent } from 'react';

/** A page of the settings is only a hash, and `useSettingsTab` learns about it from this event. */
function openHash(event: MouseEvent<HTMLAnchorElement>): void {
	if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
		return;
	event.preventDefault();
	// Through Next's pushState: an entry the browser adds by itself lacks the router's state, and
	// going back to it from an overlay reloads the whole page.
	window.history.pushState(null, '', event.currentTarget.hash);
	window.dispatchEvent(new HashChangeEvent('hashchange'));
}

/** Link to another page, or to a page of the settings (`#access`). */
export function PageLink({
	href,
	...props
}: Omit<ComponentProps<'a'>, 'href' | 'onMouseEnter' | 'onTouchStart' | 'onClick'> & {
	href: string;
}) {
	return href.startsWith('#') ? (
		<a href={href} onClick={openHash} {...props} />
	) : (
		<Link href={href} {...props} />
	);
}
