/**
 * @file Tests para funciones de cálculo de estadísticas
 * @description Tests unitarios completos (100% coverage) para calculateCurrentStreak,
 * calculateMaxStreak, calculateCompletionRate, getNextExpectedDate, y funciones helper
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  calculateCurrentStreak,
  calculateMaxStreak,
  calculateCompletionRate,
  getNextExpectedDate,
  getStartOfDay,
  getStartOfWeek,
  addDays,
  addWeeks
} from '@/lib/calculations';
import type { HabitLog, Habit } from '@/types/habits';

// ============================================================================
// Helper Functions Tests
// ============================================================================

describe('getStartOfDay', () => {
  it('should return start of day (00:00:00)', () => {
    const date = new Date('2025-12-09T15:30:45.123Z');
    const result = getStartOfDay(date);
    
    expect(result.getUTCHours()).toBe(0);
    expect(result.getUTCMinutes()).toBe(0);
    expect(result.getUTCSeconds()).toBe(0);
    expect(result.getUTCMilliseconds()).toBe(0);
  });

  it('should preserve the date portion', () => {
    const date = new Date('2025-12-09T15:30:45.123Z');
    const result = getStartOfDay(date);
    
    expect(result.getUTCFullYear()).toBe(2025);
    expect(result.getUTCMonth()).toBe(11); // December
    expect(result.getUTCDate()).toBe(9);
  });

  it('should not mutate original date', () => {
    const original = new Date('2025-12-09T15:30:45.123Z');
    const originalTime = original.getTime();
    
    getStartOfDay(original);
    
    expect(original.getTime()).toBe(originalTime);
  });
});

describe('getStartOfWeek', () => {
  it('should return Monday 00:00:00 for a Tuesday', () => {
    // 2025-12-09 is a Tuesday
    const date = new Date('2025-12-09T15:30:00Z');
    const result = getStartOfWeek(date);
    
    // Monday 2025-12-08
    expect(result.getUTCDate()).toBe(8);
    expect(result.getUTCDay()).toBe(1); // Monday
    expect(result.getUTCHours()).toBe(0);
  });

  it('should return same day if it is Monday', () => {
    // 2025-12-08 is a Monday
    const date = new Date('2025-12-08T15:30:00Z');
    const result = getStartOfWeek(date);
    
    expect(result.getUTCDate()).toBe(8);
    expect(result.getUTCDay()).toBe(1);
  });

  it('should handle Sunday correctly', () => {
    // 2025-12-07 is a Sunday
    const date = new Date('2025-12-07T15:30:00Z');
    const result = getStartOfWeek(date);
    
    // Should return Monday 2025-12-01 (previous week's Monday)
    expect(result.getUTCDay()).toBe(1);
  });

  it('should not mutate original date', () => {
    const original = new Date('2025-12-09T15:30:00Z');
    const originalTime = original.getTime();
    
    getStartOfWeek(original);
    
    expect(original.getTime()).toBe(originalTime);
  });
});

describe('addDays', () => {
  it('should add positive days', () => {
    const date = new Date('2025-12-09T00:00:00Z');
    const result = addDays(date, 5);
    
    expect(result.getUTCDate()).toBe(14);
  });

  it('should subtract days with negative value', () => {
    const date = new Date('2025-12-09T00:00:00Z');
    const result = addDays(date, -3);
    
    expect(result.getUTCDate()).toBe(6);
  });

  it('should handle month boundaries', () => {
    const date = new Date('2025-12-30T00:00:00Z');
    const result = addDays(date, 5);
    
    expect(result.getUTCMonth()).toBe(0); // January
    expect(result.getUTCDate()).toBe(4);
    expect(result.getUTCFullYear()).toBe(2026);
  });

  it('should not mutate original date', () => {
    const original = new Date('2025-12-09T00:00:00Z');
    const originalTime = original.getTime();
    
    addDays(original, 5);
    
    expect(original.getTime()).toBe(originalTime);
  });
});

describe('addWeeks', () => {
  it('should add positive weeks', () => {
    const date = new Date('2025-12-09T00:00:00Z');
    const result = addWeeks(date, 2);
    
    expect(result.getUTCDate()).toBe(23);
  });

  it('should subtract weeks with negative value', () => {
    const date = new Date('2025-12-09T00:00:00Z');
    const result = addWeeks(date, -1);
    
    expect(result.getUTCDate()).toBe(2);
  });

  it('should not mutate original date', () => {
    const original = new Date('2025-12-09T00:00:00Z');
    const originalTime = original.getTime();
    
    addWeeks(original, 2);
    
    expect(original.getTime()).toBe(originalTime);
  });
});

// ============================================================================
// calculateCurrentStreak Tests
// ============================================================================

describe('calculateCurrentStreak', () => {
  describe('daily frequency', () => {
    it('should return 0 for empty logs', () => {
      const result = calculateCurrentStreak([], 'daily');
      expect(result).toBe(0);
    });

    it('should return 1 for single log today', () => {
      const today = new Date();
      const logs: HabitLog[] = [
        {
          id: '1',
          habitId: 'h1',
          completedAt: today,
          note: null,
          createdAt: today
        }
      ];
      
      const result = calculateCurrentStreak(logs, 'daily', today);
      expect(result).toBe(1);
    });

    it('should count consecutive daily logs', () => {
      const today = new Date('2025-12-09T00:00:00Z');
      const logs: HabitLog[] = [
        { id: '1', habitId: 'h1', completedAt: new Date('2025-12-09T00:00:00Z'), note: null, createdAt: new Date() },
        { id: '2', habitId: 'h1', completedAt: new Date('2025-12-08T00:00:00Z'), note: null, createdAt: new Date() },
        { id: '3', habitId: 'h1', completedAt: new Date('2025-12-07T00:00:00Z'), note: null, createdAt: new Date() }
      ];

      const result = calculateCurrentStreak(logs, 'daily', today);
      expect(result).toBe(3);
    });

    it('should break streak on missing day', () => {
      const today = new Date('2025-12-09T00:00:00Z');
      const logs: HabitLog[] = [
        { id: '1', habitId: 'h1', completedAt: new Date('2025-12-09T00:00:00Z'), note: null, createdAt: new Date() },
        { id: '2', habitId: 'h1', completedAt: new Date('2025-12-07T00:00:00Z'), note: null, createdAt: new Date() }
      ];

      const result = calculateCurrentStreak(logs, 'daily', today);
      expect(result).toBe(1); // Only today
    });

    it('should return 0 if no log for today', () => {
      const today = new Date('2025-12-09T00:00:00Z');
      const logs: HabitLog[] = [
        { id: '1', habitId: 'h1', completedAt: new Date('2025-12-08T00:00:00Z'), note: null, createdAt: new Date() }
      ];

      const result = calculateCurrentStreak(logs, 'daily', today);
      expect(result).toBe(0);
    });

    it('should ignore logs from future dates', () => {
      const today = new Date('2025-12-09T00:00:00Z');
      const logs: HabitLog[] = [
        { id: '1', habitId: 'h1', completedAt: new Date('2025-12-10T00:00:00Z'), note: null, createdAt: new Date() },
        { id: '2', habitId: 'h1', completedAt: new Date('2025-12-09T00:00:00Z'), note: null, createdAt: new Date() }
      ];

      const result = calculateCurrentStreak(logs, 'daily', today);
      expect(result).toBe(1); // Only today
    });
  });

  describe('weekly frequency', () => {
    it('should return 0 for empty logs', () => {
      const result = calculateCurrentStreak([], 'weekly');
      expect(result).toBe(0);
    });

    it('should count consecutive weekly logs', () => {
      // Week of 2025-12-08 (Monday)
      const week1Monday = new Date('2025-12-08T00:00:00Z');
      // Week of 2025-12-01 (Monday)
      const week2Monday = new Date('2025-12-01T00:00:00Z');
      // Week of 2025-11-24 (Monday)
      const week3Monday = new Date('2025-11-24T00:00:00Z');

      const logs: HabitLog[] = [
        { id: '1', habitId: 'h1', completedAt: new Date('2025-12-09T00:00:00Z'), note: null, createdAt: new Date() }, // Week 1
        { id: '2', habitId: 'h1', completedAt: new Date('2025-12-02T00:00:00Z'), note: null, createdAt: new Date() }, // Week 2
        { id: '3', habitId: 'h1', completedAt: new Date('2025-11-25T00:00:00Z'), note: null, createdAt: new Date() }  // Week 3
      ];

      const result = calculateCurrentStreak(logs, 'weekly', new Date('2025-12-09T00:00:00Z'));
      expect(result).toBe(3);
    });

    it('should break weekly streak on missing week', () => {
      const logs: HabitLog[] = [
        { id: '1', habitId: 'h1', completedAt: new Date('2025-12-09T00:00:00Z'), note: null, createdAt: new Date() }, // Week 1
        { id: '2', habitId: 'h1', completedAt: new Date('2025-11-25T00:00:00Z'), note: null, createdAt: new Date() }  // Week 3 (gap)
      ];

      const result = calculateCurrentStreak(logs, 'weekly', new Date('2025-12-09T00:00:00Z'));
      expect(result).toBe(1);
    });
  });
});

// ============================================================================
// calculateMaxStreak Tests
// ============================================================================

describe('calculateMaxStreak', () => {
  it('should return 0 for empty logs', () => {
    const result = calculateMaxStreak([], 'daily');
    expect(result).toBe(0);
  });

  it('should return 1 for single log', () => {
    const logs: HabitLog[] = [
      { id: '1', habitId: 'h1', completedAt: new Date('2025-12-09T00:00:00Z'), note: null, createdAt: new Date() }
    ];

    const result = calculateMaxStreak(logs, 'daily');
    expect(result).toBe(1);
  });

  it('should find longest streak from multiple streaks', () => {
    const logs: HabitLog[] = [
      // Streak 1: 3 days
      { id: '1', habitId: 'h1', completedAt: new Date('2025-12-01T00:00:00Z'), note: null, createdAt: new Date() },
      { id: '2', habitId: 'h1', completedAt: new Date('2025-12-02T00:00:00Z'), note: null, createdAt: new Date() },
      { id: '3', habitId: 'h1', completedAt: new Date('2025-12-03T00:00:00Z'), note: null, createdAt: new Date() },
      // Gap
      // Streak 2: 5 days (longer)
      { id: '4', habitId: 'h1', completedAt: new Date('2025-12-05T00:00:00Z'), note: null, createdAt: new Date() },
      { id: '5', habitId: 'h1', completedAt: new Date('2025-12-06T00:00:00Z'), note: null, createdAt: new Date() },
      { id: '6', habitId: 'h1', completedAt: new Date('2025-12-07T00:00:00Z'), note: null, createdAt: new Date() },
      { id: '7', habitId: 'h1', completedAt: new Date('2025-12-08T00:00:00Z'), note: null, createdAt: new Date() },
      { id: '8', habitId: 'h1', completedAt: new Date('2025-12-09T00:00:00Z'), note: null, createdAt: new Date() }
    ];

    const result = calculateMaxStreak(logs, 'daily');
    expect(result).toBe(5);
  });

  it('should handle unordered logs', () => {
    const logs: HabitLog[] = [
      { id: '3', habitId: 'h1', completedAt: new Date('2025-12-03T00:00:00Z'), note: null, createdAt: new Date() },
      { id: '1', habitId: 'h1', completedAt: new Date('2025-12-01T00:00:00Z'), note: null, createdAt: new Date() },
      { id: '2', habitId: 'h1', completedAt: new Date('2025-12-02T00:00:00Z'), note: null, createdAt: new Date() }
    ];

    const result = calculateMaxStreak(logs, 'daily');
    expect(result).toBe(3);
  });

  it('should handle duplicate dates in same period', () => {
    const logs: HabitLog[] = [
      { id: '1', habitId: 'h1', completedAt: new Date('2025-12-01T08:00:00Z'), note: null, createdAt: new Date() },
      { id: '2', habitId: 'h1', completedAt: new Date('2025-12-01T15:00:00Z'), note: null, createdAt: new Date() }, // Same day
      { id: '3', habitId: 'h1', completedAt: new Date('2025-12-02T00:00:00Z'), note: null, createdAt: new Date() }
    ];

    const result = calculateMaxStreak(logs, 'daily');
    expect(result).toBe(2); // 2 unique days
  });
});

// ============================================================================
// calculateCompletionRate Tests
// ============================================================================

describe('calculateCompletionRate', () => {
  it('should return 0 for no logs', () => {
    const habit: Habit = {
      id: 'h1',
      name: 'Test',
      description: null,
      frequency: 'daily',
      createdAt: new Date('2025-12-01T00:00:00Z'),
      updatedAt: new Date('2025-12-01T00:00:00Z')
    };

    const result = calculateCompletionRate([], habit);
    expect(result).toBe(0);
  });

  it('should return 1 if created and logged on same day', () => {
    const today = new Date('2025-12-09T00:00:00Z');
    const habit: Habit = {
      id: 'h1',
      name: 'Test',
      description: null,
      frequency: 'daily',
      createdAt: today,
      updatedAt: today
    };
    const logs: HabitLog[] = [
      { id: '1', habitId: 'h1', completedAt: today, note: null, createdAt: today }
    ];

    const result = calculateCompletionRate(logs, habit, today);
    expect(result).toBe(1);
  });

  it('should return 0 if created and no log on same day', () => {
    const today = new Date('2025-12-09T00:00:00Z');
    const habit: Habit = {
      id: 'h1',
      name: 'Test',
      description: null,
      frequency: 'daily',
      createdAt: today,
      updatedAt: today
    };

    const result = calculateCompletionRate([], habit, today);
    expect(result).toBe(0);
  });

  it('should calculate correct daily completion rate', () => {
    // 4 days from Dec 1-4, completed 3 of them: 3/4 = 0.75
    const referenceDate = new Date('2025-12-04T00:00:00Z'); // Today is Dec 4
    const habit: Habit = {
      id: 'h1',
      name: 'Test',
      description: null,
      frequency: 'daily',
      createdAt: new Date('2025-12-01T00:00:00Z'),
      updatedAt: new Date('2025-12-01T00:00:00Z')
    };
    const logs: HabitLog[] = [
      { id: '1', habitId: 'h1', completedAt: new Date('2025-12-01T00:00:00Z'), note: null, createdAt: new Date() },
      { id: '2', habitId: 'h1', completedAt: new Date('2025-12-02T00:00:00Z'), note: null, createdAt: new Date() },
      { id: '3', habitId: 'h1', completedAt: new Date('2025-12-04T00:00:00Z'), note: null, createdAt: new Date() }
    ];

    const result = calculateCompletionRate(logs, habit, referenceDate);
    expect(result).toBeCloseTo(0.75, 2);
  });

  it('should ignore logs outside habit date range', () => {
    const referenceDate = new Date('2025-12-06T00:00:00Z'); // Today is Dec 6
    const habit: Habit = {
      id: 'h1',
      name: 'Test',
      description: null,
      frequency: 'daily',
      createdAt: new Date('2025-12-05T00:00:00Z'),
      updatedAt: new Date('2025-12-05T00:00:00Z')
    };
    const logs: HabitLog[] = [
      { id: '1', habitId: 'h1', completedAt: new Date('2025-12-01T00:00:00Z'), note: null, createdAt: new Date() }, // Before creation
      { id: '2', habitId: 'h1', completedAt: new Date('2025-12-05T00:00:00Z'), note: null, createdAt: new Date() },
      { id: '3', habitId: 'h1', completedAt: new Date('2025-12-06T00:00:00Z'), note: null, createdAt: new Date() }
    ];

    const result = calculateCompletionRate(logs, habit, referenceDate);
    // Only 2 days (5-6), 2 completed: 2/2 = 1.0
    expect(result).toBe(1.0);
  });

  it('should handle duplicate logs on same day (count once)', () => {
    const referenceDate = new Date('2025-12-02T00:00:00Z'); // Today is Dec 2
    const habit: Habit = {
      id: 'h1',
      name: 'Test',
      description: null,
      frequency: 'daily',
      createdAt: new Date('2025-12-01T00:00:00Z'),
      updatedAt: new Date('2025-12-01T00:00:00Z')
    };
    const logs: HabitLog[] = [
      { id: '1', habitId: 'h1', completedAt: new Date('2025-12-01T08:00:00Z'), note: null, createdAt: new Date() },
      { id: '2', habitId: 'h1', completedAt: new Date('2025-12-01T15:00:00Z'), note: null, createdAt: new Date() }, // Same day
      { id: '3', habitId: 'h1', completedAt: new Date('2025-12-02T00:00:00Z'), note: null, createdAt: new Date() }
    ];

    const result = calculateCompletionRate(logs, habit, referenceDate);
    // 2 days, 2 completed: 2/2 = 1.0
    expect(result).toBe(1.0);
  });
});

// ============================================================================
// getNextExpectedDate Tests
// ============================================================================

describe('getNextExpectedDate', () => {
  describe('daily frequency', () => {
    it('should return tomorrow for daily', () => {
      const today = new Date('2025-12-09T15:30:00Z');
      const result = getNextExpectedDate([], 'daily', today);

      expect(result?.getUTCDate()).toBe(10);
      expect(result?.getUTCHours()).toBe(0);
    });

    it('should return tomorrow regardless of logs', () => {
      const today = new Date('2025-12-09T00:00:00Z');
      const logs: HabitLog[] = [
        { id: '1', habitId: 'h1', completedAt: today, note: null, createdAt: today }
      ];

      const result = getNextExpectedDate(logs, 'daily', today);
      expect(result?.getUTCDate()).toBe(10);
    });
  });

  describe('weekly frequency', () => {
    it('should return next Monday for weekly (when in middle of week)', () => {
      // 2025-12-09 is Tuesday
      const tuesday = new Date('2025-12-09T15:30:00Z');
      const result = getNextExpectedDate([], 'weekly', tuesday);

      // Next Monday is 2025-12-15
      expect(result?.getUTCDate()).toBe(15);
      expect(result?.getUTCDay()).toBe(1); // Monday
    });

    it('should return next Monday for weekly (when on Monday)', () => {
      // 2025-12-08 is Monday
      const monday = new Date('2025-12-08T15:30:00Z');
      const result = getNextExpectedDate([], 'weekly', monday);

      // Next Monday is 2025-12-15
      expect(result?.getUTCDate()).toBe(15);
      expect(result?.getUTCDay()).toBe(1);
    });

    it('should return next Monday after Sunday', () => {
      // 2025-12-07 is Sunday
      const sunday = new Date('2025-12-07T15:30:00Z');
      const result = getNextExpectedDate([], 'weekly', sunday);

      // Next Monday is 2025-12-08
      expect(result?.getUTCDate()).toBe(8);
      expect(result?.getUTCDay()).toBe(1);
    });

    it('should return 00:00:00 time', () => {
      const tuesday = new Date('2025-12-09T15:30:45.123Z');
      const result = getNextExpectedDate([], 'weekly', tuesday);

      expect(result?.getUTCHours()).toBe(0);
      expect(result?.getUTCMinutes()).toBe(0);
      expect(result?.getUTCSeconds()).toBe(0);
    });
  });
});
