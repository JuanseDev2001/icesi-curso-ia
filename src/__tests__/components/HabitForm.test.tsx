import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HabitForm } from '@/components/HabitForm';
import * as useHabitsModule from '@/hooks/useHabits';

describe('HabitForm', () => {
  const mockCreateHabit = vi.fn();
  const mockOnSuccess = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(useHabitsModule, 'useHabits').mockReturnValue({
      habits: [],
      isLoading: false,
      error: null,
      createHabit: mockCreateHabit,
      deleteHabit: vi.fn(),
      mutate: vi.fn(),
    });
  });

  it('renders form with required inputs', () => {
    render(<HabitForm />);

    expect(screen.getByLabelText(/nombre del hábito/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/descripción/i)).toBeInTheDocument();
    expect(screen.getByText(/diariamente/i)).toBeInTheDocument();
    expect(screen.getByText(/semanalmente/i)).toBeInTheDocument();
  });

  it('submits form successfully with valid data', async () => {
    const user = userEvent.setup();
    mockCreateHabit.mockResolvedValueOnce(undefined);

    render(<HabitForm onSuccess={mockOnSuccess} />);

    const nameInput = screen.getByLabelText(/nombre del hábito/i);
    const descriptionInput = screen.getByLabelText(/descripción/i);
    const submitButton = screen.getByRole('button', { name: /crear hábito/i });

    await user.type(nameInput, 'Ejercicio');
    await user.type(descriptionInput, 'Hacer 30 minutos de ejercicio');
    await user.click(submitButton);

    await waitFor(() => {
      expect(mockCreateHabit).toHaveBeenCalledWith({
        name: 'Ejercicio',
        description: 'Hacer 30 minutos de ejercicio',
        frequency: 'daily',
      });
    });

    expect(mockOnSuccess).toHaveBeenCalled();
  });

  it('displays error message when API fails', async () => {
    const user = userEvent.setup();
    const errorMessage = 'Error creating habit';
    mockCreateHabit.mockRejectedValueOnce(new Error(errorMessage));

    vi.spyOn(useHabitsModule, 'useHabits').mockReturnValue({
      habits: [],
      isLoading: false,
      error: { message: errorMessage } as any,
      createHabit: mockCreateHabit,
      deleteHabit: vi.fn(),
      mutate: vi.fn(),
    });

    render(<HabitForm />);

    const nameInput = screen.getByLabelText(/nombre del hábito/i);
    const submitButton = screen.getByRole('button', { name: /crear hábito/i });

    await user.type(nameInput, 'Ejercicio');
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(errorMessage)).toBeInTheDocument();
    });
  });

  it('disables inputs and button during submission', async () => {
    // Simular loading state
    vi.spyOn(useHabitsModule, 'useHabits').mockReturnValue({
      habits: [],
      isLoading: true,
      error: null,
      createHabit: mockCreateHabit,
      deleteHabit: vi.fn(),
      mutate: vi.fn(),
    });

    render(<HabitForm />);

    const nameInput = screen.getByLabelText(/nombre del hábito/i) as HTMLInputElement;
    const submitButton = screen.getByRole('button', { name: /creando/i }) as HTMLButtonElement;

    expect(nameInput.disabled).toBe(true);
    expect(submitButton.disabled).toBe(true);
  });

  it('respects frequency selection', async () => {
    const user = userEvent.setup();
    mockCreateHabit.mockResolvedValueOnce(undefined);

    render(<HabitForm onSuccess={mockOnSuccess} />);

    const nameInput = screen.getByLabelText(/nombre del hábito/i);
    const weeklyRadio = screen.getByRole('radio', { name: /semanalmente/i });
    const submitButton = screen.getByRole('button', { name: /crear hábito/i });

    await user.type(nameInput, 'Lectura');
    await user.click(weeklyRadio);
    await user.click(submitButton);

    await waitFor(() => {
      expect(mockCreateHabit).toHaveBeenCalledWith({
        name: 'Lectura',
        frequency: 'weekly',
      });
    });
  });

  it('validates required fields before submission', async () => {
    const user = userEvent.setup();

    render(<HabitForm />);

    const submitButton = screen.getByRole('button', { name: /crear hábito/i });
    await user.click(submitButton);

    // No debería llamar a createHabit si el nombre está vacío
    expect(mockCreateHabit).not.toHaveBeenCalled();
  });

  it('clears form after successful submission', async () => {
    const user = userEvent.setup();
    mockCreateHabit.mockResolvedValueOnce(undefined);

    render(<HabitForm />);

    const nameInput = screen.getByLabelText(/nombre del hábito/i) as HTMLInputElement;
    const descriptionInput = screen.getByLabelText(/descripción/i) as HTMLTextAreaElement;
    const submitButton = screen.getByRole('button', { name: /crear hábito/i });

    await user.type(nameInput, 'Ejercicio');
    await user.type(descriptionInput, 'Hacer ejercicio');
    await user.click(submitButton);

    await waitFor(() => {
      expect(nameInput.value).toBe('');
      expect(descriptionInput.value).toBe('');
    });
  });
});
