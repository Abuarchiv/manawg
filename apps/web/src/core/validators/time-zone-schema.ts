import { z } from 'zod';
import { isTimeZone, storedTimeZone } from '@/core/validators/time-zone';

export const timeZoneSchema = z.string().refine(isTimeZone).transform(storedTimeZone);
