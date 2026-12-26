// A plain module: the loading skeleton uses these, and a server component that imports from a
// client module ships that module to the browser.

/** Three across a phone; large text takes one away before a name breaks. */
export const ITEM_GRID =
	'grid grid-cols-[repeat(auto-fill,minmax(max(5.5rem,calc((100%-1rem)/3)),1fr))] gap-x-2 gap-y-3';
/** Optical size of the photo in it. */
export const ITEM_BOX = 96;
export const ITEM_PHOTO = 'aspect-square w-full rounded-2xl';
