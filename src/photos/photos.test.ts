/**
 * @jest-environment node
 */
import * as MediaLibrary from 'expo-media-library';
import { NOW_F, seedFixtureF } from '../../test/fixtures/fixtureF';
import { files as fs, resetFiles } from '../../test/helpers/fileSystemMock';
import { useCaseDeps as makeDeps } from '../../test/helpers/useCaseDeps';
import { addPhotos, deletePhoto } from './addPhotos';
import { importPhoto } from './importer';
import { photoFiles, saveCopy } from './store';

jest.mock('expo-file-system', () => jest.requireActual('../../test/helpers/fileSystemMock'));
jest.mock('expo-crypto', () => {
  let n = 0;
  return { randomUUID: () => `u${++n}` };
});
jest.mock('expo-media-library', () => ({ requestPermissionsAsync: jest.fn(), Asset: { create: jest.fn() } }));

/** Decoded (oriented) size per source uri; every save is recorded. */
const mockDecoded: Record<string, [number, number]> = {};
const mockSaves: { width: number; height: number; options: unknown }[] = [];
jest.mock('expo-image-manipulator', () => {
  const ref = (width: number, height: number) => ({
    width,
    height,
    saveAsync: async (options: unknown) => {
      const { files } = jest.requireActual('../../test/helpers/fileSystemMock');
      const uri = `cache/manipulator/${mockSaves.length}.jpg`;
      files.set(uri, 1000 + mockSaves.length);
      mockSaves.push({ width, height, options });
      return { uri, width, height };
    },
  });
  return {
    SaveFormat: { JPEG: 'jpeg' },
    ImageManipulator: {
      manipulate: (src: string | { width: number; height: number }) => {
        const decoded = typeof src === 'string' ? mockDecoded[src] : [src.width, src.height];
        if (!decoded) throw new Error(`cannot decode ${String(src)}`);
        let size: { width: number; height: number } | null = null;
        const ctx = {
          resize: (s: { width: number; height: number }) => {
            size = s;
            return ctx;
          },
          renderAsync: async () => (size ? ref(size.width, size.height) : ref(decoded[0]!, decoded[1]!)),
        };
        return ctx;
      },
    },
  };
});

const permission = MediaLibrary.requestPermissionsAsync as jest.Mock;
const createAsset = MediaLibrary.Asset.create as jest.Mock;
const picked = (name: string, w: number, h: number) => {
  mockDecoded[`cache/picker/${name}`] = [w, h];
  fs.set(`cache/picker/${name}`, 5_000_000);
  return `cache/picker/${name}`;
};
const appFiles = () => [...fs.keys()].filter((k) => k.startsWith('doc/attachments/')).sort();

beforeEach(() => {
  resetFiles();
  mockSaves.length = 0;
  jest.clearAllMocks();
  permission.mockResolvedValue({ granted: true });
});

describe('importPhoto (TECHNICAL-iOS §11)', () => {
  it('IM01: 4000×3000 → re-encoded JPEG 0.85 at 2048×1536 in attachments/<uuid>.jpg; temp files gone', async () => {
    const uri = picked('a.jpg', 4000, 3000);
    const p = await importPhoto(uri);
    expect(mockSaves).toEqual([{ width: 2048, height: 1536, options: { format: 'jpeg', compress: 0.85 } }]);
    expect(p).toEqual({ name: expect.stringMatching(/^u\d+\.jpg$/), width: 2048, height: 1536, sizeBytes: 1000 });
    expect(appFiles()).toEqual([`doc/attachments/${p.name}`]);
    expect(fs.has(uri)).toBe(false);
    expect([...fs.keys()].some((k) => k.startsWith('cache/'))).toBe(false);
  });

  it('IM04: a small photo is still re-encoded (no metadata), size kept', async () => {
    const p = await importPhoto(picked('b.jpg', 1600, 1200));
    expect(mockSaves).toEqual([{ width: 1600, height: 1200, options: { format: 'jpeg', compress: 0.85 } }]);
    expect([p.width, p.height]).toEqual([1600, 1200]);
  });

  it('IM06: a 4000×3000 file with orientation 6 decodes as 3000×4000 → 1536×2048', async () => {
    const p = await importPhoto(picked('c.jpg', 3000, 4000));
    expect([p.width, p.height]).toEqual([1536, 2048]);
  });

  it('a source outside the cache is never deleted', async () => {
    mockDecoded['doc/elsewhere.jpg'] = [10, 10];
    fs.set('doc/elsewhere.jpg', 1);
    await importPhoto('doc/elsewhere.jpg');
    expect(fs.has('doc/elsewhere.jpg')).toBe(true);
  });
});

