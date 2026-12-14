import { clearSessionCookie, createSessionCookie, json, verifySecretEqual, type Env } from '../_auth';

export const onRequestPost = async (context: { request: Request; env: Env }) => {
  const expected = context.env.ADMIN_PASSWORD || '';
  if (!expected || !context.env.SESSION_SECRET) {
    return json({ ok: false, error: 'Admin authentication is not configured.' }, 500);
  }
  const body = (await context.request.json().catch(() => ({}))) as { password?: unknown };
  if (typeof body.password !== 'string' || !(await verifySecretEqual(body.password, expected))) {
    return json({ ok: false, error: 'Invalid password.' }, 401);
  }
  const cookie = await createSessionCookie(context.env);
  return json({ ok: true }, 200, { 'Set-Cookie': cookie });
};

export const onRequestDelete = async () => {
  return json({ ok: true }, 200, { 'Set-Cookie': clearSessionCookie() });
};
