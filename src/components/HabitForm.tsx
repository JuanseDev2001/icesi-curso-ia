'use client';

import { useState } from 'react';
import { useHabits } from '@/hooks/useHabits';
import { createHabitSchema } from '@/lib/validations';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { z } from 'zod';

type CreateHabitInput = z.infer<typeof createHabitSchema>;

interface HabitFormProps {
  onSuccess?: () => void;
}

export function HabitForm({ onSuccess }: HabitFormProps) {
  const { createHabit, isLoading, error } = useHabits();
  const [formData, setFormData] = useState<Partial<CreateHabitInput>>({
    frequency: 'daily',
  });
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationErrors({});

    try {
      // Preparar el input, omitiendo description si está vacía
      const inputData: any = {
        name: formData.name,
        frequency: formData.frequency,
      };
      
      // Solo incluir description si está definida y no está vacía
      if (formData.description && formData.description.trim()) {
        inputData.description = formData.description;
      }

      const validatedInput = createHabitSchema.parse(inputData);
      await createHabit(validatedInput);
      
      // Reset form y cerrar dialog
      setFormData({ frequency: 'daily' });
      onSuccess?.();
    } catch (err: any) {
      // Zod error handling
      if (err.issues && Array.isArray(err.issues)) {
        const errors: Record<string, string> = {};
        err.issues.forEach((issue: any) => {
          const path = issue.path[0];
          errors[path] = issue.message;
        });
        setValidationErrors(errors);
      }
    }
  };

  const handleInputChange = (
    field: keyof CreateHabitInput,
    value: string
  ) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
    // Limpiar error de este campo al escribir
    setValidationErrors((prev) => {
      const newErrors = { ...prev };
      delete newErrors[field];
      return newErrors;
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Nombre */}
      <div className="space-y-2">
        <Label htmlFor="name">Nombre del Hábito</Label>
        <Input
          id="name"
          placeholder="Ej: Meditación matinal"
          value={formData.name || ''}
          onChange={(e) => handleInputChange('name', e.target.value)}
          disabled={isLoading}
          aria-invalid={!!validationErrors.name}
        />
        {validationErrors.name && (
          <p className="text-sm text-red-500">{validationErrors.name}</p>
        )}
      </div>

      {/* Descripción */}
      <div className="space-y-2">
        <Label htmlFor="description">Descripción (Opcional)</Label>
        <Textarea
          id="description"
          placeholder="Describe por qué este hábito es importante para ti"
          value={formData.description || ''}
          onChange={(e) => handleInputChange('description', e.target.value)}
          disabled={isLoading}
          rows={3}
        />
        {validationErrors.description && (
          <p className="text-sm text-red-500">{validationErrors.description}</p>
        )}
      </div>

      {/* Frecuencia */}
      <div className="space-y-3">
        <Label>Frecuencia</Label>
        <div className="flex gap-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="frequency"
              value="daily"
              checked={formData.frequency === 'daily'}
              onChange={(e) => handleInputChange('frequency', e.target.value)}
              disabled={isLoading}
              className="w-4 h-4"
            />
            <span className="text-sm">Diariamente</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="frequency"
              value="weekly"
              checked={formData.frequency === 'weekly'}
              onChange={(e) => handleInputChange('frequency', e.target.value)}
              disabled={isLoading}
              className="w-4 h-4"
            />
            <span className="text-sm">Semanalmente</span>
          </label>
        </div>
        {validationErrors.frequency && (
          <p className="text-sm text-red-500">{validationErrors.frequency}</p>
        )}
      </div>

      {/* Error general */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-sm text-sm">
          {error.message}
        </div>
      )}

      {/* Botones */}
      <div className="flex gap-2 justify-end pt-4">
        <Button type="submit" disabled={isLoading}>
          {isLoading ? 'Creando...' : 'Crear Hábito'}
        </Button>
      </div>
    </form>
  );
}
