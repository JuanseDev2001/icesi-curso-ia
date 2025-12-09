/**
 * @file Tests para hook useHabits
 * @description Tests unitarios con mock de fetch para SWR hook de hábitos
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { useHabits } from '@/hooks/useHabits';
import type { Habit } from '@/types/habits';

const mockHabit: Habit = {
  id: 'habit-1',
  name: 'Meditar',
  description: 'Meditar 10 minutos',
  frequency: 'daily',
  createdAt: new Date('2025-12-01T00:00:00Z'),
  updatedAt: new Date('2025-12-01T00:00:00Z')
};

const mockHabit2: Habit = {
  id: 'habit-2',
  name: 'Ejercicio',
  description: 'Hacer ejercicio 30 minutos',
  frequency: 'daily',
  createdAt: new Date('2025-12-02T00:00:00Z'),
  updatedAt: new Date('2025-12-02T00:00:00Z')
};

describe('useHabits hook', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
  });

  afterEach(() => {
    // Limpiar cache de SWR entre tests
    vi.clearAllMocks();
  });

  it('should fetch habits successfully on mount', async () => {
    const mockResponse = { habits: [mockHabit, mockHabit2] };
    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse
    });

    const { result } = renderHook(() => useHabits());

    // Inicialmente debe ser undefined (cargando)
    expect(result.current.habits).toBeUndefined();
    expect(result.current.isLoading).toBe(true);

    // Esperar a que SWR complete la fetch
    await waitFor(
      () => {
        expect(result.current.habits).toBeDefined();
      },
      { timeout: 3000 }
    );

    expect(result.current.habits).toHaveLength(2);
    expect(result.current.error).toBeUndefined();
    expect((global.fetch as any).mock.calls[0][0]).toContain('/api/habits');
  });

  it('should validate input before sending POST request', async () => {
    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ habits: [] })
    });

    const { result } = renderHook(() => useHabits());

    await waitFor(
      () => {
        expect(result.current.habits).toBeDefined();
      },
      { timeout: 3000 }
    );

    // Input inválido (frequency incorrecta)
    await expect(
      act(async () => {
        return result.current.createHabit({
          name: 'Test',
          frequency: 'invalid' as any
        });
      })
    ).rejects.toThrow();

    // No debería haber llamado a fetch POST
    const postCalls = (global.fetch as any).mock.calls.filter(
      (call: any[]) => call[1]?.method === 'POST'
    );
    expect(postCalls).toHaveLength(0);
  });

  it('should call createHabit with valid input and hit POST endpoint', async () => {
    const createResponse = { habit: mockHabit };
    
    // Establecer mocks ANTES de renderizar
    (global.fetch as any)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ habits: [] })
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => createResponse
      });

    const { result } = renderHook(() => useHabits());

    await waitFor(
      () => {
        expect(result.current.habits).toBeDefined();
      },
      { timeout: 3000 }
    );

    await act(async () => {
      await result.current.createHabit({
        name: 'Meditar',
        description: 'Meditar 10 minutos',
        frequency: 'daily'
      });
    });

    // Debería haber hecho POST a /api/habits
    const postCalls = (global.fetch as any).mock.calls.filter(
      (call: any[]) =>
        call[1]?.method === 'POST' && call[0].includes('/api/habits')
    );
    expect(postCalls).toHaveLength(1);
    
    // Verificar que el body del POST tiene el input correcto
    const [url, options] = postCalls[0];
    expect(url).toBe('/api/habits');
    const body = JSON.parse(options.body);
    expect(body.name).toBe('Meditar');
    expect(body.description).toBe('Meditar 10 minutos');
    expect(body.frequency).toBe('daily');
  });

  it('should call deleteHabit with valid habitId and hit DELETE endpoint', async () => {
    (global.fetch as any)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ habits: [mockHabit, mockHabit2] })
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 204
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ habits: [mockHabit2] })
      });

    const { result, unmount } = renderHook(() => useHabits());

    await waitFor(
      () => {
        expect(result.current.habits).toBeDefined();
      },
      { timeout: 3000 }
    );

    await act(async () => {
      await result.current.deleteHabit('habit-1');
    });

    // Debería haber hecho DELETE
    const deleteCalls = (global.fetch as any).mock.calls.filter(
      (call: any[]) =>
        call[1]?.method === 'DELETE' && call[0].includes('/api/habits/habit-1')
    );
    expect(deleteCalls).toHaveLength(1);
    
    // Unmount para evitar unhandled rejections de SWR
    unmount();
  });

  it('should have mutate function for manual revalidation', async () => {
    (global.fetch as any)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ habits: [mockHabit] })
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ habits: [mockHabit, mockHabit2] })
      });

    const { result } = renderHook(() => useHabits());

    await waitFor(
      () => {
        expect(result.current.habits).toBeDefined();
      },
      { timeout: 3000 }
    );

    const initialCallCount = (global.fetch as any).mock.calls.length;

    // Llamar mutate para revalidar
    await act(async () => {
      await result.current.mutate();
    });

    // Debería hacer nueva fetch
    expect((global.fetch as any).mock.calls.length).toBeGreaterThan(
      initialCallCount
    );
  });
});
