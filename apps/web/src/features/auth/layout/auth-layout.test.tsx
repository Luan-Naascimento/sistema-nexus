import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { expectNoA11yViolations } from '@/test/a11y';
import { AuthLayout } from './auth-layout';

function renderLayout() {
  return render(
    <AuthLayout>
      <h1>Acesse sua conta</h1>
    </AuthLayout>,
  );
}

describe('AuthLayout', () => {
  it('tem uma única região principal com o conteúdo da página', () => {
    renderLayout();
    const principal = screen.getByRole('main');
    expect(within(principal).getByRole('heading', { name: 'Acesse sua conta' })).toBeVisible();
  });

  it('mostra o selo "Ambiente seguro"', () => {
    renderLayout();
    expect(screen.getByText('Ambiente seguro')).toBeVisible();
  });

  it('mostra a mensagem da marca e o aviso de dados ilustrativos', () => {
    renderLayout();
    expect(screen.getAllByText('Alunos, acessos e caixa no mesmo lugar.').length).toBeGreaterThan(
      0,
    );
    expect(screen.getByText('Dados ilustrativos')).toBeInTheDocument();
  });

  it('tem os links úteis dentro de uma navegação nomeada', () => {
    renderLayout();
    const nav = screen.getByRole('navigation', { name: 'Links úteis' });
    expect(
      within(nav)
        .getAllByRole('link')
        .map((l) => l.textContent),
    ).toEqual(['Site', 'Central de ajuda', 'Contato']);
  });

  it('oferece o atalho "Pular para o conteúdo" apontando para a região principal', () => {
    renderLayout();
    const atalho = screen.getByRole('link', { name: 'Pular para o conteúdo' });
    expect(atalho).toHaveAttribute('href', '#conteudo');
    expect(screen.getByRole('main')).toHaveAttribute('id', 'conteudo');
  });

  it('esconde a ilustração com dados de exemplo da leitura de tela', () => {
    renderLayout();
    const cartao = screen.getByText('Mariana Souza');
    expect(cartao.closest('[aria-hidden="true"]')).not.toBeNull();
  });

  it('não tem violações de acessibilidade', async () => {
    const { container } = renderLayout();
    await expectNoA11yViolations(container);
  });
});
