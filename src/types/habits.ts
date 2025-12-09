/**
 * @file Tipos de dominio para el Sistema de Seguimiento de Hábitos
 * @description Define interfaces TypeScript para Habit, HabitLog y HabitStats
 * con documentación JSDoc completa. Estos tipos son compartidos entre
 * frontend y backend para type-safety completo.
 */

/**
 * Frecuencia con la que se puede completar un hábito
 * @type {('daily' | 'weekly')}
 */
export type HabitFrequency = 'daily' | 'weekly';

/**
 * Representa un hábito que el usuario quiere rastrear
 *
 * @interface Habit
 * @property {string} id - Identificador único (CUID)
 * @property {string} name - Nombre del hábito (requerido, 1-100 caracteres)
 * @property {string | null} description - Descripción opcional (máx 500 caracteres)
 * @property {HabitFrequency} frequency - Frecuencia del hábito (daily | weekly)
 * @property {Date} createdAt - Timestamp de creación (auto-generado)
 * @property {Date} updatedAt - Timestamp de última actualización (auto-actualizado)
 *
 * @example
 * const habit: Habit = {
 *   id: 'ckl1b3q0z0000qz9w8z8z8z8z',
 *   name: 'Meditar 10 minutos',
 *   description: 'Práctica de mindfulness al despertar',
 *   frequency: 'daily',
 *   createdAt: new Date('2025-12-01T08:00:00Z'),
 *   updatedAt: new Date('2025-12-01T08:00:00Z')
 * }
 */
export interface Habit {
  id: string;
  name: string;
  description: string | null;
  frequency: HabitFrequency;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Entrada de check-in para un hábito específico
 *
 * Representa un punto en el tiempo donde el usuario completó un hábito.
 * Tiene unicidad de (habitId, completedAt) para prevenir duplicados.
 *
 * @interface HabitLog
 * @property {string} id - Identificador único (CUID)
 * @property {string} habitId - Referencia al Habit padre (FK)
 * @property {Date} completedAt - Timestamp cuando se completó (redondeado a inicio del día para daily)
 * @property {string | null} note - Nota opcional sobre este check-in específico
 * @property {Date} createdAt - Timestamp de creación del registro (para auditoría)
 *
 * @example
 * const log: HabitLog = {
 *   id: 'ckl2c4r1a0001qz9w9y9y9y9y',
 *   habitId: 'ckl1b3q0z0000qz9w8z8z8z8z',
 *   completedAt: new Date('2025-12-09T00:00:00Z'),
 *   note: 'Sesión muy relajante hoy',
 *   createdAt: new Date('2025-12-09T08:15:00Z')
 * }
 */
export interface HabitLog {
  id: string;
  habitId: string;
  completedAt: Date;
  note: string | null;
  createdAt: Date;
}

/**
 * Estadísticas calculadas de un hábito
 *
 * Este tipo representa información derivada calculada a partir de un Habit y sus HabitLogs.
 * Se calcula on-read (no se almacena en BD) para mantener data siempre actualizada.
 *
 * @interface HabitStats
 * @property {string} habitId - Referencia al hábito
 * @property {number} currentStreak - Racha actual (días/semanas consecutivas completadas)
 * @property {number} maxStreak - Racha máxima histórica
 * @property {number} completionRate - Tasa de completitud (0-1, ejemplo: 0.83 = 83%)
 * @property {Date | null} nextExpectedDate - Próxima fecha esperada de check-in
 * @property {number} totalLogs - Número total de check-ins registrados
 *
 * @example
 * const stats: HabitStats = {
 *   habitId: 'ckl1b3q0z0000qz9w8z8z8z8z',
 *   currentStreak: 5,
 *   maxStreak: 12,
 *   completionRate: 0.83,
 *   nextExpectedDate: new Date('2025-12-10T00:00:00Z'),
 *   totalLogs: 30
 * }
 */
export interface HabitStats {
  habitId: string;
  currentStreak: number;
  maxStreak: number;
  completionRate: number;
  nextExpectedDate: Date | null;
  totalLogs: number;
}

/**
 * Input para crear un nuevo hábito
 *
 * @interface CreateHabitInput
 * @property {string} name - Nombre del hábito (requerido)
 * @property {string | undefined} description - Descripción opcional
 * @property {HabitFrequency} frequency - Frecuencia del hábito
 */
export interface CreateHabitInput {
  name: string;
  description?: string;
  frequency: HabitFrequency;
}

/**
 * Input para crear un check-in
 *
 * @interface CreateLogInput
 * @property {string | undefined} note - Nota opcional
 */
export interface CreateLogInput {
  note?: string;
}

/**
 * Response de API con error
 *
 * @interface ErrorResponse
 * @property {string} error - Mensaje de error descriptivo
 * @property {string | undefined} details - Detalles adicionales
 */
export interface ErrorResponse {
  error: string;
  details?: string;
}

/**
 * Response de API de crear hábito
 *
 * @interface CreateHabitResponse
 * @property {Habit} habit - Hábito creado
 */
export interface CreateHabitResponse {
  habit: Habit;
}

/**
 * Response de API de listar hábitos
 *
 * @interface ListHabitsResponse
 * @property {Habit[]} habits - Array de hábitos
 */
export interface ListHabitsResponse {
  habits: Habit[];
}

/**
 * Response de API de crear log
 *
 * @interface CreateLogResponse
 * @property {HabitLog} log - Log creado
 */
export interface CreateLogResponse {
  log: HabitLog;
}

/**
 * Response de API de estadísticas
 *
 * @interface StatsResponse
 * @property {HabitStats} stats - Estadísticas del hábito
 */
export interface StatsResponse {
  stats: HabitStats;
}
