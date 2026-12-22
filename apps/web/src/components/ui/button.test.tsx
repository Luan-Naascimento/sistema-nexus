import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '@/test/a11y';
import { Button } from './button';

describe('Button', () => {
  it('chama onClick ao clicar', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Continuar</Button>);
    await userEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('com loading fica desabilitado, com aria-busy, e não dispara clique', async () => {
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        Entrar
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Entrar' });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('sem loading não tem aria-busy', () => {
    render(<Button>Entrar</Button>);
    expect(screen.getByRole('button')).not.toHaveAttribute('aria-busy');
  });

  it('usa type="button" por padrão e aceita type="submit"', () => {
    const { rerender } = render(<Button>A</Button>);
    expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
    rerender(<Button type="submit">A</Button>);
    expect(screen.getByRole('button')).toHaveAttribute('type', 'submit');
  });

  it('não tem violações de acessibilidade', async () => {
    const { container } = render(<Button loading>Entrar</Button>);
    await expectNoA11yViolations(container);
  });
});
