import {
  normalizeDuration,
  buildCalendar,
  attachDates,
  rotateSectionTypes,
  scheduleAssessments,
  calculateTimeBudget,
  validateSchedule,
} from '../src/services/plan/scheduler';

describe('Scheduler Service', () => {
  describe('normalizeDuration', () => {
    it('should convert days to days', () => {
      expect(normalizeDuration({ value: 10, unit: 'days' })).toBe(10);
    });

    it('should convert weeks to days', () => {
      expect(normalizeDuration({ value: 2, unit: 'weeks' })).toBe(14);
    });

    it('should convert months to days', () => {
      expect(normalizeDuration({ value: 1, unit: 'months' })).toBe(30);
    });

    it('should convert years to days', () => {
      expect(normalizeDuration({ value: 1, unit: 'years' })).toBe(365);
    });
  });

  describe('buildCalendar', () => {
    it('should build calendar for 5-day week', () => {
      const calendar = buildCalendar({
        startDate: '2025-01-06', // Monday
        totalDays: 10,
        daysPerWeek: 5,
        addBufferDays: false,
      });

      expect(calendar).toHaveLength(10);
      expect(calendar[0].date).toBe('2025-01-06'); // Monday
      expect(calendar[0].dayNumber).toBe(1);
      expect(calendar[0].weekNumber).toBe(1);
      expect(calendar[4].dayNumber).toBe(5); // Friday
      expect(calendar[5].weekNumber).toBe(2); // Next Monday, new week
    });

    it('should skip weekends for 5-day week', () => {
      const calendar = buildCalendar({
        startDate: '2025-01-06', // Monday
        totalDays: 5,
        daysPerWeek: 5,
        addBufferDays: false,
      });

      const dates = calendar.map((d) => d.date);
      expect(dates).toEqual([
        '2025-01-06', // Mon
        '2025-01-07', // Tue
        '2025-01-08', // Wed
        '2025-01-09', // Thu
        '2025-01-10', // Fri
      ]);
    });

    it('should handle 7-day week', () => {
      const calendar = buildCalendar({
        startDate: '2025-01-06',
        totalDays: 7,
        daysPerWeek: 7,
        addBufferDays: false,
      });

      expect(calendar).toHaveLength(7);
      expect(calendar[0].dayNumber).toBe(1);
      expect(calendar[6].dayNumber).toBe(7);
    });

    it('should add buffer days at specified frequency', () => {
      const calendar = buildCalendar({
        startDate: '2025-01-06',
        totalDays: 20,
        daysPerWeek: 5,
        addBufferDays: true,
        bufferFrequency: 2,
      });

      // Check for buffer days every 2 weeks
      const bufferDays = calendar.filter((d) => d.isBufferDay);
      expect(bufferDays.length).toBeGreaterThan(0);
    });

    it('should generate consistent day keys', () => {
      const calendar = buildCalendar({
        startDate: '2025-01-06',
        totalDays: 10,
        daysPerWeek: 5,
        addBufferDays: false,
      });

      expect(calendar[0].dayKey).toBe('week-1-day-1');
      expect(calendar[4].dayKey).toBe('week-1-day-5');
      expect(calendar[5].dayKey).toBe('week-2-day-1');
    });
  });

  describe('attachDates', () => {
    it('should attach dates to plan tree', () => {
      const calendar = buildCalendar({
        startDate: '2025-01-06',
        totalDays: 10,
        daysPerWeek: 5,
        addBufferDays: false,
      });

      const planTree = {
        title: 'Test Plan',
        weeks: [
          {
            weekNumber: 1,
            title: 'Week 1',
            days: [
              { dayNumber: 1, title: 'Day 1' },
              { dayNumber: 2, title: 'Day 2' },
            ],
          },
          {
            weekNumber: 2,
            title: 'Week 2',
            days: [
              { dayNumber: 1, title: 'Day 1' },
              { dayNumber: 2, title: 'Day 2' },
            ],
          },
        ],
      };

      const result = attachDates(planTree, calendar);

      expect((result as any).startDate).toBe('2025-01-06');
      expect((result.weeks[0] as any).startDate).toBe('2025-01-06');
      expect((result.weeks[0].days[0] as any).date).toBe('2025-01-06');
      expect((result.weeks[0].days[0] as any).dayKey).toBe('week-1-day-1');
      expect((result.weeks[1].days[0] as any).date).toBe('2025-01-13');
    });
  });

  describe('rotateSectionTypes', () => {
    it('should rotate section types evenly', () => {
      const rotation = {
        types: ['items', 'concept_explainer', 'warmup_quiz'],
        weights: {},
        recapFrequency: 3,
        flashcardFrequency: 2,
      };

      const result = rotateSectionTypes(5, rotation);

      expect(result).toHaveLength(5);
      expect(result[0]).toContain('items');
      expect(result[0]).toContain('concept_explainer');
      expect(result[0]).toContain('warmup_quiz');
    });

    it('should insert recap at specified frequency', () => {
      const rotation = {
        types: ['items', 'concept_explainer'],
        weights: {},
        recapFrequency: 3,
      };

      const result = rotateSectionTypes(6, rotation);

      expect(result[2]).toContain('recap'); // Day 3
      expect(result[5]).toContain('recap'); // Day 6
    });

    it('should insert flashcards at specified frequency', () => {
      const rotation = {
        types: ['items', 'concept_explainer'],
        weights: {},
        flashcardFrequency: 2,
      };

      const result = rotateSectionTypes(6, rotation);

      expect(result[1]).toContain('flashcards'); // Day 2
      expect(result[3]).toContain('flashcards'); // Day 4
    });
  });

  describe('scheduleAssessments', () => {
    let calendar: any[];

    beforeEach(() => {
      calendar = buildCalendar({
        startDate: '2025-01-06',
        totalDays: 20,
        daysPerWeek: 5,
        addBufferDays: false,
      });
    });

    it('should schedule daily assessments', () => {
      const assessments = scheduleAssessments(calendar, {
        frequency: 'daily',
        types: ['MCQ', 'Coding'],
      });

      expect(assessments.size).toBe(20);
    });

    it('should schedule weekly assessments', () => {
      const assessments = scheduleAssessments(calendar, {
        frequency: 'weekly',
        types: ['Mixed'],
        onDays: [5], // Friday
      });

      // Should have assessments on day 5 of each week
      expect(assessments.size).toBeGreaterThan(0);
      Array.from(assessments.values()).forEach((assessment) => {
        expect(assessment.dayKey).toContain('day-5');
      });
    });

    it('should schedule biweekly assessments', () => {
      const assessments = scheduleAssessments(calendar, {
        frequency: 'biweekly',
        types: ['Coding'],
        onDays: [5],
      });

      expect(assessments.size).toBeGreaterThan(0);
      expect(assessments.size).toBeLessThan(calendar.length / 2);
    });

    it('should rotate assessment types', () => {
      const assessments = scheduleAssessments(calendar, {
        frequency: 'weekly',
        types: ['MCQ', 'Coding', 'Mixed'],
        onDays: [5],
      });

      const types = Array.from(assessments.values()).map((a) => a.type);
      const uniqueTypes = new Set(types);
      expect(uniqueTypes.size).toBeGreaterThan(1);
    });
  });

  describe('calculateTimeBudget', () => {
    it('should calculate time budget correctly', () => {
      const budget = calculateTimeBudget({
        totalDays: 20,
        hoursPerDay: 2,
        bufferDays: 2,
      });

      expect(budget.totalMinutes).toBe(20 * 2 * 60);
      expect(budget.studyMinutes).toBe(18 * 2 * 60);
      expect(budget.bufferMinutes).toBe(2 * 2 * 60);
      expect(budget.minutesPerDay).toBe(120);
    });
  });

  describe('validateSchedule', () => {
    it('should validate valid schedule', () => {
      const result = validateSchedule({
        totalDays: 28,
        daysPerWeek: 5,
        hoursPerDay: 2,
      });

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject invalid total days', () => {
      const result = validateSchedule({
        totalDays: 0,
        daysPerWeek: 5,
        hoursPerDay: 2,
      });

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Total days must be at least 1');
    });

    it('should reject invalid days per week', () => {
      const result = validateSchedule({
        totalDays: 28,
        daysPerWeek: 8,
        hoursPerDay: 2,
      });

      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it('should reject too few hours per week', () => {
      const result = validateSchedule({
        totalDays: 28,
        daysPerWeek: 2,
        hoursPerDay: 1,
        minHoursPerWeek: 5,
      });

      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('below minimum'))).toBe(true);
    });

    it('should reject too many hours per week', () => {
      const result = validateSchedule({
        totalDays: 28,
        daysPerWeek: 7,
        hoursPerDay: 10,
        maxHoursPerWeek: 40,
      });

      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('exceeds maximum'))).toBe(true);
    });
  });
});

