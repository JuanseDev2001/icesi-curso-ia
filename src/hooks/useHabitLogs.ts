/**
 * @file Custom hook para crear logs de hábitos
 * @description Hook que proporciona mutación para crear check-ins con validación
 */

'use client';

import { useCallback, useState } from 'react';
import type { HabitLog } from '@/types/habits';
import { createLogSchema } from '@/lib/validations';
import type { z } from 'zod';

type CreateLogInput = z.infer<typeof createLogSchema>;

/**
 * Hook para crear logs (check-ins) de hábitos
 *
 * Proporciona:
 * - Mutación para crear check-in con validación
 * - Manejo de errores 409 (duplicado) con mensaje amigable
 * - Tipado completo con TypeScript
 *
 * @returns {Object} Objeto con función createLog y estado de loading
 * @returns {Function} createLog - Función para crear check-in (habitId, input?) => Promise<HabitLog>
 * @returns {boolean} isLoading - Estado de carga durante creación
 * @returns {Error | null} error - Error si ocurre
 *
 * @example
 * ```typescript
 * const { createLog, isLoading, error } = useHabitLogs();
 *
 * await createLog('habit-id', { note: 'Sesión productiva' });
 * ```
 */
export function useHabitLogs() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  /**
   * Crea un nuevo log (check-in) para un hábito
   *
   * @param {string} habitId - ID del hábito
   * @param {CreateLogInput} input - Datos del check-in (nota opcional)
   * @returns {Promise<HabitLog>} El log creado
   *
   * @throws Error si la validación falla o la API retorna error
   */
  const createLog = useCallback(
    async (habitId: string, input?: CreateLogInput): Promise<HabitLog> => {
      try {
        setIsLoading(true);
        setError(null);

        // Validar input con Zod
        const validatedInput = createLogSchema.parse(input || {});

        // Llamar API
        const response = await fetch(`/api/habits/${habitId}/logs`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(validatedInput)
        });

        if (!response.ok) {
          const errorData = await response.json();
          const err = new Error(
            response.status === 409
              ? 'Ya completaste este hábito hoy'
              : errorData.error || 'Failed to create check-in'
          );
          setError(err);
          throw err;
        }

        const result = await response.json();
        const log: HabitLog = result.log;

        return log;
      } catch (err) {
        const error = err instanceof Error ? err : new Error('Unknown error');
        setError(error);
        throw error;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  return {
    createLog,
    isLoading,
    error
  };
}
