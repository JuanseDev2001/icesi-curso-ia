/**
 * @file API Route: GET y POST /api/habits
 * @description
 * GET: Lista todos los hábitos ordenados por createdAt descendente
 * POST: Crea un nuevo hábito con validación Zod
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createHabitSchema } from '@/lib/validations';
import { z } from 'zod';

/**
 * GET /api/habits
 * @returns {ListHabitsResponse} Lista de hábitos ordenados por fecha
 *
 * @example
 * const response = await fetch('/api/habits');
 * const { habits } = await response.json();
 */
export async function GET() {
  try {
    const habits = await prisma.habit.findMany({
      orderBy: {
        createdAt: 'desc'
      }
    });

    return NextResponse.json({ habits }, { status: 200 });
  } catch (error) {
    console.error('Error fetching habits:', error);
    return NextResponse.json(
      {
        error: 'Failed to fetch habits',
        details: error instanceof Error ? error.message : undefined
      },
      { status: 500 }
    );
  }
}

/**
 * POST /api/habits
 * @param {Request} request - Request body: { name, description?, frequency }
 * @returns {CreateHabitResponse} Hábito creado
 * @throws {400} Validación fallida
 * @throws {500} Error de servidor
 *
 * @example
 * const response = await fetch('/api/habits', {
 *   method: 'POST',
 *   headers: { 'Content-Type': 'application/json' },
 *   body: JSON.stringify({
 *     name: 'Meditar',
 *     description: 'Meditar 10 minutos',
 *     frequency: 'daily'
 *   })
 * });
 * const { habit } = await response.json();
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Validar con Zod
    const validationResult = createHabitSchema.safeParse(body);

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

    const { name, description, frequency } = validationResult.data;

    // Crear hábito en BD
    const habit = await prisma.habit.create({
      data: {
        name,
        description: description || null,
        frequency
      }
    });

    return NextResponse.json({ habit }, { status: 201 });
  } catch (error) {
    console.error('Error creating habit:', error);

    // Manejar errores específicos de Prisma
    if (error instanceof Error && error.message.includes('Unique constraint')) {
      return NextResponse.json(
        {
          error: 'Habit with this name already exists',
          details: error.message
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      {
        error: 'Failed to create habit',
        details: error instanceof Error ? error.message : undefined
      },
      { status: 500 }
    );
  }
}
