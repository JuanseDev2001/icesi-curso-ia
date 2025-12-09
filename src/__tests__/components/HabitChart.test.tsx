/**
 * @file HabitChart Component Tests
 * @description Tests para el componente HabitChart con diferentes tipos de gráficos y datos
 */

import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import type { HabitLog } from '@/types/habits';
import { HabitChart } from '@/components/HabitChart';

// Mock Recharts components
vi.mock('recharts', () => ({
  LineChart: ({ children, data }: any) => (
    <div data-testid="line-chart" data-entries={data?.length || 0}>
      {children}
    </div>
  ),
  BarChart: ({ children, data }: any) => (
    <div data-testid="bar-chart" data-entries={data?.length || 0}>
      {children}
    </div>
  ),
  Line: () => <div data-testid="line" />,
  Bar: () => <div data-testid="bar" />,
  XAxis: () => <div data-testid="x-axis" />,
  YAxis: () => <div data-testid="y-axis" />,
  CartesianGrid: () => <div data-testid="cartesian-grid" />,
  Tooltip: () => <div data-testid="tooltip" />,
  Legend: () => <div data-testid="legend" />,
  ResponsiveContainer: ({ children }: any) => (
    <div data-testid="responsive-container">{children}</div>
  ),
}));

describe('HabitChart Component', () => {
  describe('Rendering', () => {
    it('renders line chart by default', () => {
      const logs: HabitLog[] = [
        {
          id: '1',
          habitId: '1',
          completedAt: new Date('2025-01-10'),
          createdAt: new Date(),
          note: null,
        },
        {
          id: '2',
          habitId: '1',
          completedAt: new Date('2025-01-11'),
          createdAt: new Date(),
          note: null,
        },
      ];

      render(<HabitChart logs={logs} />);

      expect(screen.getByTestId('line-chart')).toBeInTheDocument();
      expect(screen.getByTestId('line')).toBeInTheDocument();
    });

    it('renders bar chart when specified', () => {
      const logs: HabitLog[] = [
        {
          id: '1',
          habitId: '1',
          completedAt: new Date('2025-01-10'),
          createdAt: new Date(),
          note: null,
        },
      ];

      render(<HabitChart logs={logs} chartType="bar" />);

      expect(screen.getByTestId('bar-chart')).toBeInTheDocument();
      expect(screen.getByTestId('bar')).toBeInTheDocument();
    });

    it('renders title when provided', () => {
      const logs: HabitLog[] = [
        {
          id: '1',
          habitId: '1',
          completedAt: new Date('2025-01-10'),
          createdAt: new Date(),
          note: null,
        },
      ];

      render(<HabitChart logs={logs} title="Mi Progreso" />);

      expect(screen.getByText('Mi Progreso')).toBeInTheDocument();
    });
  });

  describe('Empty State', () => {
    it('shows empty state when no logs provided', () => {
      render(<HabitChart logs={[]} />);

      expect(screen.getByText('No hay datos disponibles')).toBeInTheDocument();
      expect(screen.getByText(/Completa algunos hábitos/)).toBeInTheDocument();
    });

    it('shows day-specific message for empty daily chart', () => {
      render(<HabitChart logs={[]} groupBy="day" />);

      expect(screen.getByText(/progreso diario/)).toBeInTheDocument();
    });

    it('shows week-specific message for empty weekly chart', () => {
      render(<HabitChart logs={[]} groupBy="week" />);

      expect(screen.getByText(/progreso semanal/)).toBeInTheDocument();
    });
  });

  describe('Data Transformation', () => {
    it('aggregates logs correctly for daily view', () => {
      const logs: HabitLog[] = [
        {
          id: '1',
          habitId: '1',
          completedAt: new Date('2025-01-10T08:00:00Z'),
          createdAt: new Date(),
          note: null,
        },
        {
          id: '2',
          habitId: '1',
          completedAt: new Date('2025-01-10T15:00:00Z'),
          createdAt: new Date(),
          note: null,
        },
        {
          id: '3',
          habitId: '1',
          completedAt: new Date('2025-01-11T09:00:00Z'),
          createdAt: new Date(),
          note: null,
        },
      ];

      const { getByTestId } = render(<HabitChart logs={logs} groupBy="day" />);

      // Chart should have 2 data entries (one for each day)
      const chart = getByTestId('line-chart');
      expect(chart).toHaveAttribute('data-entries', '2');
    });

    it('handles weekly aggregation', () => {
      const logs: HabitLog[] = [
        {
          id: '1',
          habitId: '1',
          completedAt: new Date('2025-01-06'), // Monday
          createdAt: new Date(),
          note: null,
        },
        {
          id: '2',
          habitId: '1',
          completedAt: new Date('2025-01-08'), // Wednesday
          createdAt: new Date(),
          note: null,
        },
        {
          id: '3',
          habitId: '1',
          completedAt: new Date('2025-01-13'), // Monday (next week)
          createdAt: new Date(),
          note: null,
        },
      ];

      const { getByTestId } = render(<HabitChart logs={logs} groupBy="week" />);

      // Chart should have 2 data entries (one for each week)
      const chart = getByTestId('line-chart');
      expect(chart).toHaveAttribute('data-entries', '2');
    });
  });

  describe('Props Handling', () => {
    it('accepts custom height', () => {
      const logs: HabitLog[] = [
        {
          id: '1',
          habitId: '1',
          completedAt: new Date('2025-01-10'),
          createdAt: new Date(),
          note: null,
        },
      ];

      const { container } = render(<HabitChart logs={logs} height={500} />);

      // Verify component renders (height is passed to ResponsiveContainer)
      expect(screen.getByTestId('responsive-container')).toBeInTheDocument();
    });

    it('renders with multiple chart elements', () => {
      const logs: HabitLog[] = [
        {
          id: '1',
          habitId: '1',
          completedAt: new Date('2025-01-10'),
          createdAt: new Date(),
          note: null,
        },
      ];

      render(<HabitChart logs={logs} />);

      expect(screen.getByTestId('cartesian-grid')).toBeInTheDocument();
      expect(screen.getByTestId('x-axis')).toBeInTheDocument();
      expect(screen.getByTestId('y-axis')).toBeInTheDocument();
      expect(screen.getByTestId('tooltip')).toBeInTheDocument();
      expect(screen.getByTestId('legend')).toBeInTheDocument();
    });
  });

  describe('Chart Switching', () => {
    it('switches from line to bar chart', () => {
      const logs: HabitLog[] = [
        {
          id: '1',
          habitId: '1',
          completedAt: new Date('2025-01-10'),
          createdAt: new Date(),
          note: null,
        },
      ];

      const { rerender } = render(<HabitChart logs={logs} chartType="line" />);

      expect(screen.getByTestId('line-chart')).toBeInTheDocument();

      rerender(<HabitChart logs={logs} chartType="bar" />);

      expect(screen.getByTestId('bar-chart')).toBeInTheDocument();
    });

    it('renders bar chart with tooltip and legend', () => {
      const logs: HabitLog[] = [
        {
          id: '1',
          habitId: '1',
          completedAt: new Date('2025-01-10'),
          createdAt: new Date(),
          note: null,
        },
      ];

      render(<HabitChart logs={logs} chartType="bar" />);

      expect(screen.getByTestId('bar-chart')).toBeInTheDocument();
      expect(screen.getByTestId('tooltip')).toBeInTheDocument();
      expect(screen.getByTestId('legend')).toBeInTheDocument();
    });

    it('renders line chart with tooltip and legend', () => {
      const logs: HabitLog[] = [
        {
          id: '1',
          habitId: '1',
          completedAt: new Date('2025-01-10'),
          createdAt: new Date(),
          note: null,
        },
      ];

      render(<HabitChart logs={logs} chartType="line" />);

      expect(screen.getByTestId('line-chart')).toBeInTheDocument();
      expect(screen.getByTestId('tooltip')).toBeInTheDocument();
      expect(screen.getByTestId('legend')).toBeInTheDocument();
    });
  });
});
