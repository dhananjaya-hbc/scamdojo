import { shareLink } from './share';

const data = { title: 'ScamDojo', text: 'Practise', url: 'https://example.org/scamdojo/' };
const nav = (overrides: Partial<Navigator>) => overrides as Navigator;

describe('shareLink', () => {
  it('uses the native share sheet when available', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    expect(await shareLink(data, nav({ share }))).toBe('shared');
    expect(share).toHaveBeenCalledWith(data);
  });

  it('treats a dismissed share sheet as cancelled', async () => {
    const share = vi.fn().mockRejectedValue(Object.assign(new Error('x'), { name: 'AbortError' }));
    expect(await shareLink(data, nav({ share }))).toBe('cancelled');
  });

  it('copies the link when sharing is not supported', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    expect(await shareLink(data, nav({ clipboard: { writeText } as unknown as Clipboard }))).toBe('copied');
    expect(writeText).toHaveBeenCalledWith(data.url);
  });

  it('falls back to manual copy when the clipboard fails', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('denied'));
    expect(await shareLink(data, nav({ clipboard: { writeText } as unknown as Clipboard }))).toBe('manual');
    expect(await shareLink(data, nav({}))).toBe('manual');
  });
});
