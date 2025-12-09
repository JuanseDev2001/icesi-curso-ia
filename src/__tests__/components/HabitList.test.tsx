import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HabitList } from '@/components/HabitList';
import * as useHabitsModule from '@/hooks/useHabits';
import * as useHabitStatsModule from '@/hooks/useHabitStats';
import type { Habit, HabitStats } from '@/types/habits';

describe('HabitList', () => {
  const mockOnCreateClick = vi.fn();

  const mockHabits: Habit[] = [
    {
      id: '1',
      name: 'Ejercicio',
      description: 'Hacer 30 minutos',
      frequency: 'daily',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: '2',
      name: 'Meditación',
      description: 'Meditar 10 minutos',
      frequency: 'daily',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  const mockStats: HabitStats = {
    habitId: '1',
    currentStreak: 5,
    maxStreak: 10,
    completionRate: 0.75,
    nextExpectedDate: new Date(),
    totalLogs: 15,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(useHabitsModule, 'useHabits').mockReturnValue({
      habits: mockHabits,
      isLoading: false,
      error: null,
      createHabit: vi.fn(),
      deleteHabit: vi.fn(),
      mutate: vi.fn(),
    });

    vi.spyOn(useHabitStatsModule, 'useHabitStats').mockReturnValue({
      stats: mockStats,
      isLoading: false,
      error: null,
      mutate: vi.fn(),
    });
  });

  it('renders list of habits', () => {
    render(<HabitList onCreateClick={mockOnCreateClick} />);

    expect(screen.getByText('Ejercicio')).toBeInTheDocument();
    expect(screen.getByText('Meditación')).toBeInTheDocument();
  });

  it('renders empty state when no habits exist', () => {
    vi.spyOn(useHabitsModule, 'useHabits').mockReturnValue({
      habits: [],
      isLoading: false,
      error: null,
      createHabit: vi.fn(),
      deleteHabit: vi.fn(),
      mutate: vi.fn(),
    });

    render(<HabitList onCreateClick={mockOnCreateClick} />);

    expect(
      screen.getByText(/no tienes hábitos registrados aún/i)
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /crear primer hábito/i })
    ).toBeInTheDocument();
  });

  it('calls onCreateClick when empty state button is clicked', async () => {
    const user = userEvent.setup();

    vi.spyOn(useHabitsModule, 'useHabits').mockReturnValue({
      habits: [],
      isLoading: false,
      error: null,
      createHabit: vi.fn(),
      deleteHabit: vi.fn(),
      mutate: vi.fn(),
    });

    render(<HabitList onCreateClick={mockOnCreateClick} />);

    const button = screen.getByRole('button', { name: /crear primer hábito/i });
    await user.click(button);

    expect(mockOnCreateClick).toHaveBeenCalled();
  });

  it('displays loading state with skeleton cards', () => {
    vi.spyOn(useHabitsModule, 'useHabits').mockReturnValue({
      habits: [],
      isLoading: true,
      error: null,
      createHabit: vi.fn(),
      deleteHabit: vi.fn(),
      mutate: vi.fn(),
    });

    render(<HabitList onCreateClick={mockOnCreateClick} />);

    // Should show 3 skeleton placeholders
    const skeletons = document.querySelectorAll('.animate-pulse');
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it('displays error state with retry button', async () => {
    const user = userEvent.setup();
    const errorMessage = 'Failed to load habits';

    vi.spyOn(useHabitsModule, 'useHabits').mockReturnValue({
      habits: [],
      isLoading: false,
      error: { message: errorMessage } as any,
      createHabit: vi.fn(),
      deleteHabit: vi.fn(),
      mutate: vi.fn(),
    });

    render(<HabitList onCreateClick={mockOnCreateClick} />);

    expect(screen.getByText(/error al cargar hábitos/i)).toBeInTheDocument();
    expect(screen.getByText(errorMessage)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /reintentar/i })).toBeInTheDocument();
  });

  it('renders grid with responsive columns', () => {
    const { container } = render(
      <HabitList onCreateClick={mockOnCreateClick} />
    );

    const grid = container.querySelector('.grid');
    expect(grid).toHaveClass('grid-cols-1', 'md:grid-cols-2', 'lg:grid-cols-3');
  });

  it('renders correct number of habit cards', () => {
    render(<HabitList onCreateClick={mockOnCreateClick} />);

    const cards = screen.getAllByRole('button', { name: /ver detalles/i });
    expect(cards).toHaveLength(mockHabits.length);
  });

  it('handles null habits gracefully', () => {
    vi.spyOn(useHabitsModule, 'useHabits').mockReturnValue({
      habits: null as any,
      isLoading: false,
      error: null,
      createHabit: vi.fn(),
      deleteHabit: vi.fn(),
      mutate: vi.fn(),
    });

    render(<HabitList onCreateClick={mockOnCreateClick} />);

    // Should show empty state
    expect(
      screen.getByText(/no tienes hábitos registrados aún/i)
    ).toBeInTheDocument();
  });

  it('does not show error when loading', () => {
    vi.spyOn(useHabitsModule, 'useHabits').mockReturnValue({
      habits: [],
      isLoading: true,
      error: { message: 'Error' } as any,
      createHabit: vi.fn(),
      deleteHabit: vi.fn(),
      mutate: vi.fn(),
    });

    render(<HabitList onCreateClick={mockOnCreateClick} />);

    // Should show loading state, not error
    expect(screen.queryByText(/error al cargar/i)).not.toBeInTheDocument();
    const skeletons = document.querySelectorAll('.animate-pulse');
    expect(skeletons.length).toBeGreaterThan(0);
  });
});
