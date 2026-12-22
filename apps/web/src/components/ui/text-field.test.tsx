import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { expectNoA11yViolations } from '@/test/a11y';
import { TextField } from './text-field';

describe('TextField', () => {
  it('liga o rótulo ao campo', async () => {
    render(<TextField label="E-mail" />);
    await userEvent.type(screen.getByLabelText('E-mail'), 'ana@exemplo.com');
    expect(screen.getByLabelText('E-mail')).toHaveValue('ana@exemplo.com');
  });

  it('sem erro não marca o campo como inválido', () => {
    render(<TextField label="E-mail" />);
    const input = screen.getByLabelText('E-mail');
    expect(input).not.toHaveAttribute('aria-invalid');
    expect(input).not.toHaveAttribute('aria-describedby');
  });

  it('com erro marca aria-invalid, liga a mensagem por aria-describedby e anuncia como alerta', () => {
    render(<TextField label="Senha" error="Senha incorreta. Confira e tente de novo." />);
    const input = screen.getByLabelText('Senha');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    const alerta = screen.getByRole('alert');
    expect(alerta).toHaveTextContent('Senha incorreta. Confira e tente de novo.');
    expect(input).toHaveAccessibleDescription('Senha incorreta. Confira e tente de novo.');
  });

  it('junta dica e erro na descrição acessível', () => {
    render(<TextField label="Nome" hint="Como aparece para os alunos." error="Informe o nome." />);
    expect(screen.getByLabelText('Nome')).toHaveAccessibleDescription(
      'Como aparece para os alunos. Informe o nome.',
    );
  });

  it('esconde o ícone decorativo da leitura de tela e mostra o elemento à direita', () => {
    render(
      <TextField
        label="Senha"
        leading={<svg data-testid="icone" />}
        trailing={<button type="button">Mostrar senha</button>}
      />,
    );
    expect(screen.getByTestId('icone').closest('[aria-hidden]')).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Mostrar senha' })).toBeVisible();
  });

  it('repassa atributos do input (type, autoComplete)', () => {
    render(<TextField label="Senha" type="password" autoComplete="current-password" />);
    const input = screen.getByLabelText('Senha');
    expect(input).toHaveAttribute('type', 'password');
    expect(input).toHaveAttribute('autocomplete', 'current-password');
  });

  it('não tem violações de acessibilidade, com e sem erro', async () => {
    const { container, rerender } = render(
      <TextField label="E-mail" hint="Use o e-mail da academia." />,
    );
    await expectNoA11yViolations(container);
    rerender(<TextField label="E-mail" error="Informe um e-mail válido." />);
    await expectNoA11yViolations(container);
  });
});
