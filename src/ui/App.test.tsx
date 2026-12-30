import { screen, within } from '@testing-library/react';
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

  it('goes from home to a scenario, then to the score page, and shares', async () => {
    const user = userEvent.setup();
    renderWithI18n(<App scams={[scam]} />);

    await user.click(screen.getByRole('link', { name: 'Start playing' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'TestCo' })).toHaveFocus();
    await user.click(await screen.findByRole('button', { name: 'Ignore' }));
    expect(await screen.findByRole('heading', { name: 'Safe' })).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'See your score' }));
    expect(await screen.findByText('You handled 1 of 1 scenarios safely.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Your score' })).toHaveFocus();
    expect(screen.getByText('You stayed safe')).toBeInTheDocument();

    // No share sheet and a blocked clipboard: the link is shown to copy by hand.
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: () => Promise.reject(new Error('denied')) },
      configurable: true,
    });
    await user.click(screen.getByRole('button', { name: 'Share ScamDojo' }));
    expect(await screen.findByRole('textbox', { name: 'Copy this link:' })).toHaveValue(
      `${location.origin}${location.pathname}`,
    );

    await user.click(screen.getByRole('button', { name: 'Clear results and play again' }));
    expect(screen.getByText('You have not finished any scenarios yet.')).toBeInTheDocument();
  });

  it('marks English fallback text when a scenario has no Sinhala', async () => {
    const user = userEvent.setup();
    const englishOnly: Scam = {
      ...JSON.parse(JSON.stringify(scam), (key, v) => (key === 'si' ? undefined : v)),
      id: 'us-test',
      country: 'us',
    };
    renderWithI18n(<App scams={[scam, englishOnly]} />, 'si');

    // Home: only the untranslated scenario is labelled.
    const translatedCard = screen.getByRole('link', { name: /පරීක්ෂණ වංචාව/ });
    const englishCard = screen.getByRole('link', { name: /Test scam/ });
    expect(within(englishCard).getByText('ඉංග්‍රීසියෙන් පමණි')).toBeInTheDocument();
    expect(within(translatedCard).queryByText('ඉංග්‍රීසියෙන් පමණි')).not.toBeInTheDocument();
    expect(within(englishCard).getByText('Test scam')).toHaveAttribute('lang', 'en');

    // Chat: English text shown in Sinhala mode is marked for screen readers.
    await user.click(englishCard);
    expect(await screen.findByText('Pay now at testco.example')).toHaveAttribute('lang', 'en');
    expect(screen.getByRole('button', { name: 'Ask more' })).toContainHTML('<span lang="en">Ask more</span>');
    expect(document.documentElement.lang).toBe('si');
  });

  it('groups scenarios under a heading per country', async () => {
    const user = userEvent.setup();
    const usScam: Scam = { ...scam, id: 'us-test', country: 'us', title: { en: 'US test scam' } };
    renderWithI18n(<App scams={[scam, usScam]} />);

    const lk = screen.getByRole('region', { name: 'Sri Lanka' });
    const us = screen.getByRole('region', { name: 'United States' });
    expect(within(lk).getByRole('heading', { level: 3, name: 'Sri Lanka' })).toBeInTheDocument();
    expect(within(lk).getByRole('link', { name: /Test scam/ })).toBeInTheDocument();
    expect(within(lk).queryByRole('link', { name: /US test scam/ })).not.toBeInTheDocument();
    expect(within(us).getByRole('link', { name: /US test scam/ })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'සිංහල' }));
    expect(screen.getByRole('heading', { level: 3, name: 'ශ්‍රී ලංකාව' })).toBeInTheDocument();
  });

  it('shows one list without country headings when there is one country', () => {
    renderWithI18n(<App scams={[scam]} />);
    expect(screen.queryByRole('heading', { level: 3 })).not.toBeInTheDocument();
    expect(screen.getAllByRole('list')).toHaveLength(1);
  });

  it('links to the new-scam issue form from the home page', async () => {
    const user = userEvent.setup();
    renderWithI18n(<App scams={[scam]} />);

    const report = screen.getByRole('region', { name: 'Seen a scam we don’t have?' });
    const link = within(report).getByRole('link', { name: 'Report a scam from your country (opens in a new tab)' });
    expect(link).toHaveAttribute('href', 'https://github.com/dhananjaya-hbc/scamdojo/issues/new?template=new-scam.yml');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');

    await user.click(screen.getByRole('button', { name: 'සිංහල' }));
    expect(screen.getByRole('link', { name: 'ඔබේ රටේ වංචාවක් වාර්තා කරන්න (නව ටැබයක විවෘත වේ)' })).toHaveAttribute(
      'href',
      'https://github.com/dhananjaya-hbc/scamdojo/issues/new?template=new-scam.yml',
    );
  });

  it('does not mark text that is in the chosen language', async () => {
    window.location.hash = '#/play/fixture-ok';
    renderWithI18n(<App scams={[scam]} />, 'si');
    const message = await screen.findByText('testco.example හි දැන් ගෙවන්න');
    expect(message.closest('[lang="en"]')).toBeNull();
  });
});

