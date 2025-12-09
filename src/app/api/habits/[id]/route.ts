/**
 * @file API Route: DELETE /api/habits/[id]
 * @description
 * DELETE: Elimina un hábito y todos sus logs asociados (cascade delete)
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

/**
 * DELETE /api/habits/[id]
 * @param {NextRequest} request - HTTP request
 * @param {object} context - Context con params
 * @returns {success: true} Confirmación de eliminación
 * @throws {404} Hábito no encontrado
 * @throws {500} Error de servidor
 *
 * @example
 * const response = await fetch('/api/habits/ckl1b3q0z0000qz9w8z8z8z8z', {
 *   method: 'DELETE'
 * });
 * // Status: 204 No Content
 */
export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;

    // Verificar que el hábito existe
    const habit = await prisma.habit.findUnique({
      where: { id }
    });

    if (!habit) {
      return NextResponse.json(
        {
          error: 'Habit not found',
          details: `No habit found with id: ${id}`
        },
        { status: 404 }
      );
    }

    // Eliminar hábito (cascade delete de logs ocurre automáticamente)
    await prisma.habit.delete({
      where: { id }
    });

    // Retornar 204 No Content (sin body)
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error('Error deleting habit:', error);

    return NextResponse.json(
      {
        error: 'Failed to delete habit',
        details: error instanceof Error ? error.message : undefined
      },
      { status: 500 }
    );
  }
}
