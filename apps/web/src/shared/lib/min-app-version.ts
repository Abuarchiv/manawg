/**
 * Oldest native app version this server still serves; `/api/health` reports it and an older app asks
 * for an update. Raise it before an API change that breaks installed apps, and only once a newer
 * app can be installed.
 */
export const MIN_APP_VERSION = '1.2.0';

/**
 * Newest Android app people can download; an older one shows a row that leads there. Raise it only
 * after the file is published.
 */
export const LATEST_ANDROID_VERSION = '1.2.0';
