import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import fixture from '../../scripts/fixtures/valid/lk/fixture-ok.json';
import type { Scam } from '../engine/types';
import { Game, TYPING_DELAY_MS } from './Game';
import { mockReducedMotion, renderWithI18n } from './test-utils';

const scam = fixture as Scam;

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
    renderWithI18n(<Game scam={scam} onFinish={() => {}} onExit={() => {}} />);
    await screen.findByRole('button', { name: 'Ask more' });
    await user.tab(); // Restart
    await user.tab(); // Ignore
    await user.tab(); // Ask more
    expect(screen.getByRole('button', { name: 'Ask more' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(await screen.findByRole('button', { name: 'Stop' })).toHaveFocus();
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
