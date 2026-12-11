export interface TimeParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  done: boolean;
}

/** Whole days/hours/minutes/seconds left until target; all zero and done once reached. */
export function getTimeParts(target: Date, now: Date): TimeParts {
  const diff = Math.max(0, target.getTime() - now.getTime());
  const total = Math.floor(diff / 1000);
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
    done: diff === 0,
  };
}

/** Next December 24th at 20:00 local time (this year's, or next year's once it has passed). */
export function nextChristmasEve(now: Date): Date {
  const thisYear = new Date(now.getFullYear(), 11, 24, 20, 0, 0);
  return now < thisYear ? thisYear : new Date(now.getFullYear() + 1, 11, 24, 20, 0, 0);
}
