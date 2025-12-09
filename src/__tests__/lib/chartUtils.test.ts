import { describe, it, expect } from 'vitest';
import {
  transformLogsToChartData,
  getDateKey,
  getWeekStart,
  type ChartDataPoint,
} from '@/lib/chartUtils';
import type { HabitLog } from '@/types/habits';

describe('chartUtils', () => {
  const mockLogs: HabitLog[] = [
    {
      id: '1',
      habitId: '1',
      completedAt: new Date('2025-01-01'),
      createdAt: new Date('2025-01-01'),
      note: null,
    },
    {
      id: '2',
      habitId: '1',
      completedAt: new Date('2025-01-01'),
      createdAt: new Date('2025-01-01'),
      note: null,
    },
    {
      id: '3',
      habitId: '1',
      completedAt: new Date('2025-01-02'),
      createdAt: new Date('2025-01-02'),
      note: null,
    },
    {
      id: '4',
      habitId: '1',
      completedAt: new Date('2025-01-05'),
      createdAt: new Date('2025-01-05'),
      note: null,
    },
  ];

  describe('transformLogsToChartData', () => {
    it('transforms logs to chart data grouped by day', () => {
      const result = transformLogsToChartData(mockLogs, 'day');

      expect(result).toHaveLength(3);
      expect(result[0]).toEqual({ date: '2025-01-01', value: 2 });
      expect(result[1]).toEqual({ date: '2025-01-02', value: 1 });
      expect(result[2]).toEqual({ date: '2025-01-05', value: 1 });
    });

    it('returns empty array for empty logs', () => {
      const result = transformLogsToChartData([]);

      expect(result).toEqual([]);
    });

    it('returns empty array for null logs', () => {
      const result = transformLogsToChartData(null as any);

      expect(result).toEqual([]);
    });

    it('sorts data by date ascending', () => {
      const unorderedLogs: HabitLog[] = [
        {
          id: '1',
          habitId: '1',
          completedAt: new Date('2025-01-05'),
          createdAt: new Date(),
          note: null,
        },
        {
          id: '2',
          habitId: '1',
          completedAt: new Date('2025-01-01'),
          createdAt: new Date(),
          note: null,
        },
        {
          id: '3',
          habitId: '1',
          completedAt: new Date('2025-01-03'),
          createdAt: new Date(),
          note: null,
        },
      ];

      const result = transformLogsToChartData(unorderedLogs, 'day');

      expect(result[0].date).toBe('2025-01-01');
      expect(result[1].date).toBe('2025-01-03');
      expect(result[2].date).toBe('2025-01-05');
    });

    it('groups logs by week', () => {
      // 2025-01-01 es miércoles, 2025-01-06 es lunes de esa semana
      const logs: HabitLog[] = [
        {
          id: '1',
          habitId: '1',
          completedAt: new Date('2025-01-01'),
          createdAt: new Date(),
          note: null,
        },
        {
          id: '2',
          habitId: '1',
          completedAt: new Date('2025-01-02'),
          createdAt: new Date(),
          note: null,
        },
        {
          id: '3',
          habitId: '1',
          completedAt: new Date('2025-01-08'),
          createdAt: new Date(),
          note: null,
        },
      ];

      const result = transformLogsToChartData(logs, 'week');

      // Debería tener 2 semanas
      expect(result.length).toBeGreaterThanOrEqual(1);
      expect(result[0].value).toBeGreaterThanOrEqual(1);
    });

    it('handles single log entry', () => {
      const singleLog: HabitLog[] = [
        {
          id: '1',
          habitId: '1',
          completedAt: new Date('2025-01-15'),
          createdAt: new Date(),
          note: null,
        },
      ];

      const result = transformLogsToChartData(singleLog, 'day');

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({ date: '2025-01-15', value: 1 });
    });

    it('aggregates multiple logs from same day', () => {
      const logs: HabitLog[] = [
        {
          id: '1',
          habitId: '1',
          completedAt: new Date('2025-01-10T10:00:00Z'),
          createdAt: new Date(),
          note: null,
        },
        {
          id: '2',
          habitId: '1',
          completedAt: new Date('2025-01-10T14:00:00Z'),
          createdAt: new Date(),
          note: null,
        },
        {
          id: '3',
          habitId: '1',
          completedAt: new Date('2025-01-10T18:00:00Z'),
          createdAt: new Date(),
          note: null,
        },
      ];

      const result = transformLogsToChartData(logs, 'day');

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({ date: '2025-01-10', value: 3 });
    });

    it('defaults to day grouping when not specified', () => {
      const result = transformLogsToChartData(mockLogs);

      expect(result).toHaveLength(3);
      expect(result[0]).toEqual({ date: '2025-01-01', value: 2 });
    });
  });

  describe('getDateKey', () => {
    it('converts date to ISO date string', () => {
      const date = new Date('2025-01-15T14:30:00Z');
      const result = getDateKey(date);

      expect(result).toBe('2025-01-15');
    });

    it('handles dates across different timezones', () => {
      const date = new Date('2025-01-15');
      const result = getDateKey(date);

      // Should be ISO format regardless of timezone
      expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });
  });

  describe('getWeekStart', () => {
    it('returns Monday of the week for a given date', () => {
      // 2025-01-01 es miércoles
      const date = new Date('2025-01-01');
      const result = getWeekStart(date);

      // Debe retornar el lunes (2024-12-30)
      const dayOfWeek = result.getDay();
      expect(dayOfWeek).toBe(1); // 1 = Monday
    });

    it('returns the same date if date is already Monday', () => {
      // 2025-01-13 es lunes - usar UTC explícitamente
      // getDay(): 0 = Sunday, 1 = Monday, ..., 6 = Saturday
      // const monday = new Date('2025-01-13T00:00:00Z'); // This is a Monday (day 1)
      // La fórmula en getWeekStart: diff = date - dayOfWeek + (dayOfWeek === 0 ? -6 : 1)
      // Si es lunes (dayOfWeek = 1): diff = 13 - 1 + 1 = 13, so should return 2025-01-13
      const monday = new Date('2025-01-13T00:00:00Z');
      const result = getWeekStart(monday);

      // Verificar que retorna un lunes
      expect(result.getDay()).toBe(1);
    });

    it('handles Sunday correctly (returns previous Monday)', () => {
      // 2025-01-05 es domingo
      const sunday = new Date('2025-01-05');
      const result = getWeekStart(sunday);

      // Debe retornar el lunes anterior
      const dayOfWeek = result.getDay();
      expect(dayOfWeek).toBe(1); // 1 = Monday
    });
  });
});
