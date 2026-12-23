// Every internal link goes through href() so it works under the GitHub Pages base path.
const base = import.meta.env.BASE_URL.replace(/\/$/, '');

export function href(path: string): string {
  if (/^(https?:|mailto:|#)/.test(path)) return path;
  const [route, hash] = path.split('#');
  const clean = route === '/' ? '/' : `${route.replace(/\/$/, '')}/`;
  return `${base}${clean}${hash ? `#${hash}` : ''}`;
}

export const asset = (file: string) => `${base}/${file}`;
