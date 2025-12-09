/**
 * @file Custom hook para leer estadísticas de hábitos con SWR
 * @description Hook que proporciona lectura de estadísticas con soporte para filtros temporales
 */

'use client';

import useSWR from 'swr';
import type { HabitStats } from '@/types/habits';

interface UseHabitStatsOptions {
  from?: string; // ISO 8601 date string
  to?: string; // ISO 8601 date string
}

/**
 * Hook para obtener estadísticas de un hábito
 *
 * Proporciona:
 * - Lectura de estadísticas con SWR
 * - Soporte para filtros temporales (from/to)
 * - Revalidación automática en focus/reconnect
 * - Estados de carga y error
 *
 * @param {string} habitId - ID del hábito
 * @param {UseHabitStatsOptions} options - Opciones de filtrado
 * @returns {Object} Objeto con datos de estadísticas
 * @returns {HabitStats | undefined} stats - Estadísticas del hábito
 * @returns {boolean} isLoading - Estado de carga
 * @returns {Error | undefined} error - Error si ocurre
 * @returns {Function} mutate - Función manual de revalidación
 *
 * @example
 * ```typescript
 * const { stats, isLoading, error } = useHabitStats('habit-1', {
 *   from: '2025-12-01T00:00:00Z',
 *   to: '2025-12-31T23:59:59Z'
 * });
 * ```
 */
export function useHabitStats(habitId: string, options?: UseHabitStatsOptions) {
  // Construir URL con query params
  const queryParams = new URLSearchParams();
  if (options?.from) queryParams.append('from', options.from);
  if (options?.to) queryParams.append('to', options.to);

  const url = queryParams.toString()
    ? `/api/habits/${habitId}/stats?${queryParams.toString()}`
    : `/api/habits/${habitId}/stats`;

  const { data, error, isLoading, mutate } = useSWR<{ stats: HabitStats }>(
    url,
    async (url) => {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Failed to fetch habit stats: ${response.statusText}`);
      }
      return response.json();
    },
    {
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
      dedupingInterval: 2000
    }
  );

  const stats = data?.stats;

  return {
    stats,
    isLoading,
    error,
    mutate
  };
}
