'use client';

/**
 * @file HabitChart Component
 * @description Componente que renderiza un gráfico de líneas o barras usando Recharts
 * Muestra datos de logs de hábitos a lo largo del tiempo
 */

import { useMemo } from 'react';
import {
  LineChart,
  BarChart,
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import type { HabitLog } from '@/types/habits';
import { transformLogsToChartData } from '@/lib/chartUtils';

export interface HabitChartProps {
  logs: HabitLog[];
  chartType?: 'line' | 'bar';
  groupBy?: 'day' | 'week';
  height?: number;
  title?: string;
}

/**
 * HabitChart - Componente que visualiza datos de hábitos en un gráfico
 *
 * Características:
 * - Soporta gráficos de línea y barras
 * - Agrupación por día o semana
 * - Responsive y adaptable a diferentes tamaños
 * - Manejo de estados vacíos y de error
 *
 * @example
 * <HabitChart
 *   logs={habitLogs}
 *   chartType="line"
 *   groupBy="day"
 *   height={300}
 *   title="Completiones por día"
 * />
 */
export function HabitChart({
  logs,
  chartType = 'line',
  groupBy = 'day',
  height = 300,
  title,
}: HabitChartProps) {
  const chartData = useMemo(() => transformLogsToChartData(logs, groupBy), [logs, groupBy]);

  // Empty state
  if (!chartData || chartData.length === 0) {
    return (
      <div className="w-full flex items-center justify-center rounded-lg border border-gray-200 bg-gray-50 p-8">
        <div className="text-center">
          <p className="text-sm font-medium text-gray-600">No hay datos disponibles</p>
          <p className="text-xs text-gray-500 mt-1">
            {groupBy === 'week'
              ? 'Completa algunos hábitos para ver el progreso semanal'
              : 'Completa algunos hábitos para ver el progreso diario'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      {title && <h3 className="text-lg font-semibold text-gray-900 mb-4">{title}</h3>}
      <ResponsiveContainer width="100%" height={height}>
        {chartType === 'bar' ? (
          <BarChart data={chartData} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis />
            <Tooltip
              contentStyle={{
                backgroundColor: '#fff',
                border: '1px solid #ccc',
                borderRadius: '4px',
              }}
              formatter={(value) => [value, 'Completaciones']}
              labelFormatter={(label) => `Fecha: ${label}`}
            />
            <Legend />
            <Bar dataKey="value" fill="#3b82f6" name="Completaciones" />
          </BarChart>
        ) : (
          <LineChart data={chartData} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis />
            <Tooltip
              contentStyle={{
                backgroundColor: '#fff',
                border: '1px solid #ccc',
                borderRadius: '4px',
              }}
              formatter={(value) => [value, 'Completaciones']}
              labelFormatter={(label) => `Fecha: ${label}`}
            />
            <Legend />
            <Line
              type="monotone"
              dataKey="value"
              stroke="#3b82f6"
              dot={{ fill: '#3b82f6', r: 4 }}
              activeDot={{ r: 6 }}
              name="Completaciones"
            />
          </LineChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}
