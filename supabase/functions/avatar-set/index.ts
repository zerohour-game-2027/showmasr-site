// edge function: avatar-set
// العميل (أو اللوحة للموظفين) بيبعت الصورة هنا، والدالة:
//   1) تولّد مسار غير قابل للتخمين: /av/<2>/<2>/<40 حرف/رقم>.jpg
//   2) تكتب البايتات في KV عن طريق الـWorker (POST /__media) — مفيش كوميت على GitHub،
//      لأن الموقع بقى Direct Upload ومفيش أي commit بيوصل للموقع الحي.
//   3) تحفظ المسار الجديد في profiles.avatar_path
//   4) تمسح الملف القديم من KV (لو كان من مسارات m/) — للمستخدم صاحب الصورة بس
// Secrets: MEDIA_TOKEN (نفس سرّ الـWorker), MEDIA_URL (اختياري، افتراضي https://showmasr.com)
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

/* مسارات الصور اللي الدالة بتقبلها. img/site (اللوجو) محتاج صلاحية إعدادات،
   مش مجرد إنه موظف — عشان محدش غير اللي بيعدّل إعدادات الموقع يقدر يغيّر اللوجو. */
async function dirCheck(sb: any, uid: string, dir: string): Promise<string | null> {
  if (!/^img\/(products|ads|site)\/[A-Za-z0-9._-]+$/.test(dir)) return 'bad_dir';
  const { data: p } = await sb.from('profiles').select('role,permissions').eq('id', uid).maybeSingle();
  const role = String((p && p.role) || 'customer');
  const perms: string[] = ((p && p.permissions) || []) as string[];
  const staff = ['owner', 'admin', 'staff', 'manager'].includes(role) || perms.length > 0;
  if (!staff) return 'forbidden';
  if (dir.startsWith('img/site/')) {
    const okSettings = role === 'owner' || perms.includes('settings_edit') || perms.includes('site_manage');
    if (!okSettings) return 'forbidden_settings';
  }
  return null;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
  const C = cors(req);
  const out = (b: unknown, s = 200) =>
    new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json', ...C } });
  if (req.method !== 'POST') return out({ error: 'method' }, 405);
  const SB = Deno.env.get('SUPABASE_URL')!, SR = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const MEDIA = Deno.env.get('MEDIA_URL') || 'https://showmasr.com';
  const MTOK = Deno.env.get('MEDIA_TOKEN') || '';
  if (!SB || !SR || !MTOK) return out({ error: 'server_not_configured' }, 500);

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
    const bad = await dirCheck(sb, u.user.id, dir);
    if (bad) return out({ error: bad }, bad === 'bad_dir' ? 400 : 403);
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
      const bad = await dirCheck(sb, u.user.id, dir);
      if (bad) return out({ error: bad }, bad === 'bad_dir' ? 400 : 403);
    }
    const o = form.get('old'); if (o && typeof o === 'string') oldIn = o.replace(/^\/+/, '');
  } else {
    const b: any = await req.json().catch(() => ({}));
    if (b?.data_url) { const s = String(b.data_url); bytes = Uint8Array.from(atob(s.slice(s.indexOf(',') + 1)), c => c.charCodeAt(0)).buffer; }
  }
  if (!bytes || bytes.byteLength < 64) return out({ error: 'no_file' }, 400);
  if (bytes.byteLength > 4_000_000) return out({ error: 'too_large' }, 413);

  const path = dir ? `m/${dir}/${seg(12)}.jpg` : `m/av/${seg(2)}/${seg(2)}/${seg(40)}.jpg`;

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
  // البايتات بتروح للـWorker اللي بيحطها في KV — نفس اللي كان بيحصل في الريبو، بس من غير GitHub
  const put = await fetch(`${MEDIA}/__media?path=${encodeURIComponent(path)}`, {
    method: 'POST',
    headers: { 'x-media-token': MTOK, 'content-type': 'image/jpeg' },
    body: bytes,
  });
  if (!put.ok) return out({ error: 'upload_failed', status: put.status, body: (await put.text()).slice(0, 300) }, 502);

  if (!dir) {
    const { error: upErr } = await writer.from('profiles').update({ avatar_path: '/' + path }).eq('id', target);
    if (upErr) return out({ error: 'db_update_failed', detail: upErr.message }, 500);
  }

  // مسارات m/ بس هي اللي بنمسحها؛ أي مسار قديم في الريبو (av/... أو img/...) بنسيبه زي ما هو
  let deleted: string | null = null;
  if (oldPath && oldPath !== path && oldPath.startsWith('m/')) {
    try {
      await fetch(`${MEDIA}/__media?path=${encodeURIComponent(oldPath)}`, { method: 'DELETE', headers: { 'x-media-token': MTOK } });
      deleted = oldPath;
    } catch (_e) { /* المسح مش حرج — الصورة الجديدة اتحفظت خلاص */ }
  }
  return out({ ok: true, path: '/' + path, deleted });
});
