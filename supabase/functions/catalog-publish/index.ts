// edge function: catalog-publish
//
// 2026-12-30: الدالة دي بقت **no-op**. الكتابة على GitHub اتشالت خلاص.
// الكتالوج (/data/catalog.json) بقى بيتولّد لايف من الـWorker من الداتابيز كل ١٥ ثانية،
// فمفيش ملف بيتكتب من هنا، ومفيش أي select أو commit على الريبو.
// اللي فاضل: التحقق من جلسة الموظف ورد واضح إن الحفظ اتم من غير كتابة.
// ⚠️ الملف ده وصف للسلوك اللايف — أي تعديل فيه لازم يطابق الدالة المنشورة.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const ALLOWED = new Set(['https://admin.showmasr.com', 'https://showmasr.com', 'https://www.showmasr.com']);

function cors(req: Request): Record<string, string> {
  const o = req.headers.get('origin') || '';
  return {
    'Access-Control-Allow-Origin': ALLOWED.has(o) ? o : 'https://admin.showmasr.com',
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
  };
}

Deno.serve(async (req) => {
  try {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
    const C = cors(req);
    const out = (b: unknown, s = 200) =>
      new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json', ...C } });

    const SB = Deno.env.get('SUPABASE_URL')!;
    const ANON = Deno.env.get('SUPABASE_ANON_KEY') || Deno.env.get('SUPABASE_PUBLISHABLE_KEY') || '';
    if (!SB || !ANON) return out({ error: 'server_not_configured' }, 500);

    // لازم جلسة موظف — نفس شرط النسخة القديمة
    const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    if (!jwt) return out({ error: 'unauthorized' }, 401);
    const authClient = createClient(SB, ANON, { auth: { persistSession: false } });
    let u: any = null;
    try { const r = await authClient.auth.getUser(jwt); u = r.data; } catch (_e) { u = null; }
    if (!u?.user) return out({ error: 'unauthorized' }, 401);

    const sb = createClient(SB, ANON, {
      auth: { persistSession: false },
      global: { headers: { Authorization: `Bearer ${jwt}` } },
    });
    const { data: prof } = await sb.from('profiles').select('role,permissions').eq('id', u.user.id).maybeSingle();
    const staff = !!prof && (['owner', 'admin', 'staff', 'manager'].includes(String(prof.role || '')) || (prof.permissions || []).length > 0);
    if (!staff) return out({ error: 'forbidden' }, 403);

    // مفيش كتابة: الكتالوج لايف من الـWorker
    return out({ ok: true, mode: 'live_catalog', wrote: false });
  } catch (e) {
    const msg = (e && ((e as any).message || e.toString())) || 'unknown';
    console.error('catalog-publish failed', msg);
    return new Response(JSON.stringify({ error: 'exception', message: msg }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', ...cors(req) },
    });
  }
});
