// edge function: avatar-set
// العميل (أو اللوحة للموظفين) بيبعت الصورة هنا، والدالة:
//   1) تولّد مسار غير قابل للتخمين: /av/<2>/<2>/<40 حرف/رقم>.jpg
//   2) تكتب الملف في ريبو الموقع (showmasr.com) عن طريق GitHub Contents API
//   3) تحفظ المسار الجديد في profiles.avatar_path
//   4) تمسح الملف القديم من الريبو (commit بحذف الملف) — للمستخدم صاحب الصورة بس
// Secrets: GITHUB_TOKEN (repo), GITHUB_REPO (افتراضي zerohour-game-2027/showmasr-site)
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';


const ABC = 'abcdefghijklmnopqrstuvwxyz0123456789';
const seg = (n: number) => Array.from(crypto.getRandomValues(new Uint8Array(n))).map(b => ABC[b % ABC.length]).join('');
const b64 = (buf: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buf)));

/* تطبيق العميل WebView بيفتح الصفحة من file:///android_asset/www/index.html،
   فالأوريجن اللي بيتبعت هو "null". قبل كده كنا بنرد بأوريجن admin.showmasr.com
   في المتصفح بيرفض الرد كله ويبان للعميل «مفيش اتصال بالإنترنت». الحل: * لكل الأوريجنز
   (مفيش كوكيز هنا — التصريح بيتحقق من توكن الجلسة في الهيدر). */
