/**
 * @file Funciones de cálculo de estadísticas de hábitos
 * @description Implementa funciones puras para calcular rachas, tasas de completitud
 * y próximas fechas esperadas. Todas las funciones son determinísticas y testeable.
 */

import type { HabitLog, HabitFrequency, Habit } from '@/types/habits';

/**
 * Obtiene el inicio del día (00:00:00) en la zona horaria local
 *
 * @param {Date} date - Fecha a procesar
 * @returns {Date} - Inicio del día
 *
 * @example
 * getStartOfDay(new Date('2025-12-09T15:30:00Z')) // 2025-12-09T00:00:00Z
 */
export function getStartOfDay(date: Date): Date {
  const newDate = new Date(date);
  newDate.setUTCHours(0, 0, 0, 0);
  return newDate;
}

/**
 * Suma días a una fecha
 *
 * @param {Date} date - Fecha base
 * @param {number} days - Cantidad de días a sumar (puede ser negativo)
 * @returns {Date} - Nueva fecha
 *
 * @example
 * addDays(new Date('2025-12-09'), 7) // 2025-12-16
 */
export function addDays(date: Date, days: number): Date {
  const newDate = new Date(date);
  newDate.setDate(newDate.getDate() + days);
  return newDate;
}

/**
 * Suma semanas a una fecha
 *
 * @param {Date} date - Fecha base
 * @param {number} weeks - Cantidad de semanas a sumar (puede ser negativo)
 * @returns {Date} - Nueva fecha
 *
 * @example
 * addWeeks(new Date('2025-12-09'), 1) // 2025-12-16
 */
export function addWeeks(date: Date, weeks: number): Date {
  return addDays(date, weeks * 7);
}

/**
 * Calcula la racha actual de un hábito
 *
 * Una racha es una secuencia continua de días/semanas completados.
 * Para hábitos diarios: cuenta días consecutivos con check-in
 * Para hábitos semanales: cuenta semanas consecutivas con al menos 1 check-in
 *
 * Algoritmo:
 * 1. Ordena logs por completedAt (descendente)
 * 2. Comienza desde hoy/esta semana
 * 3. Cuenta hacia atrás mientras hay check-ins consecutivos
 * 4. Se rompe la racha si falta un período
 *
 * @param {HabitLog[]} logs - Array de logs del hábito
 * @param {HabitFrequency} frequency - Frecuencia del hábito
 * @param {Date} [referenceDate] - Fecha de referencia (default: hoy)
 * @returns {number} - Número de días/semanas en racha actual (0 si no hay racha)
 *
 * @example
 * // Hábito diario con logs en días consecutivos
 * const logs = [
 *   { completedAt: '2025-12-09T00:00:00Z' },
 *   { completedAt: '2025-12-08T00:00:00Z' },
 *   { completedAt: '2025-12-07T00:00:00Z' }
 * ];
 * calculateCurrentStreak(logs, 'daily') // 3
 *
 * @example
 * // Hábito diario con un día faltante (racha rota)
 * const logs = [
 *   { completedAt: '2025-12-09T00:00:00Z' },
 *   { completedAt: '2025-12-07T00:00:00Z' } // Falta 2025-12-08
 * ];
 * calculateCurrentStreak(logs, 'daily') // 1 (solo cuenta hoy)
 */
