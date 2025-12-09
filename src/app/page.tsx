'use client';

/**
 * @file Home Page
 * @description Página principal de la aplicación. Muestra lista de hábitos y permite crear nuevos.
 */

import { useState } from 'react';
import { HabitList } from '@/components/HabitList';
import { HabitForm } from '@/components/HabitForm';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

export default function Home() {
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <div className="min-h-screen bg-white dark:bg-black">
      {/* Header */}
      <header className="border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-black sticky top-0 z-40">
        <div className="container mx-auto px-4 py-6 sm:py-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white">
                Mis Hábitos
              </h1>
              <p className="text-gray-600 dark:text-gray-400 mt-2 text-sm sm:text-base">
                Registra y sigue el progreso de tus hábitos diarios
              </p>
            </div>

            {/* Crear Hábito Button */}
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button size="lg" className="ml-4">
                  + Crear Hábito
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>Crear Nuevo Hábito</DialogTitle>
                  <DialogDescription>
                    Define un hábito que quieras rastrear regularmente
                  </DialogDescription>
                </DialogHeader>
                <HabitForm onSuccess={() => setDialogOpen(false)} />
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 sm:py-12">
        <HabitList />
      </main>
    </div>
  );
}

