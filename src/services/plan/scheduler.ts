import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';

dayjs.extend(utc);
dayjs.extend(timezone);

export interface DurationInput {
  value: number;
  unit: 'days' | 'weeks' | 'months' | 'years';
}

export interface CalendarDay {
  date: string; // YYYY-MM-DD
  dayNumber: number;
  weekNumber: number;
  month: number;
  weekInMonth: number;
  dayKey: string; // week-X-day-Y
  isBufferDay: boolean;
}

export interface ScheduleOptions {
  startDate: string | Date;
  totalDays: number;
  daysPerWeek: number;
  timezone?: string;
  addBufferDays?: boolean;
  bufferFrequency?: number; // Add buffer day every N weeks
}

export interface SectionTypeRotation {
  types: string[];
  weights: Record<string, number>;
  recapFrequency?: number; // Insert recap every N days
  flashcardFrequency?: number; // Insert flashcards every N days
}

export interface AssessmentSchedule {
  frequency: 'daily' | 'weekly' | 'biweekly' | 'end-of-module';
  types?: ('MCQ' | 'Coding' | 'Mixed')[];
  onDays?: number[]; // Day numbers within week [1-7]
}

/**
 * Normalize duration to total days
 */
export function normalizeDuration(duration: DurationInput): number {
  const { value, unit } = duration;

  switch (unit) {
    case 'days':
      return value;
    case 'weeks':
      return value * 7;
    case 'months':
      return value * 30; // Approximate
    case 'years':
      return value * 365;
    default:
      return value;
  }
}

/**
 * Build a calendar with study days based on schedule
 * Skips non-study days and adds buffer days
 */
export function buildCalendar(options: ScheduleOptions): CalendarDay[] {
  const {
    startDate,
    totalDays,
    daysPerWeek,
    timezone = 'UTC',
    addBufferDays = true,
    bufferFrequency = 4, // Buffer day every 4 weeks by default
  } = options;

  const calendar: CalendarDay[] = [];
  let currentDate = dayjs(startDate).tz(timezone);
  let dayCounter = 0;
  let weekNumber = 1;
  let monthNumber = 1;
  let weekInMonth = 1;
  let daysInCurrentWeek = 0;
  let weeksCompleted = 0;

  while (dayCounter < totalDays) {
    const dayOfWeek = currentDate.day(); // 0 = Sunday, 6 = Saturday

    // Check if this is a study day
    const isStudyDay = shouldStudyOnDay(dayOfWeek, daysPerWeek);

    if (isStudyDay) {
      daysInCurrentWeek++;
      dayCounter++;

      // Check if buffer day should be inserted
      const isBufferDay = addBufferDays &&
        weeksCompleted > 0 &&
        weeksCompleted % bufferFrequency === 0 &&
        daysInCurrentWeek === 1;

      calendar.push({
        date: currentDate.format('YYYY-MM-DD'),
        dayNumber: daysInCurrentWeek,
        weekNumber,
        month: monthNumber,
        weekInMonth,
        dayKey: `week-${weekNumber}-day-${daysInCurrentWeek}`,
        isBufferDay,
      });

      // Check if week is complete
      if (daysInCurrentWeek >= daysPerWeek) {
        weekNumber++;
        daysInCurrentWeek = 0;
        weeksCompleted++;

        // Check if month boundary crossed (every ~4 weeks)
        if (weekNumber % 4 === 1 && weekNumber > 1) {
          monthNumber++;
          weekInMonth = 1;
        } else {
          weekInMonth++;
        }
      }
    }

    currentDate = currentDate.add(1, 'day');
  }

  return calendar;
}

/**
 * Determine if study should happen on this day of week
 */
function shouldStudyOnDay(dayOfWeek: number, daysPerWeek: number): boolean {
  if (daysPerWeek === 7) return true;

  // For 5-day week, skip weekends
  if (daysPerWeek === 5) {
    return dayOfWeek !== 0 && dayOfWeek !== 6; // Not Sunday or Saturday
  }

  // For other schedules, study on consecutive days starting Monday
  if (daysPerWeek === 6) {
    return dayOfWeek !== 0; // Not Sunday
  }

  // For fewer days, use weekdays first
  const weekdayMap = [1, 2, 3, 4, 5, 6]; // Mon-Sat
  return dayOfWeek > 0 && weekdayMap.slice(0, daysPerWeek).includes(dayOfWeek);
}

/**
 * Attach dates to a plan tree structure
 */
export function attachDates<T extends { weeks: any[] }>(
  planTree: T,
  calendar: CalendarDay[]
): T {
  const updatedWeeks = planTree.weeks.map((week: any) => {
    const weekDays = calendar.filter((day) => day.weekNumber === week.weekNumber);

    if (weekDays.length === 0) return week;

    const startDate = weekDays[0].date;
    const endDate = weekDays[weekDays.length - 1].date;

    const updatedDays = week.days?.map((day: any, index: number) => {
      const calendarDay = weekDays[index];
      if (!calendarDay) return day;

      return {
        ...day,
        date: calendarDay.date,
        month: calendarDay.month,
        week: calendarDay.weekNumber,
        weekInMonth: calendarDay.weekInMonth,
        dayKey: calendarDay.dayKey,
        isBufferDay: calendarDay.isBufferDay,
      };
    });

    return {
      ...week,
      startDate,
      endDate,
      month: weekDays[0].month,
      weekInMonth: weekDays[0].weekInMonth,
      days: updatedDays,
    };
  });

  return {
    ...planTree,
    weeks: updatedWeeks,
    startDate: calendar[0]?.date,
    endDate: calendar[calendar.length - 1]?.date,
  };
}

