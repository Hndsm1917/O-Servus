import { saveFile } from './save-file';

describe('saveFile', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('offers the text under its name and lets go of it later', async () => {
    vi.useFakeTimers();
    const blobs: Blob[] = [];
    const revokeObjectURL = vi.fn();
    vi.stubGlobal('URL', Object.assign(class extends URL {}, { createObjectURL: (blob: Blob) => `blob:${blobs.push(blob)}`, revokeObjectURL }));
    const clicked: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      clicked.push(`${this.getAttribute('href')} ${this.download}`);
    });

    saveFile('Küche.csv', 'Tür', 'text/csv');

    expect(clicked).toEqual(['blob:1 Küche.csv']);
    expect(await blobs[0].text()).toBe('Tür');
    expect(blobs[0].type).toBe('text/csv');
    expect(revokeObjectURL).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:1');
  });
});
