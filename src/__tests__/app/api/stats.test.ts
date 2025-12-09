/**
 * @file Tests de integración para API route de estadísticas
 * @description Tests para GET /api/habits/[id]/stats
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { GET as getStats } from '@/app/api/habits/[id]/stats/route';
import { prisma } from '@/lib/prisma';
import type { Habit, HabitLog } from '@/types/habits';

// Mock de Prisma
vi.mock('@/lib/prisma', () => ({
  prisma: {
    habit: {
      findUnique: vi.fn()
    }
  }
}));

// Mock de calculations
vi.mock('@/lib/calculations', () => ({
  calculateCurrentStreak: vi.fn(() => 5),
  calculateMaxStreak: vi.fn(() => 10),
  calculateCompletionRate: vi.fn(() => 0.75),
  getNextExpectedDate: vi.fn(() => new Date('2025-12-10T00:00:00Z'))
}));

// Helper para crear un mock de NextRequest
function createMockRequest(url: string) {
  const urlObj = new URL(url);
  return {
    nextUrl: urlObj,
    headers: new Headers()
  };
}

describe('API Route - Statistics', () => {
  const mockHabit: Habit = {
    id: 'habit-1',
    name: 'Meditar',
    description: 'Meditar 10 minutos',
    frequency: 'daily',
    createdAt: new Date('2025-12-01T00:00:00Z'),
    updatedAt: new Date('2025-12-01T00:00:00Z')
  };

  const mockLogs: HabitLog[] = [
    {
      id: 'log-1',
      habitId: 'habit-1',
      completedAt: new Date('2025-12-05T00:00:00Z'),
      note: 'Great session',
      createdAt: new Date('2025-12-05T08:15:00Z')
    },
    {
      id: 'log-2',
      habitId: 'habit-1',
      completedAt: new Date('2025-12-06T00:00:00Z'),
      note: null,
      createdAt: new Date('2025-12-06T09:00:00Z')
    },
    {
      id: 'log-3',
      habitId: 'habit-1',
      completedAt: new Date('2025-12-07T00:00:00Z'),
      note: 'Felt focused',
      createdAt: new Date('2025-12-07T10:30:00Z')
    }
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('GET /api/habits/[id]/stats', () => {
    it('should return stats and 200', async () => {
      vi.mocked(prisma.habit.findUnique).mockResolvedValueOnce({
        ...mockHabit,
        logs: mockLogs
      });

      const request = createMockRequest('http://localhost/api/habits/habit-1/stats');
      const response = await getStats(request as any, {
        params: Promise.resolve({ id: 'habit-1' })
      });

      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.stats).toBeDefined();
      expect(data.stats.habitId).toBe('habit-1');
      expect(data.stats.currentStreak).toBe(5);
      expect(data.stats.maxStreak).toBe(10);
      expect(data.stats.completionRate).toBe(0.75);
      expect(data.stats.nextExpectedDate).toBeDefined();
      expect(data.stats.totalLogs).toBe(3);
    });

    it('should return stats with zero logs', async () => {
      vi.mocked(prisma.habit.findUnique).mockResolvedValueOnce({
        ...mockHabit,
        logs: []
      });

      const request = createMockRequest('http://localhost/api/habits/habit-1/stats');
      const response = await getStats(request as any, {
        params: Promise.resolve({ id: 'habit-1' })
      });

      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.stats.totalLogs).toBe(0);
    });

    it('should return 404 if habit not found', async () => {
      vi.mocked(prisma.habit.findUnique).mockResolvedValueOnce(null);

      const request = createMockRequest('http://localhost/api/habits/non-existent/stats');
      const response = await getStats(request as any, {
        params: Promise.resolve({ id: 'non-existent' })
      });

      const data = await response.json();

      expect(response.status).toBe(404);
      expect(data.error).toBe('Habit not found');
    });

    it('should filter logs by date range', async () => {
      vi.mocked(prisma.habit.findUnique).mockResolvedValueOnce({
        ...mockHabit,
        logs: [mockLogs[1]] // Solo log del 6 de diciembre
      });

      const request = createMockRequest(
        'http://localhost/api/habits/habit-1/stats?from=2025-12-06T00:00:00Z&to=2025-12-06T23:59:59Z'
      );
      const response = await getStats(request as any, {
        params: Promise.resolve({ id: 'habit-1' })
      });

      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.stats.totalLogs).toBe(1);
      expect(prisma.habit.findUnique).toHaveBeenCalled();
      const callArgs = vi.mocked(prisma.habit.findUnique).mock.calls[0][0];
      expect(callArgs?.include?.logs?.where?.completedAt).toBeDefined();
    });

    it('should accept only "from" date parameter', async () => {
      vi.mocked(prisma.habit.findUnique).mockResolvedValueOnce({
        ...mockHabit,
        logs: mockLogs.slice(1) // Logs desde el 6 en adelante
      });

      const request = createMockRequest(
        'http://localhost/api/habits/habit-1/stats?from=2025-12-06T00:00:00Z'
      );
      const response = await getStats(request as any, {
        params: Promise.resolve({ id: 'habit-1' })
      });

      expect(response.status).toBe(200);
    });

    it('should accept only "to" date parameter', async () => {
      vi.mocked(prisma.habit.findUnique).mockResolvedValueOnce({
        ...mockHabit,
        logs: mockLogs.slice(0, 2) // Logs hasta el 6
      });

      const request = createMockRequest(
        'http://localhost/api/habits/habit-1/stats?to=2025-12-06T23:59:59Z'
      );
      const response = await getStats(request as any, {
        params: Promise.resolve({ id: 'habit-1' })
      });

      expect(response.status).toBe(200);
    });

    it('should return 400 for invalid "from" date format', async () => {
      const request = createMockRequest(
        'http://localhost/api/habits/habit-1/stats?from=invalid-date'
      );
      const response = await getStats(request as any, {
        params: Promise.resolve({ id: 'habit-1' })
      });

      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe('Invalid date filter');
      expect(data.details?.from).toBeDefined();
    });

    it('should return 400 for invalid "to" date format', async () => {
      const request = createMockRequest(
        'http://localhost/api/habits/habit-1/stats?to=not-a-date'
      );
      const response = await getStats(request as any, {
        params: Promise.resolve({ id: 'habit-1' })
      });

      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe('Invalid date filter');
      expect(data.details?.to).toBeDefined();
    });

    it('should return 400 if from is after to', async () => {
      const request = createMockRequest(
        'http://localhost/api/habits/habit-1/stats?from=2025-12-10T00:00:00Z&to=2025-12-05T00:00:00Z'
      );
      const response = await getStats(request as any, {
        params: Promise.resolve({ id: 'habit-1' })
      });

      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe('Invalid date filter');
    });

    it('should pass correct parameters to calculation functions', async () => {
      const { calculateCurrentStreak, calculateMaxStreak, calculateCompletionRate, getNextExpectedDate } = await import('@/lib/calculations');

      vi.mocked(prisma.habit.findUnique).mockResolvedValueOnce({
        ...mockHabit,
        logs: mockLogs
      });

      const request = createMockRequest('http://localhost/api/habits/habit-1/stats');
      await getStats(request as any, {
        params: Promise.resolve({ id: 'habit-1' })
      });

      expect(calculateCurrentStreak).toHaveBeenCalledWith(
        mockLogs,
        'daily',
        expect.any(Date)
      );
      expect(calculateMaxStreak).toHaveBeenCalledWith(mockLogs, 'daily');
      expect(calculateCompletionRate).toHaveBeenCalledWith(
        mockLogs,
        expect.objectContaining({
          id: mockHabit.id,
          name: mockHabit.name,
          frequency: mockHabit.frequency,
          createdAt: mockHabit.createdAt
        })
      );
      expect(getNextExpectedDate).toHaveBeenCalledWith(
        mockLogs,
        'daily',
        expect.any(Date)
      );
    });

    it('should handle weekly frequency', async () => {
      const weeklyHabit = {
        ...mockHabit,
        frequency: 'weekly'
      };
      vi.mocked(prisma.habit.findUnique).mockResolvedValueOnce({
        ...weeklyHabit,
        logs: mockLogs
      });

      const request = createMockRequest('http://localhost/api/habits/habit-1/stats');
      const response = await getStats(request as any, {
        params: Promise.resolve({ id: 'habit-1' })
      });

      expect(response.status).toBe(200);
      const { calculateCurrentStreak } = await import('@/lib/calculations');
      expect(calculateCurrentStreak).toHaveBeenCalledWith(
        mockLogs,
        'weekly',
        expect.any(Date)
      );
    });

    it('should return 500 on database error', async () => {
      vi.mocked(prisma.habit.findUnique).mockRejectedValueOnce(
        new Error('Database connection failed')
      );

      const request = createMockRequest('http://localhost/api/habits/habit-1/stats');
      const response = await getStats(request as any, {
        params: Promise.resolve({ id: 'habit-1' })
      });

      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.error).toBe('Failed to fetch statistics');
    });

    it('should query logs ordered by completedAt ascending', async () => {
      vi.mocked(prisma.habit.findUnique).mockResolvedValueOnce({
        ...mockHabit,
        logs: mockLogs
      });

      const request = createMockRequest('http://localhost/api/habits/habit-1/stats');
      await getStats(request as any, {
        params: Promise.resolve({ id: 'habit-1' })
      });

      const callArgs = vi.mocked(prisma.habit.findUnique).mock.calls[0][0];
      expect(callArgs?.include?.logs?.orderBy).toEqual({ completedAt: 'asc' });
    });
  });
});
