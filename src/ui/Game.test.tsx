import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import fixture from '../../scripts/fixtures/valid/lk/fixture-ok.json';
import { replyOrder } from '../engine/shuffle';
import type { Scam } from '../engine/types';
import type { Locale } from '../i18n/locales';
import { STRINGS } from '../i18n/strings';
import { Game, TYPING_DELAY_MS } from './Game';
import { LanguageSwitch } from './LanguageSwitch';
import { mockReducedMotion, renderWithI18n } from './test-utils';

const scam = fixture as Scam;

/** A seed that shows both of the fixture's steps in reverse order. */
const REVERSED = (() => {
  for (let seed = 0; ; seed++) {
    if (replyOrder(2, seed, 's1')[0] === 1 && replyOrder(2, seed, 's2')[0] === 1) return seed;
  }
})();

const replyLabels = (locale: Locale = 'en') =>
  within(screen.getByRole('group', { name: STRINGS[locale].chooseReply }))
    .getAllByRole('button')
    .map((b) => b.textContent);

beforeEach(() => {
  localStorage.clear();
  window.location.hash = '';
});

describe('Game with motion', () => {
  beforeEach(() => mockReducedMotion(false));
  afterEach(() => vi.useRealTimers());

  it('shows a typing indicator before each message', () => {
    vi.useFakeTimers();
    renderWithI18n(<Game scam={scam} onFinish={() => {}} onExit={() => {}} />);
    expect(screen.getByRole('status')).toHaveTextContent('TestCo is typing');
    expect(screen.queryByText('Pay now at testco.example')).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(TYPING_DELAY_MS));
    expect(screen.getByText('Pay now at testco.example')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});

describe('Game with reduced motion', () => {
  beforeEach(() => mockReducedMotion(true));

  it('plays to an ending, explains red flags in the replay, and restarts', async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    renderWithI18n(<Game scam={scam} onFinish={onFinish} onExit={() => {}} />);

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: 'Ask more' }));
    expect(await screen.findByText('Send your card number')).toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: 'Send it' }));

    expect(await screen.findByRole('heading', { name: 'Scammed' })).toHaveFocus();
    expect(screen.getByText('This was a scam.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Test source/ })).toHaveAttribute('rel', 'noopener noreferrer');
    expect(onFinish).toHaveBeenCalledWith('scammed');
    expect(onFinish).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Replay with red flags' }));
    const replay = await screen.findByRole('region', { name: /Replay/ });
    expect(within(replay).getByText(/Red flag: Urgency/)).toBeInTheDocument();
    expect(within(replay).getByText('Pressure.')).toBeInTheDocument();

    await user.click(within(replay).getByRole('button', { name: 'Restart' }));
    expect(await screen.findByRole('button', { name: 'Ignore' })).toBeInTheDocument();
    expect(screen.queryByText('Send your card number')).not.toBeInTheDocument();
  });

  it('can be played with the keyboard and keeps focus on the replies', async () => {
    const user = userEvent.setup();
    renderWithI18n(<Game scam={scam} seed={REVERSED} onFinish={() => {}} onExit={() => {}} />);
    await screen.findByRole('button', { name: 'Ask more' });
    await user.tab(); // Restart
    await user.tab(); // first reply shown: Ask more
    expect(screen.getByRole('button', { name: 'Ask more' })).toHaveFocus();
    await user.keyboard('{Enter}');
    await screen.findByText('Send your card number');
    const [first] = within(screen.getByRole('group', { name: 'Choose your reply' })).getAllByRole('button');
    expect(first).toHaveFocus();
  });

  it('shows replies in shuffled order and applies the reply that was clicked', async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    renderWithI18n(<Game scam={scam} seed={REVERSED} onFinish={onFinish} onExit={() => {}} />);
    await screen.findByRole('button', { name: 'Ask more' });
    expect(replyLabels()).toEqual(['Ask more', 'Ignore']);

    await user.click(screen.getByRole('button', { name: 'Ask more' }));
    await screen.findByText('Send your card number');
    expect(replyLabels()).toEqual(['Send it', 'Stop']);

    await user.click(screen.getByRole('button', { name: 'Stop' }));
    expect(await screen.findByRole('heading', { name: 'Close call' })).toBeInTheDocument();
    expect(onFinish).toHaveBeenCalledWith('risky');
  });

  it('keeps the reply order when the language changes', async () => {
    const user = userEvent.setup();
    renderWithI18n(
      <>
        <LanguageSwitch />
        <Game scam={scam} seed={REVERSED} onFinish={() => {}} onExit={() => {}} />
      </>,
    );
    await screen.findByRole('button', { name: 'Ask more' });
    await user.click(screen.getByRole('button', { name: 'සිංහල' }));
    expect(replyLabels('si')).toEqual(['තව අහන්න', 'නොසලකා හරින්න']);
  });

  it('labels speech in calls with "Caller" but not notes such as an SMS', async () => {
    const call: Scam = {
      ...scam,
      channel: 'call',
      steps: scam.steps.map((st, i) =>
        i === 0
          ? { ...st, messages: [...st.messages, { text: { en: '[SMS] Your code is 1234', si: '[SMS] කේතය 1234' }, note: true }] }
          : st,
      ),
    };
    renderWithI18n(<Game scam={call} onFinish={() => {}} onExit={() => {}} />);
    const speech = await screen.findByText(/Pay now at testco.example/);
    expect(speech).toHaveTextContent(/^Caller:/);
    const note = await screen.findByText('[SMS] Your code is 1234');
    expect(note).toHaveClass('bubble--note');
    expect(note).not.toHaveTextContent('Caller');
  });
});
