export const APP_CONFIG = {
  PROGRAM_DAYS: 45,
  TOTAL_PROBLEMS: 3977,
  XP_MAP: { Easy: 15, Medium: 30, Hard: 50 } as Record<string, number>,
  DEFAULT_SETTINGS: { decayDays: 7, dailyTarget: 5 },
  DEFAULT_DIFFICULTY: 'Medium' as const,
  MAX_PAGE_SIZE: 5000,
} as const;
