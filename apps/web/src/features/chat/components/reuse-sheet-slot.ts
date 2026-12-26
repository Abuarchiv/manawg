import { type ComponentType, createContext } from 'react';

export interface ReuseSheetProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	text: string;
	finalFocus: () => HTMLElement | boolean;
}

/** The sheet behind "use for", handed in by the app layer: it belongs to another feature. */
export const ReuseSheetSlot = createContext<ComponentType<ReuseSheetProps> | null>(null);
