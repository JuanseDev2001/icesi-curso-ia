/**
 * @file API Route: POST /api/habits/[id]/logs
 * @description
 * POST: Registra un nuevo check-in para un hábito específico
 *
 * Características:
 * - Timestamp automático al inicio del día
 * - Prevención de duplicados con unique constraint (habitId, completedAt)
 * - Responde con 409 Conflict si ya existe check-in para hoy
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createLogSchema } from '@/lib/validations';
import { getStartOfDay } from '@/lib/calculations';
import { z } from 'zod';

/**
 * POST /api/habits/[id]/logs
 * @param {Request} request - Request body: { note?: string }
 * @param {object} context - Context con params
 * @returns {CreateLogResponse} Check-in creado
 * @throws {400} Validación fallida
 * @throws {404} Hábito no encontrado
 * @throws {409} Check-in duplicado para hoy
 * @throws {500} Error de servidor
 *
 * @example
 * const response = await fetch('/api/habits/ckl1b3q0z0000qz9w8z8z8z8z/logs', {
 *   method: 'POST',
 *   headers: { 'Content-Type': 'application/json' },
 *   body: JSON.stringify({
 *     note: 'Sesión productiva'
 *   })
 * });
 * const { log } = await response.json();
 */
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: habitId } = await context.params;
    const body = await request.json();

    // Validar con Zod
    const validationResult = createLogSchema.safeParse(body);

    if (!validationResult.success) {
      const errors: Record<string, string[]> = {};
      validationResult.error.issues.forEach((issue: z.ZodIssue) => {
        const path = issue.path.join('.');
        if (!errors[path]) {
          errors[path] = [];
        }
        errors[path].push(issue.message);
      });

      return NextResponse.json(
        {
          error: 'Validation failed',
          details: errors
        },
        { status: 400 }
      );
    }

    // Verificar que el hábito existe
    const habit = await prisma.habit.findUnique({
      where: { id: habitId }
    });

    if (!habit) {
      return NextResponse.json(
        {
          error: 'Habit not found',
          details: `No habit found with id: ${habitId}`
        },
        { status: 404 }
      );
    }

    // Obtener start of day para completedAt
    const completedAt = getStartOfDay(new Date());

    const { note } = validationResult.data;

    // Crear log
    try {
      const log = await prisma.habitLog.create({
        data: {
          habitId,
          completedAt,
          note: note || null
        }
      });

      return NextResponse.json({ log }, { status: 201 });
    } catch (error) {
      // Manejar unique constraint error (duplicate check-in)
      if (error instanceof Error && error.message.includes('Unique constraint')) {
        return NextResponse.json(
          {
            error: 'Check-in already exists for today',
            details: `A check-in for this habit already exists on ${completedAt.toISOString()}`
          },
          { status: 409 }
        );
      }
      throw error;
    }
  } catch (error) {
    console.error('Error creating log:', error);

    return NextResponse.json(
      {
        error: 'Failed to create check-in',
        details: error instanceof Error ? error.message : undefined
      },
      { status: 500 }
    );
  }
}
