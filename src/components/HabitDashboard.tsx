'use client';

/**
 * @file HabitDashboard Component
 * @description Componente que muestra métricas generales de hábitos y gráficos de progreso
 * Incluye selector de rango de fechas (7/30/90 días) y cálculo de streaks
 */

import { useMemo, useState } from 'react';
import type { HabitLog, Habit } from '@/types/habits';
import { HabitChart } from '@/components/HabitChart';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export interface HabitDashboardProps {
  habit: Habit;
  logs: HabitLog[];
  isLoading?: boolean;
}

interface DashboardMetrics {
  currentStreak: number;
  maxStreak: number;
  completionRate: number;
  totalLogs: number;
}

/**
 * HabitDashboard - Panel de control que muestra métricas y progreso de un hábito
 *
 * Características:
 * - Muestra streak actual y máximo
 * - Porcentaje de completación
 * - Total de logs
 * - Gráfico interactivo del progreso
 * - Selector de rango de fechas (7/30/90 días)
 *
 * @example
 * <HabitDashboard
 *   habit={myHabit}
 *   logs={habitLogs}
 *   isLoading={false}
 * />
 */
export function HabitDashboard({ habit, logs, isLoading = false }: HabitDashboardProps) {
  const [dateRange, setDateRange] = useState<7 | 30 | 90>(7);

  const filteredLogs = useMemo(() => {
    const now = new Date();
    const cutoffDate = new Date(now);
    cutoffDate.setDate(cutoffDate.getDate() - dateRange);

    return logs.filter((log) => new Date(log.completedAt) >= cutoffDate);
  }, [logs, dateRange]);

  const metrics = useMemo(() => calculateMetrics(filteredLogs, dateRange), [filteredLogs, dateRange]);

  if (isLoading) {
    return (
      <div className="w-full space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div
              key={i}
              className="bg-gray-200 rounded-lg h-24 animate-pulse"
              aria-label="Loading metric"
            />
          ))}
        </div>
        <div className="bg-gray-200 rounded-lg h-80 animate-pulse" aria-label="Loading chart" />
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      {/* Título y selector de rango */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{habit.name}</h1>
          {habit.description && <p className="text-gray-600 mt-1">{habit.description}</p>}
        </div>
        <Badge variant="outline" className="h-fit">
          {habit.frequency}
        </Badge>
      </div>

      {/* Controles de rango */}
      <div className="flex gap-2">
        {[7, 30, 90].map((days) => (
          <Button
            key={days}
            variant={dateRange === days ? 'default' : 'outline'}
            size="sm"
            onClick={() => setDateRange(days as 7 | 30 | 90)}
            className="transition-all"
          >
            {days}d
          </Button>
        ))}
      </div>

      {/* Métricas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <MetricCard label="Streak Actual" value={metrics.currentStreak} unit="días" />
        <MetricCard label="Streak Máximo" value={metrics.maxStreak} unit="días" />
        <MetricCard label="Tasa de Completación" value={metrics.completionRate} unit="%" />
        <MetricCard label="Total de Logs" value={metrics.totalLogs} unit="completaciones" />
      </div>

      {/* Gráfico */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <HabitChart
          logs={filteredLogs}
          chartType="line"
          groupBy="day"
          height={300}
          title="Progreso por Día"
        />
      </div>
    </div>
  );
}

/**
 * Componente auxiliar para mostrar métricas individuales
 */
function MetricCard({
  label,
  value,
  unit,
}: {
  label: string;
  value: string | number;
  unit: string;
}) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4">
      <p className="text-sm font-medium text-gray-600">{label}</p>
      <p className="text-3xl font-bold text-gray-900 mt-2">{value}</p>
      <p className="text-xs text-gray-500 mt-1">{unit}</p>
    </div>
  );
}

/**
 * Calcula métricas del hábito basadas en logs
 */
function calculateMetrics(logs: HabitLog[], dayRange: number): DashboardMetrics {
  const totalLogs = logs.length;

  // Streak actual: contar días consecutivos hacia atrás
  const currentStreak = calculateCurrentStreak(logs);

  // Streak máximo: encontrar el período más largo consecutivo en todos los datos
  const maxStreak = calculateMaxStreak(logs);

  // Tasa de completación: (días con al menos 1 completación / días en rango) * 100
  const completionRate = calculateCompletionRate(logs, dayRange);

  return {
    currentStreak,
    maxStreak,
    completionRate,
    totalLogs,
  };
}

/**
 * Calcula el streak actual (días consecutivos hasta hoy)
 */
function calculateCurrentStreak(logs: HabitLog[]): number {
  if (logs.length === 0) return 0;

  // Obtener fechas únicas ordenadas de más reciente a más antigua
  const uniqueDates = [...new Set(logs.map((log) => getDateKey(log.completedAt)))].sort().reverse();

  if (uniqueDates.length === 0) return 0;

  const today = getDateKey(new Date());
  let streak = 0;
  const currentDate = new Date(today);

  for (let i = 0; i < 365; i++) {
    const checkDate = getDateKey(currentDate);
    if (uniqueDates.includes(checkDate)) {
      streak++;
      currentDate.setDate(currentDate.getDate() - 1);
    } else {
      break;
    }
  }

  return streak;
}

/**
 * Calcula el streak máximo de toda la historia
 */
function calculateMaxStreak(logs: HabitLog[]): number {
  if (logs.length === 0) return 0;

  const uniqueDates = [...new Set(logs.map((log) => getDateKey(log.completedAt)))].sort();

  let maxStreak = 1;
  let currentStreak = 1;

  for (let i = 1; i < uniqueDates.length; i++) {
    const prevDate = new Date(uniqueDates[i - 1]);
    const currDate = new Date(uniqueDates[i]);
    const diffDays = Math.floor(
      (currDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (diffDays === 1) {
      currentStreak++;
      maxStreak = Math.max(maxStreak, currentStreak);
    } else {
      currentStreak = 1;
    }
  }

  return maxStreak;
}

/**
 * Calcula la tasa de completación en el período dado
 */
function calculateCompletionRate(logs: HabitLog[], dayRange: number): number {
  if (logs.length === 0) return 0;

  const uniqueDates = new Set(logs.map((log) => getDateKey(log.completedAt)));
  const daysWithCompletion = uniqueDates.size;

  // Redondear a máximo dayRange
  const rate = Math.round((daysWithCompletion / dayRange) * 100);
  return Math.min(rate, 100);
}

/**
 * Obtiene la clave de fecha en formato YYYY-MM-DD
 */
function getDateKey(date: Date): string {
  return date.toISOString().split('T')[0];
}