/**
 * Rotate section types to avoid repetition
 * Uses weighted round-robin to ensure variety
 */
export function rotateSectionTypes(
  totalDays: number,
  rotation: SectionTypeRotation
): string[][] {
  const { types, recapFrequency = 3, flashcardFrequency = 2 } = rotation;

  const dailySections: string[][] = [];
  const typePool = types.filter((t) => t !== 'recap' && t !== 'flashcards');
  let typeIndex = 0;

  for (let day = 1; day <= totalDays; day++) {
    const sections: string[] = [];

    // Add primary sections (2-4 per day)
    const sectionsPerDay = 3;
    for (let i = 0; i < sectionsPerDay; i++) {
      const type = typePool[typeIndex % typePool.length];
      sections.push(type);
      typeIndex++;
    }

    // Insert recap every N days
    if (recapFrequency && day % recapFrequency === 0) {
      sections.push('recap');
    }

    // Insert flashcards every N days
    if (flashcardFrequency && day % flashcardFrequency === 0) {
      sections.push('flashcards');
    }

    dailySections.push(sections);
  }

  return dailySections;
}

/**
 * Schedule assessments based on preference
 */
export function scheduleAssessments(
  calendar: CalendarDay[],
  schedule: AssessmentSchedule
): Map<string, { type: string; dayKey: string }> {
  const assessments = new Map<string, { type: string; dayKey: string }>();
  const { frequency, types = ['Mixed'], onDays = [5] } = schedule;

  switch (frequency) {
    case 'daily':
      // Add assessment to every day
      calendar.forEach((day) => {
        if (!day.isBufferDay) {
          assessments.set(day.dayKey, {
            type: types[day.dayNumber % types.length],
            dayKey: day.dayKey,
          });
        }
      });
      break;

    case 'weekly':
      // Add assessment on specified day of each week
      calendar.forEach((day) => {
        if (!day.isBufferDay && onDays.includes(day.dayNumber)) {
          assessments.set(day.dayKey, {
            type: types[day.weekNumber % types.length],
            dayKey: day.dayKey,
          });
        }
      });
      break;

    case 'biweekly':
      // Add assessment every other week
      calendar.forEach((day) => {
        if (!day.isBufferDay && day.weekNumber % 2 === 0 && onDays.includes(day.dayNumber)) {
          assessments.set(day.dayKey, {
            type: types[Math.floor(day.weekNumber / 2) % types.length],
            dayKey: day.dayKey,
          });
        }
      });
      break;

    case 'end-of-module':
      // Add assessment at the end of each month (every 4 weeks)
      const monthEnds = calendar.filter(
        (day) => !day.isBufferDay && day.weekNumber % 4 === 0 && day.dayNumber === onDays[0]
      );
      monthEnds.forEach((day) => {
        assessments.set(day.dayKey, {
          type: types[day.month % types.length],
          dayKey: day.dayKey,
        });
      });
      break;
  }

  return assessments;
}

/**
 * Add buffer days for rest and review
 */
export function addBufferDays(
  calendar: CalendarDay[],
  frequency: number = 4
): CalendarDay[] {
  return calendar.map((day) => {
    const shouldBeBuffer = day.weekNumber % frequency === 0 && day.dayNumber === 1;
    return {
      ...day,
      isBufferDay: shouldBeBuffer,
    };
  });
}

/**
 * Calculate total study time budget
 */
export function calculateTimeBudget(options: {
  totalDays: number;
  hoursPerDay: number;
  bufferDays?: number;
}): {
  totalMinutes: number;
  studyMinutes: number;
  bufferMinutes: number;
  minutesPerDay: number;
} {
  const { totalDays, hoursPerDay, bufferDays = 0 } = options;
  const studyDays = totalDays - bufferDays;
  const minutesPerDay = hoursPerDay * 60;

  return {
    totalMinutes: totalDays * minutesPerDay,
    studyMinutes: studyDays * minutesPerDay,
    bufferMinutes: bufferDays * minutesPerDay,
    minutesPerDay,
  };
}

/**
 * Validate schedule constraints
 */
export function validateSchedule(options: {
  totalDays: number;
  daysPerWeek: number;
  hoursPerDay: number;
  minHoursPerWeek?: number;
  maxHoursPerWeek?: number;
}): { valid: boolean; errors: string[] } {
  const { totalDays, daysPerWeek, hoursPerDay, minHoursPerWeek = 5, maxHoursPerWeek = 40 } = options;
  const errors: string[] = [];

  if (totalDays < 1) {
    errors.push('Total days must be at least 1');
  }

  if (daysPerWeek < 1 || daysPerWeek > 7) {
    errors.push('Days per week must be between 1 and 7');
  }

  if (hoursPerDay < 0.5 || hoursPerDay > 12) {
    errors.push('Hours per day must be between 0.5 and 12');
  }

  const hoursPerWeek = daysPerWeek * hoursPerDay;
  if (hoursPerWeek < minHoursPerWeek) {
    errors.push(`Total hours per week (${hoursPerWeek}) is below minimum (${minHoursPerWeek})`);
  }

  if (hoursPerWeek > maxHoursPerWeek) {
    errors.push(`Total hours per week (${hoursPerWeek}) exceeds maximum (${maxHoursPerWeek})`);
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
