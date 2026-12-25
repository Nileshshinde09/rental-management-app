import { z } from 'zod';

export const exchangeCodeSchema = z.object({ code: z.string().min(20).max(200) });
export type ExchangeCodeDto = z.output<typeof exchangeCodeSchema>;