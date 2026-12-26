import { useRef } from 'react';
import type { TextInputInstance, TextInputProps } from 'react-native';

/** Links two fields: the return key of the `previous` one moves to the one with the `ref`. */
export function useNextField() {
	const ref = useRef<TextInputInstance>(null);
	const previous: TextInputProps = {
		returnKeyType: 'next',
		submitBehavior: 'submit',
		onSubmitEditing: () => ref.current?.focus(),
	};
	return { ref, previous };
}
