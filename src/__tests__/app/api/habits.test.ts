/**
 * @file Tests de integración para API routes de hábitos
 * @description Tests para GET /api/habits, POST /api/habits, DELETE /api/habits/[id]
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { GET as getHabits, POST as postHabit } from '@/app/api/habits/route';
import { DELETE as deleteHabit } from '@/app/api/habits/[id]/route';
import { prisma } from '@/lib/prisma';
import type { Habit } from '@/types/habits';

// Mock de Prisma
vi.mock('@/lib/prisma', () => ({
  prisma: {
    habit: {
      findMany: vi.fn(),
      create: vi.fn(),
      findUnique: vi.fn(),
      delete: vi.fn()
    }
  }
}));

describe('API Routes - Hábitos', () => {
  const mockHabit: Habit = {
    id: 'test-habit-1',
    name: 'Meditar',
    description: 'Meditar 10 minutos',
    frequency: 'daily',
    createdAt: new Date('2025-12-01T00:00:00Z'),
    updatedAt: new Date('2025-12-01T00:00:00Z')
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  // ========================================================================
  // GET /api/habits
  // ========================================================================

  describe('GET /api/habits', () => {
    it('should return 200 with list of habits', async () => {
      const mockHabits = [mockHabit];
      vi.mocked(prisma.habit.findMany).mockResolvedValueOnce(mockHabits);

      const response = await getHabits();
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.habits).toHaveLength(1);
      expect(data.habits[0].id).toBe('test-habit-1');
      expect(data.habits[0].name).toBe('Meditar');
      expect(data.habits[0].description).toBe('Meditar 10 minutos');
      expect(data.habits[0].frequency).toBe('daily');
    });

    it('should return empty array when no habits exist', async () => {
      vi.mocked(prisma.habit.findMany).mockResolvedValueOnce([]);

      const response = await getHabits();
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.habits).toEqual([]);
    });

    it('should order habits by createdAt descendente', async () => {
      const mockHabits = [
        { ...mockHabit, id: '1', createdAt: new Date('2025-12-09T00:00:00Z') },
        { ...mockHabit, id: '2', createdAt: new Date('2025-12-01T00:00:00Z') }
      ];
      vi.mocked(prisma.habit.findMany).mockResolvedValueOnce(mockHabits);

      await getHabits();

      expect(prisma.habit.findMany).toHaveBeenCalledWith({
        orderBy: { createdAt: 'desc' }
      });
    });

    it('should return 500 on database error', async () => {
      vi.mocked(prisma.habit.findMany).mockRejectedValueOnce(
        new Error('Database connection error')
      );

      const response = await getHabits();
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.error).toBe('Failed to fetch habits');
    });
  });

  // ========================================================================
  // POST /api/habits
  // ========================================================================

  describe('POST /api/habits', () => {
    it('should create habit and return 201', async () => {
      const input = {
        name: 'Meditar',
        description: 'Meditar 10 minutos',
        frequency: 'daily'
      };

      vi.mocked(prisma.habit.create).mockResolvedValueOnce(mockHabit);

      const request = new Request('http://localhost/api/habits', {
        method: 'POST',
        body: JSON.stringify(input)
      });

      const response = await postHabit(request as any);
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.habit.id).toBe('test-habit-1');
      expect(data.habit.name).toBe('Meditar');
      expect(data.habit.description).toBe('Meditar 10 minutos');
      expect(data.habit.frequency).toBe('daily');
    });

    it('should create habit without description', async () => {
      const input = {
        name: 'Ejercicio',
        frequency: 'daily'
      };

      vi.mocked(prisma.habit.create).mockResolvedValueOnce({
        ...mockHabit,
        description: null
      });

      const request = new Request('http://localhost/api/habits', {
        method: 'POST',
        body: JSON.stringify(input)
      });

      const response = await postHabit(request as any);
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.habit.description).toBeNull();
    });

    it('should validate name required', async () => {
      const input = {
        description: 'Sin nombre',
        frequency: 'daily'
      };

      const request = new Request('http://localhost/api/habits', {
        method: 'POST',
        body: JSON.stringify(input)
      });

      const response = await postHabit(request as any);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe('Validation failed');
      expect(data.details.name).toBeDefined();
    });

    it('should validate name max length', async () => {
      const input = {
        name: 'a'.repeat(101),
        frequency: 'daily'
      };

      const request = new Request('http://localhost/api/habits', {
        method: 'POST',
        body: JSON.stringify(input)
      });

      const response = await postHabit(request as any);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.details.name).toBeDefined();
    });

    it('should validate frequency enum', async () => {
      const input = {
        name: 'Test',
        frequency: 'monthly'
      };

      const request = new Request('http://localhost/api/habits', {
        method: 'POST',
        body: JSON.stringify(input)
      });

      const response = await postHabit(request as any);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.details.frequency).toBeDefined();
    });

    it('should validate description max length', async () => {
      const input = {
        name: 'Test',
        description: 'a'.repeat(501),
        frequency: 'daily'
      };

      const request = new Request('http://localhost/api/habits', {
        method: 'POST',
        body: JSON.stringify(input)
      });

      const response = await postHabit(request as any);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.details.description).toBeDefined();
    });

    it('should return 500 on database error', async () => {
      const input = {
        name: 'Test',
        frequency: 'daily'
      };

      vi.mocked(prisma.habit.create).mockRejectedValueOnce(
        new Error('Database error')
      );

      const request = new Request('http://localhost/api/habits', {
        method: 'POST',
        body: JSON.stringify(input)
      });

      const response = await postHabit(request as any);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.error).toBe('Failed to create habit');
    });

    it('should call prisma.habit.create with correct data', async () => {
      const input = {
        name: 'Meditar',
        description: 'Mindfulness',
        frequency: 'daily'
      };

      vi.mocked(prisma.habit.create).mockResolvedValueOnce(mockHabit);

      const request = new Request('http://localhost/api/habits', {
        method: 'POST',
        body: JSON.stringify(input)
      });

      await postHabit(request as any);

      expect(prisma.habit.create).toHaveBeenCalledWith({
        data: {
          name: 'Meditar',
          description: 'Mindfulness',
          frequency: 'daily'
        }
      });
    });
  });

  // ========================================================================
  // DELETE /api/habits/[id]
  // ========================================================================

  describe('DELETE /api/habits/[id]', () => {
    it('should delete habit and return 204', async () => {
      vi.mocked(prisma.habit.findUnique).mockResolvedValueOnce(mockHabit);
      vi.mocked(prisma.habit.delete).mockResolvedValueOnce(mockHabit);

      const request = new Request('http://localhost/api/habits/test-habit-1', {
        method: 'DELETE'
      });

      const response = await deleteHabit(request as any, {
        params: { id: 'test-habit-1' }
      });

      expect(response.status).toBe(204);
    });

    it('should return 404 if habit not found', async () => {
      vi.mocked(prisma.habit.findUnique).mockResolvedValueOnce(null);

      const request = new Request('http://localhost/api/habits/non-existent', {
        method: 'DELETE'
      });

      const response = await deleteHabit(request as any, {
        params: { id: 'non-existent' }
      });

      const data = await response.json();

      expect(response.status).toBe(404);
      expect(data.error).toBe('Habit not found');
    });

    it('should verify habit exists before deletion', async () => {
      vi.mocked(prisma.habit.findUnique).mockResolvedValueOnce(mockHabit);
      vi.mocked(prisma.habit.delete).mockResolvedValueOnce(mockHabit);

      const request = new Request('http://localhost/api/habits/test-habit-1', {
        method: 'DELETE'
      });

      await deleteHabit(request as any, {
        params: { id: 'test-habit-1' }
      });

      expect(prisma.habit.findUnique).toHaveBeenCalledWith({
        where: { id: 'test-habit-1' }
      });
    });

    it('should call delete with correct id', async () => {
      vi.mocked(prisma.habit.findUnique).mockResolvedValueOnce(mockHabit);
      vi.mocked(prisma.habit.delete).mockResolvedValueOnce(mockHabit);

      const request = new Request('http://localhost/api/habits/test-habit-1', {
        method: 'DELETE'
      });

      await deleteHabit(request as any, {
        params: { id: 'test-habit-1' }
      });

      expect(prisma.habit.delete).toHaveBeenCalledWith({
        where: { id: 'test-habit-1' }
      });
    });

    it('should return 500 on database error', async () => {
      vi.mocked(prisma.habit.findUnique).mockRejectedValueOnce(
        new Error('Database error')
      );

      const request = new Request('http://localhost/api/habits/test-habit-1', {
        method: 'DELETE'
      });

      const response = await deleteHabit(request as any, {
        params: { id: 'test-habit-1' }
      });

      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.error).toBe('Failed to delete habit');
    });
  });
});
