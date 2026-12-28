import { httpIntegration } from '@sentry/nextjs';
import { initializeSentry } from './src/core/infra/sentry';
import { tracingOptions } from './src/core/infra/sentry-tracing';

// Same options @sentry/nextjs uses for its own Http integration, minus request sessions:
// release health is not collected, and on serverless functions the session flush is cut off.
// Next.js opens the span of each request itself, so the Http integration must not open a second.
initializeSentry(
	[httpIntegration({ disableIncomingRequestSpans: true, sessions: false })],
	tracingOptions,
);
