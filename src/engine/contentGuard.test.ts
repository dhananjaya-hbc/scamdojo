import { scanText } from './contentGuard';

describe('scanText', () => {
  it('allows .example links and masked numbers', () => {
    expect(scanText('Visit swiftlanka.example or call 07X XXX XXXX')).toEqual([]);
  });

  it('catches real-looking links, phone numbers and brands', () => {
    const kinds = scanText('Pay at track-parcel.lk, call 0771234567, from Dialog').map((h) => h.kind);
    expect(kinds).toEqual(expect.arrayContaining(['link', 'phone', 'brand']));
  });

  it('matches brands on word boundaries only', () => {
    expect(scanText('a dialogue box')).toEqual([]);
  });
});
