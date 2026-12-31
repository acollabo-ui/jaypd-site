// Non-public rows are read only by the authenticated dashboard.
const schema = [
  `CREATE TABLE IF NOT EXISTS artist_reviews (
    id TEXT PRIMARY KEY, created INTEGER NOT NULL, name TEXT NOT NULL,
    kind TEXT NOT NULL, rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    title TEXT NOT NULL, body TEXT NOT NULL, song TEXT NOT NULL,
    state TEXT NOT NULL DEFAULT 'pending' CHECK (state IN ('pending','public','hidden')),
    fingerprint TEXT NOT NULL UNIQUE
  )`,
  'CREATE INDEX IF NOT EXISTS rv_order ON artist_reviews(state,rating DESC,created DESC,id)',
  'CREATE TABLE IF NOT EXISTS review_sessions (digest TEXT PRIMARY KEY, expires INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS review_limits (digest TEXT PRIMARY KEY, hits INTEGER NOT NULL, expires INTEGER NOT NULL)',
  // Release reviews submitted with publication consent under the old approval flow.
  // This is idempotent and never restores reviews an administrator has hidden.
  "UPDATE artist_reviews SET state='public' WHERE state='pending'"
];
const initialized = new WeakSet();
export async function connect(env) {
  const db = env.REVIEWS_DB;
  if (!db) throw Error('Missing database binding');
  if (!initialized.has(db)) {
    await db.prepare(schema[0]).run();
    await db.batch(schema.slice(1).map(sql => db.prepare(sql)));
    initialized.add(db);
  }
  return db;
}
export const json = (data, status = 200) => Response.json(data, {
  status, headers: {'Cache-Control':'private, no-store', 'X-Content-Type-Options':'nosniff'}
});
export const cookie = (req, name) => (req.headers.get('cookie') || '').split(';').map(s=>s.trim())
  .find(s => s.startsWith(name + '='))?.slice(name.length+1);
export const setCookie = (name, value, ttl) =>
  name + '=' + value + '; Max-Age=' + ttl + '; Path=/; HttpOnly; Secure; SameSite=Lax';
export const session = '__Host-jaypd-reviews';
export const nonce = '__Host-jaypd-review-login';
export async function digest(s) {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
}
export const random = () => crypto.randomUUID().replaceAll('-','') + crypto.randomUUID().replaceAll('-','');
export async function authenticated(request, db) {
  const token = cookie(request,session);
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return false;
  return !!await db.prepare('SELECT 1 FROM review_sessions WHERE digest=? AND expires>?')
    .bind(await digest(token),Date.now()).first();
}
export function redirect(location, cookies) {
  const headers = new Headers({Location:location,'Cache-Control':'no-store','Referrer-Policy':'no-referrer'});
  for (const c of cookies) headers.append('Set-Cookie',c);
  return new Response(null,{status:303,headers});
}
export const isSite = url => url.origin === 'https://jaypd.kr';
export const sameSite = request => request.headers.get('Origin')===new URL(request.url).origin;
