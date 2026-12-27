// edge function: catalog-publish
// بتعيد بناء data/catalog.json في ريبو showmasr-site بعد أي حفظ في اللوحة (منتج/إعلان/قسم/فئة/طباعة).
// التوكن بيبقى secret على السيرفر — مش في المتصفح.
// Secrets المطلوبة: GITHUB_TOKEN (صلاحية repo), GITHUB_REPO (افتراضي zerohour-game-2027/showmasr-site)
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const PRODUCTS =
  'id,name,name_en,name_fr,name_de,cat,group_id,base,per,opt1,images,min_qty,step,qty_unit,' +
  'print_min,print_mode,print_enabled,tiers,qty_discounts,print_color_names,description,' +
  'product_materials(name,prices,active)';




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
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
  const C = cors(req);
  const out = (b: unknown, s = 200) =>
    new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json', ...C } });
  const SB = Deno.env.get('SUPABASE_URL')!, SR = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const GH = Deno.env.get('GITHUB_TOKEN')!;
  const REPO = Deno.env.get('GITHUB_REPO') || 'zerohour-game-2027/showmasr-site';
  if (!SB || !SR || !GH) return out({ error: 'server_not_configured' }, 500);

  // لازم جلسة موظف — مفيش نشر من غير صلاحية
  const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (!jwt) return out({ error: 'unauthorized' }, 401);
  const sb = createClient(SB, SR, { auth: { persistSession: false } });
  const { data: u } = await sb.auth.getUser(jwt);
  if (!u?.user) return out({ error: 'unauthorized' }, 401);
  const { data: prof } = await sb.from('profiles').select('role,permissions').eq('id', u.user.id).maybeSingle();
  const staff = !!prof && (['owner', 'admin', 'staff', 'manager'].includes(String(prof.role || '')) || (prof.permissions || []).length > 0);
  if (!staff) return out({ error: 'forbidden' }, 403);

  const q = async (path: string) => {
    const { data, error } = await sb.from(path.split('?')[0]).select(path.split('?')[1] || '*');
    if (error) throw error;
    return data || [];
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

  const body = JSON.stringify({
    generated_at: new Date().toISOString().replace(/\.\d+Z$/, 'Z'),
    products, groups, print_options, settings, ads, categories, platforms,
  });

  const api = `https://api.github.com/repos/${REPO}/contents/data/catalog.json`;
  const H = { Authorization: `Bearer ${GH}`, Accept: 'application/vnd.github+json', 'User-Agent': 'showmasr-catalog' };
  const cur = await fetch(`${api}?ref=main`, { headers: H });
  const curJson = cur.ok ? await cur.out() : null;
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
});
