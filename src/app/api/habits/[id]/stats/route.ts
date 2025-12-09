/**
 * @file GET /api/habits/[id]/stats
 * @description Endpoint para obtener estadísticas calculadas de un hábito específico
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  calculateCurrentStreak,
  calculateMaxStreak,
  calculateCompletionRate,
  getNextExpectedDate
} from '@/lib/calculations';
import { dateFilterSchema } from '@/lib/validations';
import type { HabitStats } from '@/types/habits';

/**
 * GET /api/habits/[id]/stats
 *
 * Obtiene estadísticas calculadas para un hábito específico.
 *
 * Query Params (opcionales):
 * - from: ISO 8601 datetime para filtro inicial
 * - to: ISO 8601 datetime para filtro final
 *
 * Response:
 * - 200: { stats: HabitStats }
 * - 400: { error: string, details?: Record<string, string> } - validación fallida
 * - 404: { error: "Habit not found" }
 * - 500: { error: "Failed to fetch statistics" }
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: habitId } = await context.params;
    const searchParams = request.nextUrl.searchParams;

    // Validar parámetros de filtro (opcionales)
    const from = searchParams.get('from') ?? undefined;
    const to = searchParams.get('to') ?? undefined;

    if (from || to) {
      const dateFilterResult = dateFilterSchema.safeParse({ from, to });
      if (!dateFilterResult.success) {
        const details: Record<string, string> = {};
        dateFilterResult.error.issues.forEach((issue) => {
          const path = issue.path[0] as string;
          details[path] = issue.message;
        });

        return NextResponse.json(
          {
            error: 'Invalid date filter',
            details
          },
          { status: 400 }
        );
      }
    }

    // Obtener hábito con sus logs
    const habit = await prisma.habit.findUnique({
      where: { id: habitId },
      include: {
        logs: {
          where:
            from || to
              ? {
                  completedAt: {
                    gte: from ? new Date(from) : undefined,
                    lte: to ? new Date(to) : undefined
                  }
                }
              : undefined,
          orderBy: { completedAt: 'asc' }
        }
      }
    });

    // Verificar que el hábito existe
    if (!habit) {
      return NextResponse.json(
        { error: 'Habit not found' },
        { status: 404 }
      );
    }

    // Calcular estadísticas
    const referenceDate = new Date();
    const habitWithTypedFrequency = {
      ...habit,
      frequency: habit.frequency as 'daily' | 'weekly'
    };
    const stats: HabitStats = {
      habitId: habit.id,
      currentStreak: calculateCurrentStreak(
        habit.logs,
        habit.frequency as 'daily' | 'weekly',
        referenceDate
      ),
      maxStreak: calculateMaxStreak(
        habit.logs,
        habit.frequency as 'daily' | 'weekly'
      ),
      completionRate: calculateCompletionRate(habit.logs, habitWithTypedFrequency),
      nextExpectedDate: getNextExpectedDate(
        habit.logs,
        habit.frequency as 'daily' | 'weekly',
        referenceDate
      ),
      totalLogs: habit.logs.length
    };

    return NextResponse.json({ stats }, { status: 200 });
  } catch (error) {
    console.error('Error fetching statistics:', error);

    return NextResponse.json(
      { error: 'Failed to fetch statistics' },
      { status: 500 }
    );
  }
}
