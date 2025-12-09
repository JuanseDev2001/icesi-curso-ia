import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HabitCard } from '@/components/HabitCard';
import * as useHabitsModule from '@/hooks/useHabits';
import * as useHabitLogsModule from '@/hooks/useHabitLogs';
import type { Habit, HabitStats } from '@/types/habits';

// Mock Next.js Link
vi.mock('next/link', () => ({
  default: ({ children, href }: any) => (
    <a href={href}>{children}</a>
  ),
}));

describe('HabitCard', () => {
  const mockDeleteHabit = vi.fn();
  const mockCreateLog = vi.fn();

  const mockHabit: Habit = {
    id: '1',
    name: 'Ejercicio',
    description: 'Hacer 30 minutos de ejercicio',
    frequency: 'daily',
    createdAt: new Date('2025-01-01'),
    updatedAt: new Date('2025-01-01'),
  };

  const mockStats: HabitStats = {
    habitId: '1',
    currentStreak: 5,
    maxStreak: 10,
    completionRate: 0.75,
    nextExpectedDate: new Date('2025-01-10'),
    totalLogs: 15,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(useHabitsModule, 'useHabits').mockReturnValue({
      habits: [],
      isLoading: false,
      error: null,
      createHabit: vi.fn(),
      deleteHabit: mockDeleteHabit,
      mutate: vi.fn(),
    });

    vi.spyOn(useHabitLogsModule, 'useHabitLogs').mockReturnValue({
      createLog: mockCreateLog,
      isLoading: false,
      error: null,
    });
  });

  it('renders habit card with name and description', () => {
    render(<HabitCard habit={mockHabit} stats={mockStats} />);

    expect(screen.getByText('Ejercicio')).toBeInTheDocument();
    expect(screen.getByText('Hacer 30 minutos de ejercicio')).toBeInTheDocument();
  });

  it('displays frequency badge correctly', () => {
    render(<HabitCard habit={mockHabit} stats={mockStats} />);

    expect(screen.getByText('Diario')).toBeInTheDocument();
  });

  it('displays current streak with fire icon when active', () => {
    render(<HabitCard habit={mockHabit} stats={mockStats} />);

    expect(screen.getByText('🔥')).toBeInTheDocument();
    expect(screen.getByText('Racha actual:')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
  });

  it('displays no-streak indicator when streak is 0', () => {
    const noStreakStats: HabitStats = {
      ...mockStats,
      currentStreak: 0,
    };

    render(<HabitCard habit={mockHabit} stats={noStreakStats} />);

    expect(screen.getByText('⚫')).toBeInTheDocument();
  });

  it('truncates long descriptions to 100 characters', () => {
    const longDesc = 'A'.repeat(150);
    const habitWithLongDesc = {
      ...mockHabit,
      description: longDesc,
    };

    render(<HabitCard habit={habitWithLongDesc} stats={mockStats} />);

    const descElement = screen.getByText(/A+\.\.\./);
    expect(descElement.textContent).toHaveLength(103); // 100 + "..."
  });

  it('performs check-in when checkbox is clicked', async () => {
    const user = userEvent.setup();
    mockCreateLog.mockResolvedValueOnce(undefined);

    render(<HabitCard habit={mockHabit} stats={mockStats} />);

    const checkbox = screen.getByRole('checkbox');
    await user.click(checkbox);

    await waitFor(() => {
      expect(mockCreateLog).toHaveBeenCalledWith(mockHabit.id);
    });
  });

  it('shows loading state during check-in', async () => {
    const user = userEvent.setup();
    
    vi.spyOn(useHabitLogsModule, 'useHabitLogs').mockReturnValue({
      createLog: mockCreateLog,
      isLoading: true,
      error: null,
    });

    render(<HabitCard habit={mockHabit} stats={mockStats} />);

    const checkbox = screen.getByRole('checkbox', { hidden: true }) as HTMLInputElement;
    expect(checkbox.disabled).toBe(true);
    expect(screen.getByText('Registrando...')).toBeInTheDocument();
  });

  it('navigates to habit details when Ver detalles is clicked', async () => {
    const user = userEvent.setup();

    render(<HabitCard habit={mockHabit} stats={mockStats} />);

    const link = screen.getByRole('link', { name: /ver detalles/i });
    expect(link).toHaveAttribute('href', `/habits/${mockHabit.id}`);
  });

  it('shows delete confirmation dialog when eliminar is clicked', async () => {
    const user = userEvent.setup();

    render(<HabitCard habit={mockHabit} stats={mockStats} />);

    const deleteButton = screen.getByRole('button', { name: /eliminar/i });
    await user.click(deleteButton);

    await waitFor(() => {
      expect(screen.getByText(/Confirmar eliminación/i)).toBeInTheDocument();
      expect(screen.getByText(/no se puede deshacer/i)).toBeInTheDocument();
    });
  });

  it('deletes habit when confirmed', async () => {
    const user = userEvent.setup();
    mockDeleteHabit.mockResolvedValueOnce(undefined);

    render(<HabitCard habit={mockHabit} stats={mockStats} />);

    const deleteButton = screen.getByRole('button', { name: /eliminar/i });
    await user.click(deleteButton);

    await waitFor(() => {
      expect(screen.getByText(/Confirmar eliminación/i)).toBeInTheDocument();
    });

    const confirmButton = screen.getByRole('button', { name: /eliminar/i });
    await user.click(confirmButton);

    await waitFor(() => {
      expect(mockDeleteHabit).toHaveBeenCalledWith(mockHabit.id);
    });
  });

  it('closes delete dialog when cancel is clicked', async () => {
    const user = userEvent.setup();

    render(<HabitCard habit={mockHabit} stats={mockStats} />);

    const deleteButton = screen.getByRole('button', { name: /eliminar/i });
    await user.click(deleteButton);

    await waitFor(() => {
      expect(screen.getByText(/Confirmar eliminación/i)).toBeInTheDocument();
    });

    const cancelButton = screen.getByRole('button', { name: /cancelar/i });
    await user.click(cancelButton);

    await waitFor(() => {
      expect(screen.queryByText(/Confirmar eliminación/i)).not.toBeInTheDocument();
    });
  });

  it('renders without description if not provided', () => {
    const habitNoDesc = {
      ...mockHabit,
      description: null,
    };

    render(<HabitCard habit={habitNoDesc} stats={mockStats} />);

    expect(screen.getByText('Ejercicio')).toBeInTheDocument();
    // Should not crash and render the card
    expect(screen.getByRole('button', { name: /ver detalles/i })).toBeInTheDocument();
  });

  it('displays weekly frequency badge correctly', () => {
    const weeklyHabit = {
      ...mockHabit,
      frequency: 'weekly' as const,
    };

    render(<HabitCard habit={weeklyHabit} stats={mockStats} />);

    expect(screen.getByText('Semanal')).toBeInTheDocument();
  });
});
