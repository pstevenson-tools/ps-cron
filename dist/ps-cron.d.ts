export type CronField = { text: string; any: boolean; star: boolean; values: number[]; special: { last?: boolean; work?: boolean; near?: number; day?: number; nth?: number }[] };
export type Cron = { minute: CronField; hour: CronField; day: CronField; month: CronField; week: CronField; /** uses L, W or #, which not every server knows */ special: boolean };
/** Throws an Error with a plain message and `field`, 0 to 4, or -1 when it's the whole thing */
export function readCron(text: string, options?: { sundayIsOne?: boolean }): Cron;
export function sayCron(cron: Cron): string;
export function nextRuns(cron: Cron, options?: { count?: number; from?: Date; zone?: string }): Date[];
