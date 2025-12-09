'use client';

import { useHabits } from '@/hooks/useHabits';
import { useHabitStats } from '@/hooks/useHabitStats';
import { HabitCard } from '@/components/HabitCard';
import { Button } from '@/components/ui/button';

interface HabitListProps {
  onCreateClick?: () => void;
}

export function HabitList({ onCreateClick }: HabitListProps) {
  const { habits, isLoading, error } = useHabits();

  return (
    <div className="space-y-6 w-full">
      {/* Loading State (highest priority) */}
      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-48 bg-gray-200 rounded-lg animate-pulse"
            />
          ))}
        </div>
      )}

      {/* Error State */}
      {!isLoading && error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
          <p className="font-semibold mb-2">Error al cargar hábitos</p>
          <p className="text-sm mb-3">{error.message}</p>
          <Button
            size="sm"
            onClick={() => window.location.reload()}
            className="bg-red-600 hover:bg-red-700"
          >
            Reintentar
          </Button>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !error && (!habits || habits.length === 0) && (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <p className="text-muted-foreground mb-4">
            No tienes hábitos registrados aún
          </p>
          <Button onClick={onCreateClick}>Crear primer hábito</Button>
        </div>
      )}

      {/* Habits Grid */}
      {!isLoading && !error && habits && habits.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {habits.map((habit) => (
            <HabitCardWrapper key={habit.id} habitId={habit.id} />
          ))}
        </div>
      )}
    </div>
  );
}

// Componente auxiliar para manejar el hook de stats para cada tarjeta
function HabitCardWrapper({ habitId }: { habitId: string }) {
  const { habits } = useHabits();
  const { stats } = useHabitStats(habitId);

  const habit = habits?.find((h) => h.id === habitId);

  if (!habit) return null;

  return <HabitCard habit={habit} stats={stats || null} />;
}
