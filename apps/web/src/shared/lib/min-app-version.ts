/**
 * Oldest native app version this server still serves; `/api/health` reports it and an older app asks
 * for an update. Raise it before an API change that breaks installed apps, and only once a newer
 * app can be installed.
 */
export const MIN_APP_VERSION = '1.0.0';
