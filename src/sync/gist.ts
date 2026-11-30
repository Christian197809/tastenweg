/** Schmale Anbindung an die GitHub-Gist-API (nur was der Abgleich braucht). */

const API = 'https://api.github.com';
export const GIST_FILE = 'tastenweg-sync.json';
export const GIST_DESCRIPTION = 'Tastenweg Sync (privat)';

export class GistError extends Error {
  constructor(
    message: string,
    public status = 0,
  ) {
    super(message);
  }
}

async function call(token: string, path: string, init: RequestInit = {}): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, {
      ...init,
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      },
    });
  } catch {
    throw new GistError('Keine Verbindung zu GitHub – bist du online?');
  }
  if (res.status === 401) throw new GistError('Das Token ist ungültig oder abgelaufen.', 401);
  if (res.status === 403 || res.status === 404) throw new GistError('Das Token hat keine Berechtigung für Gists (Recht „gist“ bzw. „Gists: Read and write“).', res.status);
  if (!res.ok) throw new GistError(`GitHub antwortet mit Fehler ${res.status}.`, res.status);
  return res;
}

export async function whoAmI(token: string): Promise<string> {
  const res = await call(token, '/user');
  return (await res.json()).login as string;
}

/** Vorhandenen Tastenweg-Gist suchen (damit das zweite Gerät ihn automatisch findet). */
export async function findGist(token: string): Promise<string | null> {
  for (let page = 1; page <= 5; page++) {
    const res = await call(token, `/gists?per_page=100&page=${page}`);
    const list = (await res.json()) as { id: string; description: string | null; files: Record<string, unknown> }[];
    const hit = list.find((g) => g.description === GIST_DESCRIPTION && GIST_FILE in g.files);
    if (hit) return hit.id;
    if (list.length < 100) break;
  }
  return null;
}

export async function createGist(token: string, content: string): Promise<string> {
  const res = await call(token, '/gists', {
    method: 'POST',
    body: JSON.stringify({ description: GIST_DESCRIPTION, public: false, files: { [GIST_FILE]: { content } } }),
  });
  return (await res.json()).id as string;
}

export async function readGist(token: string, id: string): Promise<string | null> {
  const res = await call(token, `/gists/${id}`);
  const g = await res.json();
  const f = g.files?.[GIST_FILE];
  if (!f) return null;
  if (f.truncated && f.raw_url) {
    const raw = await fetch(f.raw_url);
    return raw.ok ? raw.text() : null;
  }
  return f.content as string;
}

export async function writeGist(token: string, id: string, content: string): Promise<void> {
  await call(token, `/gists/${id}`, { method: 'PATCH', body: JSON.stringify({ files: { [GIST_FILE]: { content } } }) });
}
