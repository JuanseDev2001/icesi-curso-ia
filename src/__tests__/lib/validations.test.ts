/**
 * @file Tests para validaciones con Zod
 * @description Tests unitarios para todos los schemas Zod (createHabitSchema, createLogSchema, dateFilterSchema)
 */

import { describe, it, expect } from 'vitest';
import {
  frequencySchema,
  createHabitSchema,
  createLogSchema,
  dateFilterSchema,
  validateWithErrors
} from '@/lib/validations';
import type { CreateHabitInput, CreateLogInput } from '@/types/habits';

describe('frequencySchema', () => {
  it('should accept "daily" frequency', () => {
    expect(frequencySchema.parse('daily')).toBe('daily');
  });

  it('should accept "weekly" frequency', () => {
    expect(frequencySchema.parse('weekly')).toBe('weekly');
  });

  it('should reject invalid frequency', () => {
    expect(() => frequencySchema.parse('monthly')).toThrow();
  });

  it('should reject null or undefined', () => {
    expect(() => frequencySchema.parse(null)).toThrow();
    expect(() => frequencySchema.parse(undefined)).toThrow();
  });
});

describe('createHabitSchema', () => {
  describe('happy path', () => {
    it('should validate complete habit input', () => {
      const input: CreateHabitInput = {
        name: 'Meditar',
        description: 'Meditación matutina',
        frequency: 'daily'
      };

      const result = createHabitSchema.parse(input);
      expect(result).toEqual(input);
    });

    it('should validate habit input without description', () => {
      const input = {
        name: 'Ejercicio',
        frequency: 'daily'
      };

      const result = createHabitSchema.parse(input);
      expect(result.name).toBe('Ejercicio');
      expect(result.frequency).toBe('daily');
    });

    it('should trim whitespace from name and description', () => {
      const input = {
        name: '  Meditar  ',
        description: '  Mindfulness  ',
        frequency: 'weekly'
      };

      const result = createHabitSchema.parse(input);
      expect(result.name).toBe('Meditar');
      expect(result.description).toBe('Mindfulness');
    });
  });

  describe('validation errors - name', () => {
    it('should reject empty name', () => {
      expect(() =>
        createHabitSchema.parse({
          name: '',
          frequency: 'daily'
        })
      ).toThrow();
    });

    it('should reject name longer than 100 characters', () => {
      const longName = 'a'.repeat(101);
      expect(() =>
        createHabitSchema.parse({
          name: longName,
          frequency: 'daily'
        })
      ).toThrow();
    });

    it('should reject missing name', () => {
      expect(() =>
        createHabitSchema.parse({
          frequency: 'daily'
        })
      ).toThrow();
    });
  });

  describe('validation errors - description', () => {
    it('should reject description longer than 500 characters', () => {
      const longDescription = 'a'.repeat(501);
      expect(() =>
        createHabitSchema.parse({
          name: 'Test',
          description: longDescription,
          frequency: 'daily'
        })
      ).toThrow();
    });

    it('should accept description of exactly 500 characters', () => {
      const description500 = 'a'.repeat(500);
      const result = createHabitSchema.parse({
        name: 'Test',
        description: description500,
        frequency: 'daily'
      });
      expect(result.description).toBe(description500);
    });
  });

  describe('validation errors - frequency', () => {
    it('should reject invalid frequency', () => {
      expect(() =>
        createHabitSchema.parse({
          name: 'Test',
          frequency: 'monthly'
        })
      ).toThrow();
    });

    it('should reject missing frequency', () => {
      expect(() =>
        createHabitSchema.parse({
          name: 'Test'
        })
      ).toThrow();
    });
  });
});

describe('createLogSchema', () => {
  describe('happy path', () => {
    it('should validate log input with note', () => {
      const input: CreateLogInput = {
        note: 'Great session today'
      };

      const result = createLogSchema.parse(input);
      expect(result).toEqual(input);
    });

    it('should validate empty log input', () => {
      const result = createLogSchema.parse({});
      expect(result).toEqual({});
    });

    it('should trim whitespace from note', () => {
      const result = createLogSchema.parse({
        note: '  Good day  '
      });
      expect(result.note).toBe('Good day');
    });
  });

  describe('validation errors - note', () => {
    it('should reject note longer than 500 characters', () => {
      const longNote = 'a'.repeat(501);
      expect(() =>
        createLogSchema.parse({
          note: longNote
        })
      ).toThrow();
    });

    it('should accept note of exactly 500 characters', () => {
      const note500 = 'a'.repeat(500);
      const result = createLogSchema.parse({
        note: note500
      });
      expect(result.note).toBe(note500);
    });
  });
});

