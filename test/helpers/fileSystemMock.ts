/** In-memory stand-in for `expo-file-system` (File / Directory / Paths): `files` maps uri → size. */
export const files = new Map<string, number>();
export const dirs = new Set<string>();

type Part = string | { uri: string };
const join = (parts: Part[]) => parts.map((p) => (typeof p === 'string' ? p : p.uri)).join('/');

export class File {
  uri: string;
  constructor(...parts: Part[]) {
    this.uri = join(parts);
  }
  get name() {
    return this.uri.slice(this.uri.lastIndexOf('/') + 1);
  }
  get exists() {
    return files.has(this.uri);
  }
  get size() {
    return files.get(this.uri) ?? 0;
  }
  delete() {
    if (!files.delete(this.uri)) throw new Error(`no file ${this.uri}`);
  }
  async move(to: File) {
    if (!files.has(this.uri)) throw new Error(`no file ${this.uri}`);
    files.set(to.uri, files.get(this.uri)!);
    files.delete(this.uri);
    this.uri = to.uri;
  }
}

export class Directory {
  uri: string;
  constructor(...parts: Part[]) {
    this.uri = join(parts);
  }
  get exists() {
    return dirs.has(this.uri);
  }
  create() {
    dirs.add(this.uri);
  }
  list() {
    const inside = [...files.keys()].filter((k) => k.slice(0, k.lastIndexOf('/')) === this.uri).map((k) => new File(k));
    const sub = [...dirs].filter((k) => k.slice(0, k.lastIndexOf('/')) === this.uri).map((k) => new Directory(k));
    return [...inside, ...sub];
  }
}

export const Paths = { document: new Directory('doc'), cache: new Directory('cache') };

export function resetFiles() {
  files.clear();
  dirs.clear();
}
