// edge function: catalog-publish
// بتعيد بناء data/catalog.json في ريبو showmasr-site بعد أي حفظ في اللوحة (منتج/إعلان/قسم/فئة/طباعة).
// التوكن بيبقى secret على السيرفر — مش في المتصفح.
// Secrets المطلوبة: GITHUB_TOKEN (صلاحية repo), GITHUB_REPO (افتراضي zerohour-game-2027/showmasr-site)
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const PRODUCTS =
  'id,name,name_en,name_fr,name_de,cat,group_id,base,per,opt1,images,min_qty,step,qty_unit,' +
  'print_min,print_mode,print_enabled,tiers,qty_discounts,print_color_names,description,' +
  'product_materials(name,prices,active)';




// صفوف الفحص مالهاش مكان في الملف العام (نفس قاعدة tools/build_catalog.py)
const TEST_RE = /(^|[-_\s])(qa|test|del|delete|parity|zz)([-_\s]|$)/i;
const isTestRow = (pid: unknown, name: unknown) => {
  const p = String(pid ?? ''), n = String(name ?? '');
  if (TEST_RE.test(p) || TEST_RE.test(n)) return true;
  const ln = n.trim().toLowerCase();
  return ln.startsWith('qa ') || ln.startsWith('test ');
};
// مفاتيح إعدادات داخلية مش للعرض — الملف عام
const HIDDEN_SETTINGS = new Set(['site_build_request']);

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
  // المشروع بيستخدم مفاتيح publishable/secret الجديدة، فمفتاح الخدمة القديم مش متاح للدالة.
  // بنقرا بجلسة الموظف نفسه — سياسات الصفوف بتسمح للموظف يقرا الكتالوج.
  const ANON = Deno.env.get('SUPABASE_ANON_KEY') || Deno.env.get('SUPABASE_PUBLISHABLE_KEY') || '';
  const GH = Deno.env.get('GITHUB_TOKEN')!;
  const REPO = Deno.env.get('GITHUB_REPO') || 'zerohour-game-2027/showmasr-site';
  if (!SB || !ANON || !GH) return out({ error: 'server_not_configured' }, 500);

  // لازم جلسة موظف — مفيش نشر من غير صلاحية
  const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (!jwt) return out({ error: 'unauthorized' }, 401);
  const authClient = createClient(SB, ANON, { auth: { persistSession: false } });
  let u: any = null;
  try { const r = await authClient.auth.getUser(jwt); u = r.data; } catch (_e) { u = null; }
  if (!u?.user) return out({ error: 'unauthorized' }, 401);
  const sb = createClient(SB, ANON, { auth: { persistSession: false }, global: { headers: { Authorization: `Bearer ${jwt}` } } });
  const { data: prof } = await sb.from('profiles').select('role,permissions').eq('id', u.user.id).maybeSingle();
  const staff = !!prof && (['owner', 'admin', 'staff', 'manager'].includes(String(prof.role || '')) || (prof.permissions || []).length > 0);
  if (!staff) return out({ error: 'forbidden' }, 403);

  // قراءة مباشرة من REST: المسارات هنا فيها select + فلاتر، وده مش بيتقسّم صح على .select()
  const q = async (path: string) => {
    const [table, rawQs] = path.split('?');
    let qs = rawQs || '';
    if (qs.startsWith('*&')) qs = qs.slice(2);
    // القايمة الأولى من غير '=' معناها select — من غيرها PostgREST بيرجّع كل الأعمدة
    const first = qs.split('&')[0] || '';
    if (qs && first.indexOf('=') < 0) qs = 'select=' + qs;
    const url = `${SB}/rest/v1/${table}${qs ? '?' + qs : ''}`;
    // بنقرا بمفتاح anon زي ما بيبني tools/build_catalog.py بالظبط: سياسات الصفوف بتخفي
    // الإعدادات الداخلية والمنصات المخفية عن anon، ولو قرينا بجلسة الموظف الملف العام بيتلوّث
    const r = await fetch(url, { headers: { apikey: ANON, Authorization: `Bearer ${ANON}` } });
    if (!r.ok) throw new Error(`${table}: ${r.status} ${(await r.text()).slice(0, 200)}`);
    return await r.json();
  };

  const [products, groups, print_options, settings, ads, categories, platforms] = await Promise.all([
    q(`products?${PRODUCTS}&active=eq.true&order=sort.asc,created_at.desc`),
    q('product_groups?*&active=eq.true&order=sort.asc'),
    q('print_options?id,name,note,sort,active&active=eq.true&order=sort'),
    q('settings?*'),
    q('ads?*&status=eq.live&archived_at=is.null&order=sort.asc'),
    q('categories?id,name,name_en,image_url,visible,sort&visible=eq.true&order=sort.asc'),
    q('platforms?id,name,url,icon,sort,visible&order=sort.asc'),
  ]);

  const rel: Record<string, unknown> = {};
  for (const row of (settings || [])) {
    const k = String((row as any)?.key ?? '');
    if (k === 'release_customer' || k === 'release_admin') rel[k] = (row as any)?.value;
  }
  const cleanProducts = (products || []).filter((p: any) => !isTestRow(p?.id, p?.name));
  const cleanSettings = (settings || []).filter((r: any) => !HIDDEN_SETTINGS.has(String(r?.key ?? '')));
  // نفس ترتيب وبنية tools/build_catalog.py بالحرف — الملف بيتكتب من مصدرين، فلازم يبقوا نسخة واحدة
  const body = JSON.stringify({
    generated_at: new Date().toISOString().replace(/\.\d+Z$/, 'Z'),
    products: cleanProducts,
    groups,
    print_options,
    settings: cleanSettings,
    ads,
    categories,
    platforms,
    release_customer: rel['release_customer'] ?? null,
    release_admin: rel['release_admin'] ?? null,
  });

  if (!cleanProducts.length) return out({ error: 'empty_catalog_refused' }, 500);

  const api = `https://api.github.com/repos/${REPO}/contents/data/catalog.json`;
  const H = { Authorization: `Bearer ${GH}`, Accept: 'application/vnd.github+json', 'User-Agent': 'showmasr-catalog' };
  const cur = await fetch(`${api}?ref=main`, { headers: H });
  const curJson = cur.ok ? await cur.json() : null;
  const sha = curJson?.sha;
  const b64 = btoa(unescape(encodeURIComponent(body)));
  if (sha && curJson?.content && curJson.content.replace(/\s/g, '') === b64) return out({ ok: true, unchanged: true });

  const put = await fetch(api, {
    method: 'PUT',
    headers: { ...H, 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: 'catalog: publish from panel', content: b64, sha, branch: 'main' }),
  });
  if (!put.ok) return out({ error: 'github_commit_failed', status: put.status, body: await put.text() }, 502);
  return out({ ok: true, bytes: body.length });
  } catch (e) {
    const msg = (e && (e.message || e.toString())) || 'unknown';
    console.error('catalog-publish failed', msg, (e && e.stack) || '');
    return new Response(JSON.stringify({ error: 'exception', message: msg }), {
      status: 500, headers: { 'Content-Type': 'application/json', ...cors(req) },
    });
  }
});
