import * as Haptics from 'expo-haptics';

/** A phone without a vibration motor must not turn feedback into an error. */
const quiet = (feedback: Promise<void>) => void feedback.catch(() => {});

/** A choice changed. */
export const tapFeedback = () => quiet(Haptics.selectionAsync());
/** The server has stored what the person did. */
export const successFeedback = () =>
	quiet(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
export const errorFeedback = () =>
	quiet(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error));
