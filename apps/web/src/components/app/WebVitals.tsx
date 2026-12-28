'use client';

import { useReportWebVitals } from 'next/web-vitals';
import { recordWebVital } from '@/shared/lib/analytics';

/** Collects the Core Web Vitals of this page load; analytics sends them when the page is hidden. */
export function WebVitals() {
	useReportWebVitals(recordWebVital);
	return null;
}
