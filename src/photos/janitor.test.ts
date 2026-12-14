/**
 * @jest-environment node
 */
import { NOW_F, seedFixtureF } from '../../test/fixtures/fixtureF';
import { Directory, files as fs, resetFiles } from '../../test/helpers/fileSystemMock';
import { useCaseDeps as makeDeps } from '../../test/helpers/useCaseDeps';
import type { Attachment } from '../domain/model/attachment';
import type { PhotoFiles } from '../domain/photos/ownership';
import { cleanPhotos } from './janitor';
import { photoFiles } from './store';

jest.mock('expo-file-system', () => jest.requireActual('../../test/helpers/fileSystemMock'));
jest.mock('expo-media-library', () => ({}));
jest.mock('../notify/runtime', () => ({ appDeps: jest.fn() }));

beforeEach(resetFiles);

async function setup() {
  const { d } = await makeDeps(NOW_F);
  return { d, f: await seedFixtureF(d) };
}

describe('janitor (AT09, OR03–OR06)', () => {
  it('deletes rows of missing owners and unreferenced files; living owners untouched', async () => {
    const { d, f } = await setup();
    const save = (over: Partial<Attachment>) =>
      d.repos.attachments.save({
        id: 0, ownerType: 'REMINDER', ownerId: f.r.R1, storage: 'INTERNAL', location: 'keep.jpg', width: 1, height: 1,
        sizeBytes: 1, position: 0, createdAt: 1, ...over,
      });
    await save({});
    await save({ ownerId: 9999, location: 'gone-r.jpg' });
    await save({ ownerType: 'PAYMENT', ownerId: 9999, location: 'gone-p.jpg', storage: 'GALLERY' });
    await save({ ownerType: 'PAYMENT', ownerId: f.p.P1, location: 'receipt.jpg' });
    const names = new Set(['keep.jpg', 'gone-r.jpg', 'gone-p.jpg', 'receipt.jpg', 'stray.jpg']);
    const files: PhotoFiles = {
      list: async () => [...names],
      exists: async (n) => names.has(n),
      remove: async (n) => {
        names.delete(n);
      },
    };
    await cleanPhotos(d.repos, files);
    expect([...names].sort()).toEqual(['keep.jpg', 'receipt.jpg']);
    expect((await d.repos.attachments.all()).map((a) => a.location).sort()).toEqual(['keep.jpg', 'receipt.jpg']);
  });

  it('photoFiles lists only the files of the attachments folder', async () => {
    expect(await photoFiles.list()).toEqual([]);
    new Directory('doc/attachments').create();
    new Directory('doc/attachments/sub').create();
    fs.set('doc/attachments/a.jpg', 1);
    fs.set('doc/other/b.jpg', 1);
    expect(await photoFiles.list()).toEqual(['a.jpg']);
  });
});
