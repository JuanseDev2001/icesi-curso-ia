/**
 * @file Tests de integración para API route de check-ins
 * @description Tests para POST /api/habits/[id]/logs
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { POST as createLog } from '@/app/api/habits/[id]/logs/route';
import { prisma } from '@/lib/prisma';
import type { HabitLog } from '@/types/habits';

// Mock de Prisma
vi.mock('@/lib/prisma', () => ({
  prisma: {
    habit: {
      findUnique: vi.fn()
    },
    habitLog: {
      create: vi.fn()
    }
  }
}));

// Mock de calculations
vi.mock('@/lib/calculations', () => ({
  getStartOfDay: (date: Date) => {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    return d;
  }
}));

describe('API Route - Check-ins', () => {
  const mockHabit = {
    id: 'habit-1',
    name: 'Meditar',
    description: 'Meditar 10 minutos',
    frequency: 'daily',
    createdAt: new Date('2025-12-01T00:00:00Z'),
    updatedAt: new Date('2025-12-01T00:00:00Z')
  };

  const mockLog: HabitLog = {
    id: 'log-1',
    habitId: 'habit-1',
    completedAt: new Date('2025-12-09T00:00:00Z'),
    note: 'Great session',
    createdAt: new Date('2025-12-09T08:15:00Z')
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('POST /api/habits/[id]/logs', () => {
    it('should create log and return 201', async () => {
      vi.mocked(prisma.habit.findUnique).mockResolvedValueOnce(mockHabit);
      vi.mocked(prisma.habitLog.create).mockResolvedValueOnce(mockLog);

      const request = new Request('http://localhost/api/habits/habit-1/logs', {
        method: 'POST',
        body: JSON.stringify({ note: 'Great session' })
      });

      const response = await createLog(request as any, {
        params: { id: 'habit-1' }
      });

      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.log.id).toBe('log-1');
      expect(data.log.habitId).toBe('habit-1');
      expect(data.log.note).toBe('Great session');
    });

    it('should create log without note', async () => {
      const logWithoutNote = { ...mockLog, note: null };
      vi.mocked(prisma.habit.findUnique).mockResolvedValueOnce(mockHabit);
      vi.mocked(prisma.habitLog.create).mockResolvedValueOnce(logWithoutNote);

      const request = new Request('http://localhost/api/habits/habit-1/logs', {
        method: 'POST',
        body: JSON.stringify({})
      });

      const response = await createLog(request as any, {
        params: { id: 'habit-1' }
      });

      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.log.note).toBeNull();
    });

    it('should validate note max length', async () => {
      const request = new Request('http://localhost/api/habits/habit-1/logs', {
        method: 'POST',
        body: JSON.stringify({
          note: 'a'.repeat(501)
        })
      });

      const response = await createLog(request as any, {
        params: { id: 'habit-1' }
      });

      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.details.note).toBeDefined();
    });

    it('should return 404 if habit not found', async () => {
      vi.mocked(prisma.habit.findUnique).mockResolvedValueOnce(null);

      const request = new Request('http://localhost/api/habits/non-existent/logs', {
        method: 'POST',
        body: JSON.stringify({ note: 'Test' })
      });

      const response = await createLog(request as any, {
        params: { id: 'non-existent' }
      });

      const data = await response.json();

      expect(response.status).toBe(404);
      expect(data.error).toBe('Habit not found');
    });

    it('should return 409 on duplicate check-in', async () => {
      vi.mocked(prisma.habit.findUnique).mockResolvedValueOnce(mockHabit);
      vi.mocked(prisma.habitLog.create).mockRejectedValueOnce(
        new Error('Unique constraint failed on the fields: (`habitId`,`completedAt`)')
      );

      const request = new Request('http://localhost/api/habits/habit-1/logs', {
        method: 'POST',
        body: JSON.stringify({ note: 'Test' })
      });

      const response = await createLog(request as any, {
        params: { id: 'habit-1' }
      });

      const data = await response.json();

      expect(response.status).toBe(409);
      expect(data.error).toBe('Check-in already exists for today');
    });

    it('should verify habit exists before creating log', async () => {
      vi.mocked(prisma.habit.findUnique).mockResolvedValueOnce(mockHabit);
      vi.mocked(prisma.habitLog.create).mockResolvedValueOnce(mockLog);

      const request = new Request('http://localhost/api/habits/habit-1/logs', {
        method: 'POST',
        body: JSON.stringify({ note: 'Test' })
      });

      await createLog(request as any, {
        params: { id: 'habit-1' }
      });

      expect(prisma.habit.findUnique).toHaveBeenCalledWith({
        where: { id: 'habit-1' }
      });
    });

    it('should call create with correct data', async () => {
      vi.mocked(prisma.habit.findUnique).mockResolvedValueOnce(mockHabit);
      vi.mocked(prisma.habitLog.create).mockResolvedValueOnce(mockLog);

      const request = new Request('http://localhost/api/habits/habit-1/logs', {
        method: 'POST',
        body: JSON.stringify({ note: 'Great session' })
      });

      await createLog(request as any, {
        params: { id: 'habit-1' }
      });

      expect(prisma.habitLog.create).toHaveBeenCalled();
      const callArgs = vi.mocked(prisma.habitLog.create).mock.calls[0][0];
      expect(callArgs.data.habitId).toBe('habit-1');
      expect(callArgs.data.note).toBe('Great session');
    });

    it('should set completedAt to start of day', async () => {
      vi.mocked(prisma.habit.findUnique).mockResolvedValueOnce(mockHabit);
      vi.mocked(prisma.habitLog.create).mockResolvedValueOnce(mockLog);

      const request = new Request('http://localhost/api/habits/habit-1/logs', {
        method: 'POST',
        body: JSON.stringify({ note: 'Test' })
      });

      await createLog(request as any, {
        params: { id: 'habit-1' }
      });

      const callArgs = vi.mocked(prisma.habitLog.create).mock.calls[0][0];
      expect(callArgs.data.completedAt.getHours()).toBe(0);
      expect(callArgs.data.completedAt.getMinutes()).toBe(0);
      expect(callArgs.data.completedAt.getSeconds()).toBe(0);
    });

    it('should return 500 on unexpected database error', async () => {
      vi.mocked(prisma.habit.findUnique).mockRejectedValueOnce(
        new Error('Unexpected database error')
      );

      const request = new Request('http://localhost/api/habits/habit-1/logs', {
        method: 'POST',
        body: JSON.stringify({ note: 'Test' })
      });

      const response = await createLog(request as any, {
        params: { id: 'habit-1' }
      });

      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.error).toBe('Failed to create check-in');
    });

    it('should handle malformed JSON', async () => {
      const request = new Request('http://localhost/api/habits/habit-1/logs', {
        method: 'POST',
        body: '{ invalid json'
      });

      const response = await createLog(request as any, {
        params: { id: 'habit-1' }
      });

      const data = await response.json();

      expect(response.status).toBe(500);
    });
  });
});
