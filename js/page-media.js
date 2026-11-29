const printAssets = ['cover', 'chapter', 'archive'].map((name) => [
  '--print-' + name, 'assets/images/background-' + name + '-print.webp'
]);

export function createPageMedia() {
  const loaded = new Map();
  const references = [...document.querySelectorAll('img[src], video[poster], video source[src], [data-src], [data-preview-img], a[href^="assets/"]')]
    .flatMap((element) => ['src', 'poster', 'data-src', 'data-preview-img', 'href']
      .map((attribute) => [element, attribute, element.getAttribute(attribute)])
      .filter(([, , path]) => path?.startsWith('assets/')));
  const paths = [...new Set([
    ...references.map(([, , path]) => path),
    ...printAssets.map(([, path]) => path)
  ])];

  function resolve(path) {
    return loaded.get(path) ?? path;
  }

  async function preload(path) {
    const response = await fetch(path, { signal: AbortSignal.timeout(60000) });
    if (!response.ok) throw new Error(path + ': ' + response.status);
    const url = URL.createObjectURL(await response.blob());
    if (!path.endsWith('.mp4')) {
      const image = new Image();
      image.src = url;
      try {
        await image.decode();
      } catch (error) {
        URL.revokeObjectURL(url);
        throw error;
      }
    }
    loaded.set(path, url);
  }

  async function load(onProgress) {
    const pending = paths.filter((path) => !loaded.has(path));
    let cursor = 0;
    onProgress(loaded.size, paths.length);
    await Promise.all(Array.from({ length: Math.min(5, pending.length) }, async () => {
      while (cursor < pending.length) {
        const path = pending[cursor++];
        try {
          await preload(path);
        } catch {
          continue;
        }
        onProgress(loaded.size, paths.length);
      }
    }));
    return loaded.size === paths.length;
  }

  function bind() {
    references.forEach(([element, attribute, path]) => {
      if (attribute === 'src' || attribute === 'poster') element.setAttribute(attribute, resolve(path));
    });
    printAssets.forEach(([property, path]) => {
      document.documentElement.style.setProperty(property, 'url("' + resolve(path) + '")');
    });
    document.querySelectorAll('main video').forEach((video) => {
      video.preload = 'none';
      video.load();
    });
  }

  return { load, bind, resolve };
}