describe('dateFilterSchema', () => {
  describe('happy path', () => {
    it('should validate with both from and to dates', () => {
      const result = dateFilterSchema.parse({
        from: '2025-01-01T00:00:00Z',
        to: '2025-12-31T23:59:59Z'
      });

      expect(result.from).toBe('2025-01-01T00:00:00Z');
      expect(result.to).toBe('2025-12-31T23:59:59Z');
    });

    it('should validate with only from date', () => {
      const result = dateFilterSchema.parse({
        from: '2025-01-01T00:00:00Z'
      });

      expect(result.from).toBe('2025-01-01T00:00:00Z');
      expect(result.to).toBeUndefined();
    });

    it('should validate with only to date', () => {
      const result = dateFilterSchema.parse({
        to: '2025-12-31T23:59:59Z'
      });

      expect(result.from).toBeUndefined();
      expect(result.to).toBe('2025-12-31T23:59:59Z');
    });

    it('should validate with no dates', () => {
      const result = dateFilterSchema.parse({});
      expect(result.from).toBeUndefined();
      expect(result.to).toBeUndefined();
    });
  });

  describe('validation errors', () => {
    it('should reject invalid ISO 8601 format for from', () => {
      expect(() =>
        dateFilterSchema.parse({
          from: 'invalid-date',
          to: '2025-12-31T23:59:59Z'
        })
      ).toThrow();
    });

    it('should reject invalid ISO 8601 format for to', () => {
      expect(() =>
        dateFilterSchema.parse({
          from: '2025-01-01T00:00:00Z',
          to: 'invalid-date'
        })
      ).toThrow();
    });

    it('should reject when from is after to', () => {
      expect(() =>
        dateFilterSchema.parse({
          from: '2025-12-31T23:59:59Z',
          to: '2025-01-01T00:00:00Z'
        })
      ).toThrow();
    });

    it('should accept when from equals to (edge case)', () => {
      const result = dateFilterSchema.parse({
        from: '2025-06-15T12:00:00Z',
        to: '2025-06-15T12:00:00Z'
      });

      expect(result.from).toBe('2025-06-15T12:00:00Z');
      expect(result.to).toBe('2025-06-15T12:00:00Z');
    });
  });
});

describe('validateWithErrors helper', () => {
  it('should return success with parsed data on valid input', () => {
    const input = {
      name: 'Test Habit',
      frequency: 'daily'
    };

    const result = validateWithErrors(createHabitSchema, input);

    expect(result.success).toBe(true);
    expect(result.data).toEqual({
      name: 'Test Habit',
      frequency: 'daily'
    });
    expect(result.errors).toBeUndefined();
  });

  it('should return errors object on validation failure', () => {
    const input = {
      name: '',
      frequency: 'invalid'
    };

    const result = validateWithErrors(createHabitSchema, input);

    expect(result.success).toBe(false);
    expect(result.data).toBeUndefined();
    expect(result.errors).toBeDefined();
    expect(result.errors?.name).toBeDefined();
    expect(result.errors?.frequency).toBeDefined();
  });

  it('should format error messages by field path', () => {
    const input = {
      name: 'a'.repeat(101),
      frequency: 'daily'
    };

    const result = validateWithErrors(createHabitSchema, input);

    expect(result.success).toBe(false);
    expect(result.errors?.name).toEqual(['El nombre no puede exceder 100 caracteres']);
  });

  it('should handle multiple errors on same field', () => {
    const input = {
      name: '',
      frequency: 'daily'
    };

    const result = validateWithErrors(createHabitSchema, input);

    expect(result.success).toBe(false);
    expect(Array.isArray(result.errors?.name)).toBe(true);
    expect(result.errors?.name?.length).toBeGreaterThan(0);
  });
});
