'use client';

import { useState } from 'react';
import { useHabits } from '@/hooks/useHabits';
import { useHabitLogs } from '@/hooks/useHabitLogs';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import type { Habit, HabitStats } from '@/types/habits';

interface HabitCardProps {
  habit: Habit;
  stats: HabitStats | null;
}

export function HabitCard({ habit, stats }: HabitCardProps) {
  const { deleteHabit, isLoading: isDeleting } = useHabits();
  const { createLog, isLoading: isCheckingIn } = useHabitLogs();
  
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isCheckedIn, setIsCheckedIn] = useState(false);

  const handleCheckIn = async () => {
    setIsCheckedIn(true);
    try {
      await createLog(habit.id);
    } catch (error) {
      setIsCheckedIn(false);
    }
  };

  const handleDelete = async () => {
    try {
      await deleteHabit(habit.id);
      setShowDeleteConfirm(false);
    } catch (error) {
      // Error already shown in app
    }
  };

  // Truncate description to 100 chars
  const truncatedDescription =
    habit.description && habit.description.length > 100
      ? `${habit.description.substring(0, 100)}...`
      : habit.description;

  const hasActiveStreak = stats && stats.currentStreak > 0;
  const streakIndicator = hasActiveStreak ? '🔥' : '⚫';

  return (
    <>
      <Card className="p-4 flex flex-col gap-3 hover:shadow-md transition-shadow">
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1">
            <h3 className="font-semibold text-base line-clamp-2">{habit.name}</h3>
          </div>
          <Badge variant="outline" className="shrink-0">
            {habit.frequency === 'daily' ? 'Diario' : 'Semanal'}
          </Badge>
        </div>

        {/* Description */}
        {truncatedDescription && (
          <p className="text-sm text-muted-foreground line-clamp-2">
            {truncatedDescription}
          </p>
        )}

        {/* Stats */}
        <div className="flex items-center gap-3 text-sm">
          <span className="text-lg">{streakIndicator}</span>
          {stats && (
            <span className="text-muted-foreground">
              Racha actual: <span className="font-semibold">{stats.currentStreak}</span>
            </span>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-2 pt-2">
          <label className="flex items-center gap-2 cursor-pointer flex-1">
            <Checkbox
              checked={isCheckedIn}
              onCheckedChange={(checked) => {
                if (checked) {
                  handleCheckIn();
                }
              }}
              disabled={isCheckingIn}
            />
            <span className="text-sm">
              {isCheckingIn ? 'Registrando...' : 'Check-in hoy'}
            </span>
          </label>
        </div>

        {/* Navigation and Delete */}
        <div className="flex gap-2 pt-1">
          <Link href={`/habits/${habit.id}`} className="flex-1">
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              disabled={isDeleting || isCheckingIn}
            >
              Ver detalles
            </Button>
          </Link>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => setShowDeleteConfirm(true)}
            disabled={isDeleting || isCheckingIn}
          >
            Eliminar
          </Button>
        </div>
      </Card>

      {/* Delete Confirmation Dialog */}
      <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar eliminación</DialogTitle>
            <DialogDescription>
              ¿Estás seguro de que deseas eliminar el hábito "{habit.name}"? 
              Esta acción no se puede deshacer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowDeleteConfirm(false)}
              disabled={isDeleting}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={isDeleting}
            >
              {isDeleting ? 'Eliminando...' : 'Eliminar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
