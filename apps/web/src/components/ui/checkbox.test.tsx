import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '@/test/a11y';
import { Checkbox } from './checkbox';

describe('Checkbox', () => {
  it('alterna ao clicar na caixa', async () => {
    render(<Checkbox label="Manter conectado" />);
    const box = screen.getByRole('checkbox', { name: 'Manter conectado' });
    expect(box).not.toBeChecked();
    await userEvent.click(box);
    expect(box).toBeChecked();
    await userEvent.click(box);
    expect(box).not.toBeChecked();
  });

  it('alterna ao clicar no texto', async () => {
    render(<Checkbox label="Manter conectado" />);
    await userEvent.click(screen.getByText('Manter conectado'));
    expect(screen.getByRole('checkbox')).toBeChecked();
  });

  it('alterna pelo teclado com a barra de espaço', async () => {
    render(<Checkbox label="Manter conectado" />);
    await userEvent.tab();
    expect(screen.getByRole('checkbox')).toHaveFocus();
    await userEvent.keyboard(' ');
    expect(screen.getByRole('checkbox')).toBeChecked();
  });

  it('avisa a mudança com onCheckedChange', async () => {
    const onCheckedChange = vi.fn();
    render(<Checkbox label="Manter conectado" onCheckedChange={onCheckedChange} />);
    await userEvent.click(screen.getByRole('checkbox'));
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });

  it('desabilitada não alterna', async () => {
    render(<Checkbox label="Manter conectado" disabled />);
    await userEvent.click(screen.getByRole('checkbox'));
    expect(screen.getByRole('checkbox')).not.toBeChecked();
  });

  it('não tem violações de acessibilidade', async () => {
    const { container } = render(<Checkbox label="Manter conectado" defaultChecked />);
    await expectNoA11yViolations(container);
  });
});