describe('saveCopy: INTERNAL / GALLERY', () => {
  it('INTERNAL never touches Photos', async () => {
    expect(await saveCopy('x.jpg', 'INTERNAL')).toBe('INTERNAL');
    expect(permission).not.toHaveBeenCalled();
  });

  it('GALLERY granted → add-only copy in Photos, app copy kept', async () => {
    expect(await saveCopy('x.jpg', 'GALLERY')).toBe('GALLERY');
    expect(permission).toHaveBeenCalledWith(true);
    expect(createAsset).toHaveBeenCalledWith('doc/attachments/x.jpg');
  });

  it('GALLERY denied or failing → INTERNAL', async () => {
    permission.mockResolvedValueOnce({ granted: false });
    expect(await saveCopy('x.jpg', 'GALLERY')).toBe('INTERNAL');
    createAsset.mockRejectedValueOnce(new Error('no'));
    expect(await saveCopy('x.jpg', 'GALLERY')).toBe('INTERNAL');
  });
});

async function setup(photoStorage: 'INTERNAL' | 'GALLERY' = 'INTERNAL') {
  const { d } = await makeDeps(NOW_F, undefined, { photoStorage });
  const f = await seedFixtureF(d);
  return { d, f };
}
type Deps = Awaited<ReturnType<typeof setup>>['d'];
const rows = (d: Deps, id: number) => d.repos.attachments.forOwner('REMINDER', id);

describe('addPhotos / deletePhoto', () => {
  it('AT01b: owner has 7, picker returns 4 → only 3 imported, positions 7, 8, 9', async () => {
    const { d, f } = await setup();
    const seven = Array.from({ length: 7 }, (_, i) => picked(`s${i}.jpg`, 100, 100));
    await addPhotos(d, { type: 'REMINDER', id: f.r.R1 }, seven);
    mockSaves.length = 0;
    const r = await addPhotos(d, { type: 'REMINDER', id: f.r.R1 }, ['p1', 'p2', 'p3', 'p4'].map((n) => picked(n, 3000, 2000)));
    expect(r).toMatchObject({ added: 3, savedInside: false });
    expect(mockSaves).toHaveLength(3);
    const all = await rows(d, f.r.R1);
    expect(all.map((a) => a.position)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(all[9]).toMatchObject({ storage: 'INTERNAL', width: 2048, height: 1365, createdAt: d.clock.now() });
    expect(appFiles()).toHaveLength(10);
  });

  it('AT02b: a full owner imports nothing', async () => {
    const { d, f } = await setup();
    const ten = Array.from({ length: 10 }, (_, i) => picked(`t${i}.jpg`, 10, 10));
    await addPhotos(d, { type: 'REMINDER', id: f.r.R1 }, ten);
    mockSaves.length = 0;
    expect((await addPhotos(d, { type: 'REMINDER', id: f.r.R1 }, [picked('z.jpg', 10, 10)])).added).toBe(0);
    expect(mockSaves).toHaveLength(0);
  });

  it('GALLERY denied → rows stored INTERNAL and «در داخل برنامه ذخیره شد» is due', async () => {
    const { d, f } = await setup('GALLERY');
    permission.mockResolvedValue({ granted: false });
    const r = await addPhotos(d, { type: 'PAYMENT', id: f.p.P1 }, [picked('g.jpg', 10, 10)]);
    expect(r).toMatchObject({ added: 1, savedInside: true });
    expect((await d.repos.attachments.forOwner('PAYMENT', f.p.P1))[0]!.storage).toBe('INTERNAL');
  });

  it('GALLERY granted → row GALLERY with the app copy kept; an unreadable photo is skipped', async () => {
    const { d, f } = await setup('GALLERY');
    const r = await addPhotos(d, { type: 'REMINDER', id: f.r.R2 }, ['cache/picker/missing.jpg', picked('ok.jpg', 10, 10)]);
    expect(r).toMatchObject({ added: 1, savedInside: false });
    const [a] = await rows(d, f.r.R2);
    expect(a).toMatchObject({ storage: 'GALLERY', position: 0 });
    expect(fs.has(`doc/attachments/${a!.location}`)).toBe(true);
  });

  it('AT03: deletePhoto removes the row and the app file; the rest re-packed', async () => {
    const { d, f } = await setup();
    await addPhotos(d, { type: 'REMINDER', id: f.r.R1 }, [picked('a', 10, 10), picked('b', 10, 10), picked('c', 10, 10)]);
    const [, middle] = await rows(d, f.r.R1);
    await deletePhoto(d, middle!);
    expect((await rows(d, f.r.R1)).map((a) => a.position)).toEqual([0, 1]);
    expect(appFiles()).toHaveLength(2);
    expect(await photoFiles.exists(middle!.location)).toBe(false);
  });
});
