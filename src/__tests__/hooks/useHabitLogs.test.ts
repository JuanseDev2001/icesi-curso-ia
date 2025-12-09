/**
 * @file Tests para hook useHabitLogs
 * @description Tests unitarios con mock de fetch para hook de crear logs
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useHabitLogs } from '@/hooks/useHabitLogs';
import type { HabitLog } from '@/types/habits';

const mockLog: HabitLog = {
  id: 'log-1',
  habitId: 'habit-1',
  completedAt: new Date('2025-12-09T00:00:00Z'),
  note: 'Sesión productiva',
  createdAt: new Date('2025-12-09T08:15:00Z')
};

describe('useHabitLogs hook', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
  });

  it('should create a check-in successfully', async () => {
    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ log: mockLog })
    });

    const { result } = renderHook(() => useHabitLogs());

    expect(result.current.isLoading).toBe(false);
    expect(result.current.error).toBeNull();

    let createdLog: HabitLog | undefined;
    await act(async () => {
      createdLog = await result.current.createLog('habit-1', {
        note: 'Sesión productiva'
      });
    });

    expect(createdLog).toBeDefined();
    expect(createdLog?.id).toBe('log-1');
    expect(createdLog?.note).toBe('Sesión productiva');

    // Verificar que se llamó a POST correctamente
    const postCalls = (global.fetch as any).mock.calls.filter(
      (call: any[]) => call[1]?.method === 'POST'
    );
    expect(postCalls).toHaveLength(1);
    expect(postCalls[0][0]).toContain('/api/habits/habit-1/logs');
  });

  it('should validate input before sending POST request', async () => {
    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ log: mockLog })
    });

    const { result } = renderHook(() => useHabitLogs());

    // Input inválido (nota muy larga)
    await expect(
      act(async () => {
        return result.current.createLog('habit-1', {
          note: 'A'.repeat(501) // Excede el máximo de 500
        });
      })
    ).rejects.toThrow();

    // No debería haber llamado a fetch
    const postCalls = (global.fetch as any).mock.calls.filter(
      (call: any[]) => call[1]?.method === 'POST'
    );
    expect(postCalls).toHaveLength(0);
  });

  it('should handle 409 conflict (duplicate check-in) with friendly error', async () => {
    (global.fetch as any).mockResolvedValueOnce({
      ok: false,
      status: 409,
      json: async () => ({
        error: 'Check-in already exists for today'
      })
    });

    const { result } = renderHook(() => useHabitLogs());

    let caughtError: Error | undefined;
    await act(async () => {
      try {
        await result.current.createLog('habit-1', { note: 'Test' });
      } catch (err) {
        caughtError = err instanceof Error ? err : new Error(String(err));
      }
    });

    expect(caughtError).toBeDefined();
    expect(caughtError?.message).toBe('Ya completaste este hábito hoy');
  });

  it('should handle other API errors', async () => {
    (global.fetch as any).mockResolvedValueOnce({
      ok: false,
      status: 500,
      json: async () => ({
        error: 'Internal server error'
      })
    });

    const { result } = renderHook(() => useHabitLogs());

    let caughtError: Error | undefined;
    await act(async () => {
      try {
        await result.current.createLog('habit-1');
      } catch (err) {
        caughtError = err instanceof Error ? err : new Error(String(err));
      }
    });

    expect(caughtError).toBeDefined();
    expect(caughtError?.message).not.toBeNull();
  });

  it('should support creating check-in without note', async () => {
    const logWithoutNote: HabitLog = {
      ...mockLog,
      note: null
    };

    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ log: logWithoutNote })
    });

    const { result } = renderHook(() => useHabitLogs());

    let createdLog: HabitLog | undefined;
    await act(async () => {
      createdLog = await result.current.createLog('habit-1');
    });

    expect(createdLog?.note).toBeNull();

    // Verificar que el body no incluye nota
    const [, options] = (global.fetch as any).mock.calls[0];
    const body = JSON.parse(options.body);
    expect(body.note).toBeUndefined();
  });

  it('should set isLoading state correctly', async () => {
    (global.fetch as any).mockImplementationOnce(
      () => new Promise((resolve) => {
        setTimeout(() => {
          resolve({
            ok: true,
            json: async () => ({ log: mockLog })
          });
        }, 100);
      })
    );

    const { result } = renderHook(() => useHabitLogs());

    expect(result.current.isLoading).toBe(false);

    let promise: Promise<HabitLog>;
    act(() => {
      promise = result.current.createLog('habit-1');
    });

    // En la siguiente microtarea, debería estar loading
    await new Promise((resolve) => setTimeout(resolve, 0));

    await act(async () => {
      await promise!;
    });

    expect(result.current.isLoading).toBe(false);
  });
});
