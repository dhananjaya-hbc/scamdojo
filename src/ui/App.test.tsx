import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import fixture from '../../scripts/fixtures/valid/lk/fixture-ok.json';
import type { Scam } from '../engine/types';
import { App } from './App';
import { mockReducedMotion, renderWithI18n } from './test-utils';

const scam = fixture as Scam;

describe('App', () => {
  beforeEach(() => {
    localStorage.clear();
    window.location.hash = '';
    mockReducedMotion(true);
  });

  it('keeps the player’s place when the language changes', async () => {
    const user = userEvent.setup();
    window.location.hash = '#/play/fixture-ok';
    renderWithI18n(<App scams={[scam]} />);

    await user.click(await screen.findByRole('button', { name: 'Ask more' }));
    await screen.findByText('Send your card number');
    await user.click(screen.getByRole('button', { name: 'සිංහල' }));

    expect(screen.getByText('ඔබේ කාඩ් අංකය එවන්න')).toBeInTheDocument();
    expect(screen.getByText('තව අහන්න')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'යවන්න' })).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('si');
  });
});