function cors(req: Request): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
  const C = cors(req);
  const out = (b: unknown, s = 200) =>
    new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json', ...C } });
  if (req.method !== 'POST') return out({ error: 'method' }, 405);
  const SB = Deno.env.get('SUPABASE_URL')!, SR = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const GH = Deno.env.get('GITHUB_TOKEN')!, REPO = Deno.env.get('GITHUB_REPO') || 'zerohour-game-2027/showmasr-site';
  if (!SB || !SR || !GH) return out({ error: 'server_not_configured' }, 500);

  const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  const sb = createClient(SB, SR, { auth: { persistSession: false } });
  const { data: u } = jwt ? await sb.auth.getUser(jwt) : { data: { user: null } } as any;
  if (!u?.user) return out({ error: 'unauthorized' }, 401);

  // مين بنعدّل صورته؟ العميل لنفسه، والموظف لأي عميل (بنفس صلاحيات اللوحة)
  let target = u.user.id;
  try { const body = await req.clone().json(); if (body?.user_id) target = String(body.user_id); } catch (_e) { /* multipart */ }
  if (target !== u.user.id) {
    const { data: prof } = await sb.from('profiles').select('role,permissions').eq('id', u.user.id).maybeSingle();
    const staff = !!prof && (['owner', 'admin', 'staff', 'manager'].includes(String(prof.role || '')) || (prof.permissions || []).length > 0);
    if (!staff) return out({ error: 'forbidden' }, 403);
  }

  /* 1.12.276: نفس الدالة بقت بترفع صور المنتجات والإعلانات كمان (مسار dir).
     المستخدم العادي مسموح له بصورته بس؛ dir للموظفين فقط. */
  let dir = '';
  try { const b = await req.clone().json(); if (b?.dir) dir = String(b.dir).replace(/^\/+|\/+$/g, ''); } catch (_e) { /* multipart */ }
  if (dir) {
    const { data: prof2 } = await sb.from('profiles').select('role,permissions').eq('id', u.user.id).maybeSingle();
    const isStaff = !!prof2 && (['owner', 'admin', 'staff', 'manager'].includes(String(prof2.role || '')) || (prof2.permissions || []).length > 0);
    if (!isStaff) return out({ error: 'forbidden' }, 403);
    if (!/^img\/(products|ads)\/[A-Za-z0-9._-]+$/.test(dir)) return out({ error: 'bad_dir' }, 400);
  }

  // الصورة نفسها: multipart (file) أو JSON {data_url}
  let bytes: ArrayBuffer | null = null;
  let oldIn = '';
  const ct = req.headers.get('content-type') || '';
  if (ct.includes('multipart/form-data')) {
    const form = await req.formData();
    const f = form.get('file');
    if (f && typeof f !== 'string') bytes = await (f as File).arrayBuffer();
    const d = form.get('dir'); if (d && typeof d === 'string') {
      dir = d.replace(/^\/+|\/+$/g, '');
      const { data: pf } = await sb.from('profiles').select('role,permissions').eq('id', u.user.id).maybeSingle();
      const st = !!pf && (['owner', 'admin', 'staff', 'manager'].includes(String(pf.role || '')) || (pf.permissions || []).length > 0);
      if (!st) return out({ error: 'forbidden' }, 403);
      if (!/^img\/(products|ads)\/[A-Za-z0-9._-]+$/.test(dir)) return out({ error: 'bad_dir' }, 400);
    }
    const o = form.get('old'); if (o && typeof o === 'string') oldIn = o.replace(/^\/+/, '');
  } else {
    const b: any = await req.json().catch(() => ({}));
    if (b?.data_url) { const s = String(b.data_url); bytes = Uint8Array.from(atob(s.slice(s.indexOf(',') + 1)), c => c.charCodeAt(0)).buffer; }
  }
  if (!bytes || bytes.byteLength < 64) return out({ error: 'no_file' }, 400);
  if (bytes.byteLength > 4_000_000) return out({ error: 'too_large' }, 413);

  const path = dir ? `${dir}/${seg(12)}.jpg` : `av/${seg(2)}/${seg(2)}/${seg(40)}.jpg`;
  const H = { Authorization: `Bearer ${GH}`, Accept: 'application/vnd.github+json', 'User-Agent': 'showmasr-avatars', 'Content-Type': 'application/json' };

  // عميل بجلسة صاحب الصورة: سياسات الصفوف بتسمح للعميل يعدّل صفه هو،
  // ومفتاح الخدمة في المشروع ده مش متاح للدالة (مفاتيح publishable/secret الجديدة)
  const sbUser = createClient(SB, Deno.env.get('SUPABASE_ANON_KEY') || Deno.env.get('SUPABASE_PUBLISHABLE_KEY') || SR, {
    auth: { persistSession: false }, global: { headers: { Authorization: `Bearer ${jwt}` } },
  });
  const writer = target === u.user.id ? sbUser : sb;

  // المسار القديم (لو موجود) — بنمسحه بعد نجاح الجديد
  let oldPath: string | null = null;
  if (dir) { oldPath = oldIn || null; }
  else {
    const { data: before } = await writer.from('profiles').select('avatar_path').eq('id', target).maybeSingle();
    oldPath = before?.avatar_path ? String(before.avatar_path).replace(/^\//, '') : null;
  }

  const put = await fetch(`https://api.github.com/repos/${REPO}/contents/${path}`, {
    method: 'PUT', headers: H,
    body: JSON.stringify({ message: `avatar: ${target}`, content: b64(bytes), branch: 'main' }),
  });
  if (!put.ok) return out({ error: 'upload_failed', status: put.status, body: await put.text() }, 502);

  if (!dir) {
    const { error: upErr } = await writer.from('profiles').update({ avatar_path: '/' + path }).eq('id', target);
    if (upErr) return out({ error: 'db_update_failed', detail: upErr.message }, 500);
  }

  if (oldPath && oldPath !== path) {
    const g = await fetch(`https://api.github.com/repos/${REPO}/contents/${oldPath}?ref=main`, { headers: H });
    if (g.ok) {
      const gj: any = await g.json();
      await fetch(`https://api.github.com/repos/${REPO}/contents/${oldPath}`, {
        method: 'DELETE', headers: H,
        body: JSON.stringify({ message: `avatar: remove old ${target}`, sha: gj.sha, branch: 'main' }),
      });
    }
  }
  return out({ ok: true, path: '/' + path, deleted: oldPath || null });
});