export function calculateCurrentStreak(
  logs: HabitLog[],
  frequency: HabitFrequency,
  referenceDate: Date = new Date()
): number {
  if (logs.length === 0) return 0;

  // Ordena logs descendentes por fecha completada
  const sortedLogs = [...logs].sort(
    (a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime()
  );

  const refStart = getStartOfDay(referenceDate);
  let streak = 0;
  let currentPeriod = frequency === 'daily' ? refStart : getStartOfWeek(refStart);

  for (const log of sortedLogs) {
    const logStart = getStartOfDay(new Date(log.completedAt));
    const logPeriod = frequency === 'daily' ? logStart : getStartOfWeek(logStart);

    // Ignorar logs futuros
    if (logPeriod > currentPeriod) {
      continue;
    }

    // Si el log está en el período esperado, incrementa racha
    if (logPeriod.getTime() === currentPeriod.getTime()) {
      streak++;
      // Mueve al período anterior
      currentPeriod = frequency === 'daily' ? addDays(currentPeriod, -1) : addWeeks(currentPeriod, -1);
    } else {
      // Racha rota
      break;
    }
  }

  return streak;
}

/**
 * Calcula la racha máxima histórica de un hábito
 *
 * Recorre todos los logs ordenados por fecha y calcula todas las rachas,
 * retornando la más larga encontrada.
 *
 * @param {HabitLog[]} logs - Array de logs del hábito
 * @param {HabitFrequency} frequency - Frecuencia del hábito
 * @returns {number} - Número máximo de días/semanas consecutivos (0 si no hay logs)
 *
 * @example
 * const logs = [
 *   { completedAt: '2025-12-01T00:00:00Z' },
 *   { completedAt: '2025-12-02T00:00:00Z' },
 *   { completedAt: '2025-12-03T00:00:00Z' },
 *   { completedAt: '2025-12-05T00:00:00Z' }, // Gap aquí
 *   { completedAt: '2025-12-06T00:00:00Z' },
 *   { completedAt: '2025-12-07T00:00:00Z' }
 * ];
 * calculateMaxStreak(logs, 'daily') // 3 (primera racha más larga)
 */
export function calculateMaxStreak(logs: HabitLog[], frequency: HabitFrequency): number {
  if (logs.length === 0) return 0;

  // Ordena logs ascendentes por fecha completada
  const sortedLogs = [...logs].sort(
    (a, b) => new Date(a.completedAt).getTime() - new Date(b.completedAt).getTime()
  );

  let maxStreak = 1;
  let currentStreak = 1;
  let previousPeriod = frequency === 'daily' 
    ? getStartOfDay(new Date(sortedLogs[0].completedAt))
    : getStartOfWeek(getStartOfDay(new Date(sortedLogs[0].completedAt)));

  for (let i = 1; i < sortedLogs.length; i++) {
    const currentLogDate = getStartOfDay(new Date(sortedLogs[i].completedAt));
    const currentPeriod = frequency === 'daily'
      ? currentLogDate
      : getStartOfWeek(currentLogDate);

    // Ignorar duplicados en el mismo período
    if (currentPeriod.getTime() === previousPeriod.getTime()) {
      continue;
    }

    const expectedNextPeriod = frequency === 'daily'
      ? addDays(previousPeriod, 1)
      : addWeeks(previousPeriod, 1);

    if (currentPeriod.getTime() === expectedNextPeriod.getTime()) {
      // Período consecutivo
      currentStreak++;
    } else {
      // Período diferente (posible gap)
      maxStreak = Math.max(maxStreak, currentStreak);
      currentStreak = 1;
    }

    previousPeriod = currentPeriod;
  }

  return Math.max(maxStreak, currentStreak);
}

/**
 * Calcula la tasa de completitud de un hábito
 *
 * Retorna un número entre 0 y 1 representando el porcentaje de días/semanas
 * donde el hábito fue completado versus el total esperado desde creación.
 *
 * Cálculo:
 * - Obtiene el rango de tiempo desde creación del hábito hasta hoy
 * - Cuenta períodos esperados (días o semanas según frequency)
 * - Cuenta períodos completados (con al menos 1 log)
 * - Retorna: completados / esperados
 *
 * @param {HabitLog[]} logs - Array de logs del hábito
 * @param {Habit} habit - Objeto del hábito (para obtener createdAt)
 * @param {Date} [referenceDate] - Fecha de referencia (default: hoy)
 * @returns {number} - Tasa de completitud 0-1 (0.83 = 83%)
 *
 * @example
 * const habit = { createdAt: new Date('2025-12-01T00:00:00Z'), frequency: 'daily' };
 * const logs = [
 *   { completedAt: '2025-12-01T00:00:00Z' },
 *   { completedAt: '2025-12-02T00:00:00Z' },
 *   { completedAt: '2025-12-04T00:00:00Z' }
 * ];
 * // De 4 días esperados (1,2,3,4), completó 3: 3/4 = 0.75
 * calculateCompletionRate(logs, habit) // 0.75
 */
export function calculateCompletionRate(logs: HabitLog[], habit: Habit, referenceDate: Date = new Date()): number {
  const createdDate = getStartOfDay(new Date(habit.createdAt));
  const today = getStartOfDay(referenceDate);

  if (createdDate.getTime() === today.getTime()) {
    // Mismo día, considerar como 100% si hay al menos 1 log
    return logs.length > 0 ? 1 : 0;
  }

  // Calcula número de períodos esperados
  let expectedPeriods = 0;
  let currentPeriodStart = createdDate;

  if (habit.frequency === 'daily') {
    while (currentPeriodStart <= today) {
      expectedPeriods++;
      currentPeriodStart = addDays(currentPeriodStart, 1);
    }
  } else {
    // weekly
    while (currentPeriodStart <= today) {
      expectedPeriods++;
      currentPeriodStart = addWeeks(currentPeriodStart, 1);
    }
  }

  if (expectedPeriods === 0) return 0;

  // Cuenta períodos completados (sin duplicados)
  const completedPeriods = new Set<number>();

  for (const log of logs) {
    const logDate = getStartOfDay(new Date(log.completedAt));

    if (logDate >= createdDate && logDate <= today) {
      const periodKey = habit.frequency === 'daily'
        ? logDate.getTime()
        : getStartOfWeek(logDate).getTime();
      completedPeriods.add(periodKey);
    }
  }

  return completedPeriods.size / expectedPeriods;
}

/**
 * Obtiene el inicio de la semana (lunes 00:00:00)
 *
 * Calcula cuántos días atrás es lunes de la fecha dada y retorna ese día
 * a las 00:00:00.
 *
 * @param {Date} date - Fecha dentro de la semana
 * @returns {Date} - Inicio de la semana (lunes 00:00:00)
 *
 * @example
 * getStartOfWeek(new Date('2025-12-10T15:30:00Z')) // 2025-12-08T00:00:00Z (lunes)
 */
export function getStartOfWeek(date: Date): Date {
  const newDate = new Date(date);
  const day = newDate.getUTCDay();
  // Convierte domingo (0) a 6, mantiene otros días igual
  const diff = day === 0 ? 6 : day - 1;
  newDate.setUTCDate(newDate.getUTCDate() - diff);
  newDate.setUTCHours(0, 0, 0, 0);
  return newDate;
}

/**
 * Calcula la próxima fecha esperada de check-in
 *
 * Para hábitos diarios: retorna mañana a las 00:00
 * Para hábitos semanales: retorna el próximo lunes a las 00:00
 *
 * Si ya hay un check-in hoy/esta semana, retorna la fecha después de esa.
 *
 * @param {HabitLog[]} logs - Array de logs del hábito
 * @param {HabitFrequency} frequency - Frecuencia del hábito
 * @param {Date} [referenceDate] - Fecha de referencia (default: hoy)
 * @returns {Date | null} - Próxima fecha esperada, o null si no se puede determinar
 *
 * @example
 * const today = new Date('2025-12-09T00:00:00Z'); // martes
 * getNextExpectedDate([], 'daily', today) // 2025-12-10T00:00:00Z (miércoles)
 *
 * @example
 * const today = new Date('2025-12-09T00:00:00Z'); // martes
 * getNextExpectedDate([], 'weekly', today) // 2025-12-15T00:00:00Z (próximo lunes)
 */
export function getNextExpectedDate(
  logs: HabitLog[],
  frequency: HabitFrequency,
  referenceDate: Date = new Date()
): Date | null {
  const refStart = getStartOfDay(referenceDate);

  if (frequency === 'daily') {
    // Para daily, próxima fecha es mañana
    return addDays(refStart, 1);
  } else {
    // Para weekly, próxima fecha es el próximo lunes después de esta semana
    const weekStart = getStartOfWeek(refStart);
    const weekEnd = addDays(weekStart, 6); // domingo de esta semana

    // Si hoy es dentro de esta semana, próxima es siguiente lunes
    if (refStart >= weekStart && refStart <= weekEnd) {
      return addDays(weekEnd, 1);
    }

    // Si es después de esta semana, próximo lunes es el siguiente
    return addWeeks(weekStart, 1);
  }
}
