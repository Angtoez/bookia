import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ThemeToggle } from '../../src/components/ThemeToggle.jsx';
import { THEME_KEY } from '../../src/hooks/useTheme.js';

afterEach(() => {
  document.documentElement.classList.remove('dark');
  localStorage.clear();
});

describe('ThemeToggle', () => {
  it('empieza en modo claro', () => {
    render(<ThemeToggle />);
    expect(screen.getByRole('switch', { name: 'Modo oscuro' })).toHaveAttribute(
      'aria-checked',
      'false',
    );
    expect(document.documentElement).not.toHaveClass('dark');
  });

  it('activa el modo oscuro, lo guarda en el navegador y vuelve al claro', () => {
    render(<ThemeToggle />);
    const toggle = screen.getByRole('switch', { name: 'Modo oscuro' });

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    expect(document.documentElement).toHaveClass('dark');
    expect(localStorage.getItem(THEME_KEY)).toBe('dark');

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    expect(document.documentElement).not.toHaveClass('dark');
    expect(localStorage.getItem(THEME_KEY)).toBeNull();
  });

  it('refleja el modo ya aplicado al cargar la página', () => {
    document.documentElement.classList.add('dark');
    render(<ThemeToggle />);
    expect(screen.getByRole('switch', { name: 'Modo oscuro' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
  });
});
