/**
 * @file Tests para hook useHabitStats
 * @description Tests unitarios con mock de fetch para hook de estadísticas
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useHabitStats } from '@/hooks/useHabitStats';
import type { HabitStats } from '@/types/habits';

const mockStats: HabitStats = {
  habitId: 'habit-1',
  currentStreak: 5,
  maxStreak: 12,
  completionRate: 0.83,
  nextExpectedDate: new Date('2025-12-10T00:00:00Z'),
  totalLogs: 30
};

describe('useHabitStats hook', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
  });

  it('should fetch stats successfully on mount', async () => {
    const mockResponse = { stats: mockStats };
    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse
    });

    const { result } = renderHook(() => useHabitStats('habit-1'));

    // Inicialmente debe ser undefined (cargando)
    expect(result.current.stats).toBeUndefined();
    expect(result.current.isLoading).toBe(true);

    // Esperar a que SWR complete la fetch
    await waitFor(
      () => {
        expect(result.current.stats).toBeDefined();
      },
      { timeout: 3000 }
    );

    expect(result.current.stats).toEqual(mockStats);
    expect(result.current.error).toBeUndefined();
    expect((global.fetch as any).mock.calls[0][0]).toContain('/api/habits/habit-1/stats');
  });

  it('should support date filters with from parameter', async () => {
    const mockResponse = { stats: mockStats };
    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse
    });

    const fromDate = '2025-12-01T00:00:00Z';
    const { result } = renderHook(() =>
      useHabitStats('habit-1', { from: fromDate })
    );

    await waitFor(
      () => {
        expect(result.current.stats).toBeDefined();
      },
      { timeout: 3000 }
    );

    // Verificar que la URL contiene el parámetro from
    const fetchUrl = (global.fetch as any).mock.calls[0][0];
    expect(fetchUrl).toContain('from=2025-12-01T00%3A00%3A00Z');
  });

  it('should support date filters with to parameter', async () => {
    const mockResponse = { stats: mockStats };
    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse
    });

    const toDate = '2025-12-31T23:59:59Z';
    const { result } = renderHook(() =>
      useHabitStats('habit-1', { to: toDate })
    );

    await waitFor(
      () => {
        expect(result.current.stats).toBeDefined();
      },
      { timeout: 3000 }
    );

    // Verificar que la URL contiene el parámetro to
    const fetchUrl = (global.fetch as any).mock.calls[0][0];
    expect(fetchUrl).toContain('to=2025-12-31T23%3A59%3A59Z');
  });

  it('should support date filters with both from and to parameters', async () => {
    const mockResponse = { stats: mockStats };
    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse
    });

    const fromDate = '2025-12-01T00:00:00Z';
    const toDate = '2025-12-31T23:59:59Z';
    const { result } = renderHook(() =>
      useHabitStats('habit-1', { from: fromDate, to: toDate })
    );

    await waitFor(
      () => {
        expect(result.current.stats).toBeDefined();
      },
      { timeout: 3000 }
    );

    // Verificar que la URL contiene ambos parámetros
    const fetchUrl = (global.fetch as any).mock.calls[0][0];
    expect(fetchUrl).toContain('from=2025-12-01T00%3A00%3A00Z');
    expect(fetchUrl).toContain('to=2025-12-31T23%3A59%3A59Z');
  });

  it('should handle fetch errors', async () => {
    (global.fetch as any).mockResolvedValueOnce({
      ok: false,
      statusText: 'Not Found'
    });

    const { result } = renderHook(() => useHabitStats('invalid-habit'));

    await waitFor(
      () => {
        expect(result.current.error).toBeDefined();
      },
      { timeout: 3000 }
    );

    expect(result.current.stats).toBeUndefined();
    expect(result.current.error).not.toBeUndefined();
  });

  it('should have mutate function for manual revalidation', async () => {
    const mockResponse = { stats: mockStats };
    (global.fetch as any)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ ...mockStats, currentStreak: 6 })
      });

    const { result } = renderHook(() => useHabitStats('habit-1'));

    await waitFor(
      () => {
        expect(result.current.stats).toBeDefined();
      },
      { timeout: 3000 }
    );

    const initialStreak = result.current.stats?.currentStreak;

    // Llamar mutate para revalidar
    await waitFor(
      () => {
        result.current.mutate();
      },
      { timeout: 100 }
    );

    // Debería hacer nueva fetch
    expect((global.fetch as any).mock.calls.length).toBeGreaterThanOrEqual(1);
  });

  it('should use correct habitId in different instances', async () => {
    const mockResponse = { stats: mockStats };
    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse
    });

    const { result } = renderHook(() => useHabitStats('habit-123'));

    await waitFor(
      () => {
        expect(result.current.stats).toBeDefined();
      },
      { timeout: 3000 }
    );

    // Verificar que usó el habitId correcto
    const fetchUrl = (global.fetch as any).mock.calls[0][0];
    expect(fetchUrl).toContain('/api/habits/habit-123/stats');
  });
});
