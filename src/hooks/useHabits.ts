/**
 * @file Custom hook para gestión de hábitos con SWR
 * @description Hook que proporciona lectura y mutaciones de hábitos con optimistic updates
 */

'use client';

import useSWR from 'swr';
import type { Habit } from '@/types/habits';
import { createHabitSchema } from '@/lib/validations';
import type { z } from 'zod';

type CreateHabitInput = z.infer<typeof createHabitSchema>;

/**
 * Hook para gestionar hábitos
 *
 * Proporciona:
 * - Lectura de lista de hábitos con SWR
 * - Crear hábito con optimistic update
 * - Eliminar hábito con optimistic update
 * - Rollback automático en caso de error
 *
 * @returns {Object} Objeto con datos de hábitos y funciones de mutación
 * @returns {Habit[] | undefined} habits - Lista de hábitos (undefined durante carga)
 * @returns {boolean} isLoading - Estado de carga inicial
 * @returns {Error | undefined} error - Error de fetch (si existe)
 * @returns {Function} createHabit - Función para crear nuevo hábito
 * @returns {Function} deleteHabit - Función para eliminar hábito
 * @returns {Function} mutate - Función manual de revalidación
 *
 * @example
 * ```typescript
 * const { habits, isLoading, error, createHabit, deleteHabit } = useHabits();
 *
 * // Crear hábito
 * await createHabit({ name: 'Meditar', frequency: 'daily' });
 *
 * // Eliminar hábito
 * await deleteHabit('habit-id');
 * ```
 */
export function useHabits() {
  const { data, error, isLoading, mutate } = useSWR<{ habits: Habit[] }>(
    '/api/habits',
    async (url) => {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Failed to fetch habits: ${response.statusText}`);
      }
      return response.json();
    },
    {
      // Usar configuración global de SWR definida en layout.tsx
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
      dedupingInterval: 2000
    }
  );

  const habits = data?.habits;

  /**
   * Crea un nuevo hábito con optimistic update
   *
   * @param {CreateHabitInput} input - Datos del nuevo hábito
   * @returns {Promise<Habit>} El hábito creado
   *
   * @throws Error si la validación falla o la API retorna error
   */
  const createHabit = async (input: CreateHabitInput): Promise<Habit> => {
    // Validar input
    const validatedInput = createHabitSchema.parse(input);

    // Generar ID temporal para optimistic update
    const tempHabit: Habit = {
      id: `temp-${Date.now()}`,
      name: validatedInput.name,
      description: validatedInput.description || '',
      frequency: validatedInput.frequency,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    // Optimistic update: agregar inmediatamente a UI
    mutate(
      (current) => {
        if (!current || !current.habits || !Array.isArray(current.habits)) {
          return current;
        }
        return {
          habits: [tempHabit, ...current.habits]
        };
      },
      false // No revalidar contra API inmediatamente
    );

    try {
      const response = await fetch('/api/habits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validatedInput)
      });

      if (!response.ok) {
        throw new Error(`Failed to create habit: ${response.statusText}`);
      }

      const result = await response.json();
      const createdHabit: Habit = result.habit;

      // Revalidar con hábito real desde servidor
      await mutate(
        (current) => {
          if (!current || !current.habits || !Array.isArray(current.habits)) {
            return current;
          }
          return {
            habits: current.habits.map((h) =>
              h && h.id === tempHabit.id ? createdHabit : h
            ).filter(Boolean) as Habit[]
          };
        },
        false
      );

      return createdHabit;
    } catch (err) {
      // Rollback: revalidar desde servidor para restaurar estado
      mutate();
      throw err;
    }
  };

  /**
   * Elimina un hábito con optimistic update
   *
   * @param {string} habitId - ID del hábito a eliminar
   * @returns {Promise<void>}
   *
   * @throws Error si la API retorna error
   */
  const deleteHabit = async (habitId: string): Promise<void> => {
    // Guardar estado actual para rollback
    const previousHabits = habits;

    // Optimistic update: remover inmediatamente de UI
    mutate(
      (current) => {
        if (!current || !current.habits || !Array.isArray(current.habits)) {
          return current;
        }
        return {
          habits: current.habits.filter((h) => h && h.id !== habitId)
        };
      },
      false
    );

    try {
      const response = await fetch(`/api/habits/${habitId}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        throw new Error(`Failed to delete habit: ${response.statusText}`);
      }

      // Mantener UI actualizada (ya fue removido en optimistic update)
    } catch (err) {
      // Rollback: restaurar lista anterior
      if (previousHabits) {
        mutate(
          {
            habits: previousHabits
          },
          false
        );
      }
      throw err;
    }
  };

  return {
    habits,
    isLoading,
    error,
    createHabit,
    deleteHabit,
    mutate
  };
}
