/**
 * @file Utilidades para transformación de datos para gráficos
 * @description Funciones para convertir HabitLog data al formato esperado por Recharts
 */

import type { HabitLog } from '@/types/habits';

export interface ChartDataPoint {
  date: string;
  value: number;
}

/**
 * Transforma un array de HabitLogs en formato de datos para Recharts
 * Agrupa por día o semana según el parámetro groupBy
 *
 * @param logs - Array de HabitLog para transformar
 * @param groupBy - Tipo de agrupación: 'day' o 'week' (default: 'day')
 * @returns Array de puntos de datos para Recharts
 *
 * @example
 * const logs = [
 *   { id: '1', habitId: '1', completedAt: new Date('2025-01-01'), createdAt: new Date() },
 *   { id: '2', habitId: '1', completedAt: new Date('2025-01-02'), createdAt: new Date() },
 * ];
 * const data = transformLogsToChartData(logs, 'day');
 * // Result: [
 * //   { date: '2025-01-01', value: 1 },
 * //   { date: '2025-01-02', value: 1 },
 * // ]
 */
export function transformLogsToChartData(
  logs: HabitLog[],
  groupBy: 'day' | 'week' = 'day'
): ChartDataPoint[] {
  if (!logs || logs.length === 0) {
    return [];
  }

  const groupedData = new Map<string, number>();

  logs.forEach((log) => {
    const date = new Date(log.completedAt);
    let key: string;

    if (groupBy === 'week') {
      // Calcular el lunes de esa semana (ISO 8601)
      const dayOfWeek = date.getDay();
      const diff = date.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
      const monday = new Date(date.setDate(diff));
      key = monday.toISOString().split('T')[0];
    } else {
      // groupBy === 'day'
      key = date.toISOString().split('T')[0];
    }

    groupedData.set(key, (groupedData.get(key) || 0) + 1);
  });

  // Convertir a array y ordenar por fecha
  return Array.from(groupedData.entries())
    .map(([date, value]) => ({ date, value }))
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
}

/**
 * Obtiene la fecha en formato ISO (YYYY-MM-DD) a partir de un Date
 * @param date - Date a convertir
 * @returns String en formato ISO sin la hora
 */
export function getDateKey(date: Date): string {
  return date.toISOString().split('T')[0];
}

/**
 * Calcula el lunes de una semana dada (para agrupación semanal)
 * @param date - Date dentro de la semana
 * @returns Date del lunes de esa semana
 */
export function getWeekStart(date: Date): Date {
  const d = new Date(date);
  const dayOfWeek = d.getDay();
  const diff = d.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
  return new Date(d.setDate(diff));
}
