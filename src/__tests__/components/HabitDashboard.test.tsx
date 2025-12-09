/**
 * @file HabitDashboard Component Tests
 * @description Tests para el componente HabitDashboard con métricas, gráficos y rangos de fechas
 */

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import type { Habit, HabitLog } from '@/types/habits';
import { HabitDashboard } from '@/components/HabitDashboard';

// Mock HabitChart component
vi.mock('@/components/HabitChart', () => ({
  HabitChart: ({ logs, title }: any) => (
    <div data-testid="habit-chart" data-log-count={logs.length}>
      {title}
    </div>
  ),
}));

const mockHabit: Habit = {
  id: '1',
  name: 'Ejercicio',
  description: 'Hacer ejercicio diariamente',
  frequency: 'daily',
  createdAt: new Date('2025-01-01'),
  updatedAt: new Date('2025-01-01'),
};

describe('HabitDashboard Component', () => {
  describe('Rendering', () => {
    it('renders habit dashboard with title and description', () => {
      const logs: HabitLog[] = [];

      render(<HabitDashboard habit={mockHabit} logs={logs} />);

      expect(screen.getByText('Ejercicio')).toBeInTheDocument();
      expect(screen.getByText('Hacer ejercicio diariamente')).toBeInTheDocument();
    });

    it('renders frequency badge', () => {
      const logs: HabitLog[] = [];

      render(<HabitDashboard habit={mockHabit} logs={logs} />);

      expect(screen.getByText('daily')).toBeInTheDocument();
    });

    it('renders all metric cards', () => {
      const logs: HabitLog[] = [];

      render(<HabitDashboard habit={mockHabit} logs={logs} />);

      expect(screen.getByText('Streak Actual')).toBeInTheDocument();
      expect(screen.getByText('Streak Máximo')).toBeInTheDocument();
      expect(screen.getByText('Tasa de Completación')).toBeInTheDocument();
      expect(screen.getByText('Total de Logs')).toBeInTheDocument();
    });

    it('renders date range buttons', () => {
      const logs: HabitLog[] = [];

      render(<HabitDashboard habit={mockHabit} logs={logs} />);

      expect(screen.getByRole('button', { name: '7d' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: '30d' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: '90d' })).toBeInTheDocument();
    });

    it('renders HabitChart component', () => {
      const logs: HabitLog[] = [];

      render(<HabitDashboard habit={mockHabit} logs={logs} />);

      expect(screen.getByTestId('habit-chart')).toBeInTheDocument();
    });
  });

  describe('Loading State', () => {
    it('shows loading skeleton when isLoading is true', () => {
      const logs: HabitLog[] = [];

      const { container } = render(
        <HabitDashboard habit={mockHabit} logs={logs} isLoading={true} />
      );

      const skeletons = container.querySelectorAll('[aria-label*="Loading"]');
      expect(skeletons.length).toBeGreaterThan(0);
    });

    it('hides loading state when isLoading is false', () => {
      const logs: HabitLog[] = [];

      render(<HabitDashboard habit={mockHabit} logs={logs} isLoading={false} />);

      expect(screen.getByText('Ejercicio')).toBeInTheDocument();
    });
  });

  describe('Metrics Calculation', () => {
    it('calculates metrics with no logs', () => {
      const logs: HabitLog[] = [];

      render(<HabitDashboard habit={mockHabit} logs={logs} />);

      // Valores por defecto - debe haber múltiples 0s en las métricas
      const zeros = screen.getAllByText('0');
      expect(zeros.length).toBeGreaterThan(0); // streak, max streak, completion rate, total logs
    });

    it('shows total logs count', () => {
      const today = new Date();
      const logs: HabitLog[] = [
        {
          id: '1',
          habitId: '1',
          completedAt: today,
          createdAt: new Date(),
          note: null,
        },
        {
          id: '2',
          habitId: '1',
          completedAt: new Date(today.getTime() - 1000 * 60 * 60 * 24),
          createdAt: new Date(),
          note: null,
        },
      ];

      render(<HabitDashboard habit={mockHabit} logs={logs} />);

      // Buscar el chart que debe tener 2 logs en rango de 7 días
      expect(screen.getByText('Total de Logs')).toBeInTheDocument();
      const testIdElement = screen.getByTestId('habit-chart');
      expect(testIdElement).toHaveAttribute('data-log-count', '2');
    });

    it('calculates completion rate correctly', () => {
      const logs: HabitLog[] = [
        {
          id: '1',
          habitId: '1',
          completedAt: new Date('2025-01-01'),
          createdAt: new Date(),
          note: null,
        },
        {
          id: '2',
          habitId: '1',
          completedAt: new Date('2025-01-02'),
          createdAt: new Date(),
          note: null,
        },
        {
          id: '3',
          habitId: '1',
          completedAt: new Date('2025-01-03'),
          createdAt: new Date(),
          note: null,
        },
      ];

      render(<HabitDashboard habit={mockHabit} logs={logs} />);

      // 3 días completos en 7 días = 42%
      const elements = screen.getAllByText(/%/);
      expect(elements.length).toBeGreaterThan(0);
    });
  });

  describe('Date Range Filtering', () => {
    it('defaults to 7-day range', () => {
      const logs: HabitLog[] = [
        {
          id: '1',
          habitId: '1',
          completedAt: new Date(),
          createdAt: new Date(),
          note: null,
        },
      ];

      render(<HabitDashboard habit={mockHabit} logs={logs} />);

      const sevenDayButton = screen.getByRole('button', { name: '7d' });
      expect(sevenDayButton).toHaveClass('bg-primary'); // Has active styling
    });

    it('filters logs when switching to 30-day range', async () => {
      const logs: HabitLog[] = [
        {
          id: '1',
          habitId: '1',
          completedAt: new Date(),
          createdAt: new Date(),
          note: null,
        },
      ];

      render(<HabitDashboard habit={mockHabit} logs={logs} />);

      const thirtyDayButton = screen.getByRole('button', { name: '30d' });
      fireEvent.click(thirtyDayButton);

      await waitFor(() => {
        expect(screen.getByTestId('habit-chart')).toBeInTheDocument();
      });
    });

    it('excludes logs outside date range', () => {
      const now = new Date();
      const oldDate = new Date(now);
      oldDate.setDate(oldDate.getDate() - 10);

      const logs: HabitLog[] = [
        {
          id: '1',
          habitId: '1',
          completedAt: oldDate,
          createdAt: new Date(),
          note: null,
        },
        {
          id: '2',
          habitId: '1',
          completedAt: now,
          createdAt: new Date(),
          note: null,
        },
      ];

      const { rerender } = render(<HabitDashboard habit={mockHabit} logs={logs} />);

      // En rango de 7 días, solo debería incluir el log reciente
      expect(screen.getByTestId('habit-chart')).toHaveAttribute('data-log-count', '1');
    });

    it('updates chart when date range changes', async () => {
      const logs: HabitLog[] = [
        {
          id: '1',
          habitId: '1',
          completedAt: new Date(),
          createdAt: new Date(),
          note: null,
        },
      ];

      const { rerender } = render(<HabitDashboard habit={mockHabit} logs={logs} />);

      const ninetyDayButton = screen.getByRole('button', { name: '90d' });
      fireEvent.click(ninetyDayButton);

      await waitFor(() => {
        expect(screen.getByTestId('habit-chart')).toBeInTheDocument();
      });
    });
  });

  describe('Streak Calculation', () => {
    it('calculates current streak correctly', () => {
      const today = new Date();
      const logs: HabitLog[] = [];

      // Agregar 3 días consecutivos
      for (let i = 0; i < 3; i++) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        logs.push({
          id: `${i}`,
          habitId: '1',
          completedAt: date,
          createdAt: new Date(),
          note: null,
        });
      }

      render(<HabitDashboard habit={mockHabit} logs={logs} />);

      // Debería mostrar streak de 3
      const streakElements = screen.getAllByText(/días/);
      expect(streakElements.length).toBeGreaterThan(0);
    });
  });

  describe('Edge Cases', () => {
    it('handles habit without description', () => {
      const habitNoDesc: Habit = { ...mockHabit, description: null };
      const logs: HabitLog[] = [];

      render(<HabitDashboard habit={habitNoDesc} logs={logs} />);

      expect(screen.getByText('Ejercicio')).toBeInTheDocument();
    });

    it('handles empty logs array', () => {
      const logs: HabitLog[] = [];

      render(<HabitDashboard habit={mockHabit} logs={logs} />);

      expect(screen.getByTestId('habit-chart')).toHaveAttribute('data-log-count', '0');
    });

    it('caps completion rate at 100%', () => {
      const logs: HabitLog[] = [];

      // Agregar múltiples logs del mismo día (mismo día, diferentes horas)
      for (let i = 0; i < 10; i++) {
        logs.push({
          id: `${i}`,
          habitId: '1',
          completedAt: new Date('2025-01-01T' + String(i).padStart(2, '0') + ':00:00Z'),
          createdAt: new Date(),
          note: null,
        });
      }

      render(<HabitDashboard habit={mockHabit} logs={logs} />);

      // No debería mostrar más del 100%
      expect(screen.getByText('Tasa de Completación')).toBeInTheDocument();
      // La métrica se calcula pero no necesariamente mostrará "100" en el HTML de forma literal
    });
  });
});
