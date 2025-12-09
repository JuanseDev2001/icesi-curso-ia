/**
 * @file Esquemas Zod para validación de datos
 * @description Define schemas Zod para validar inputs de usuarios y respuestas de API.
 * Estos schemas son compartidos entre frontend y backend para consistencia.
 */

import { z } from 'zod';
import type { CreateHabitInput, CreateLogInput, HabitFrequency } from '@/types/habits';

/**
 * Schema para validar frecuencia de hábito
 * @type {ZodEnum<[HabitFrequency, ...HabitFrequency[]]>}
 */
export const frequencySchema = z.enum(['daily', 'weekly'] as const);

/**
 * Schema para validar la creación de un hábito
 *
 * Validaciones:
 * - name: requerido, 1-100 caracteres, sin espacios en blanco al inicio/fin
 * - description: opcional, máximo 500 caracteres si se proporciona
 * - frequency: debe ser 'daily' o 'weekly'
 *
 * @type {ZodSchema<CreateHabitInput>}
 *
 * @example
 * const result = createHabitSchema.parse({
 *   name: 'Ejercicio',
 *   description: 'Hacer cardio 30 minutos',
 *   frequency: 'daily'
 * });
 * // Si falla: ZodError con mensaje descriptivo
 */
export const createHabitSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'El nombre debe tener al menos 1 carácter')
    .max(100, 'El nombre no puede exceder 100 caracteres'),
  description: z
    .string()
    .trim()
    .max(500, 'La descripción no puede exceder 500 caracteres')
    .optional()
    .nullable(),
  frequency: frequencySchema
});

/**
 * Type helper para inferir el tipo de createHabitSchema
 * Equivalente a CreateHabitInput pero tipado desde Zod
 */
export type ValidatedCreateHabitInput = z.infer<typeof createHabitSchema>;

/**
 * Schema para validar la creación de un check-in
 *
 * Validaciones:
 * - note: opcional, máximo 500 caracteres si se proporciona
 *
 * @type {ZodSchema<CreateLogInput>}
 *
 * @example
 * const result = createLogSchema.parse({
 *   note: 'Sesión muy productiva'
 * });
 */
export const createLogSchema = z.object({
  note: z
    .string()
    .trim()
    .max(500, 'La nota no puede exceder 500 caracteres')
    .optional()
    .nullable()
});

/**
 * Type helper para inferir el tipo de createLogSchema
 * Equivalente a CreateLogInput pero tipado desde Zod
 */
export type ValidatedCreateLogInput = z.infer<typeof createLogSchema>;

/**
 * Schema para query params de filtrado temporal
 *
 * Validaciones:
 * - from: ISO 8601 datetime string (opcional)
 * - to: ISO 8601 datetime string (opcional)
 * - Si ambos se proporcionan: from debe ser anterior a to
 *
 * @type {ZodSchema}
 *
 * @example
 * const result = dateFilterSchema.parse({
 *   from: '2025-11-01T00:00:00Z',
 *   to: '2025-12-31T23:59:59Z'
 * });
 */
export const dateFilterSchema = z
  .object({
    from: z.string().datetime('Invalid ISO 8601 datetime').optional(),
    to: z.string().datetime('Invalid ISO 8601 datetime').optional()
  })
  .refine(
    (data: { from?: string; to?: string }) => {
      // Si solo uno está presente, es válido
      if (!data.from || !data.to) return true;
      // Si ambos están presentes, from debe ser <= to
      return new Date(data.from) <= new Date(data.to);
    },
    {
      message: 'La fecha "from" debe ser anterior o igual a "to"',
      path: ['from']
    }
  );

/**
 * Type helper para inferir el tipo de dateFilterSchema
 */
export type ValidatedDateFilter = z.infer<typeof dateFilterSchema>;

/**
 * Función helper para validar y obtener errores formateados
 *
 * Retorna un objeto con errors por campo para mostrar en formularios
 *
 * @template T
 * @param {ZodSchema<T>} schema - Schema Zod a validar
 * @param {unknown} data - Data a validar
 * @returns {{success: boolean, data?: T, errors?: Record<string, string[]>}}
 *
 * @example
 * const result = validateWithErrors(createHabitSchema, userData);
 * if (!result.success) {
 *   console.error(result.errors); // { name: ['El nombre es requerido'] }
 * }
 */
export function validateWithErrors<T>(
  schema: z.ZodSchema<T>,
  data: unknown
): { success: boolean; data?: T; errors?: Record<string, string[]> } {
  try {
    const validated = schema.parse(data);
    return { success: true, data: validated };
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errors: Record<string, string[]> = {};
      error.issues.forEach((err: z.ZodIssue) => {
        const path = err.path.join('.');
        if (!errors[path]) {
          errors[path] = [];
        }
        errors[path].push(err.message);
      });
      return { success: false, errors };
    }
    return { success: false, errors: { _error: ['Validation error'] } };
  }
}
