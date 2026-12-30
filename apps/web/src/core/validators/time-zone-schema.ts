import { z } from 'zod';
import { isTimeZone } from '@/core/validators/time-zone';

export const timeZoneSchema = z.string().refine(isTimeZone);
