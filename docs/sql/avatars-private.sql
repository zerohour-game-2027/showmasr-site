-- صور العملاء: باكِت خاص + قراءة بروابط موقّعة قصيرة الأجل.
-- التطبيق: يحتاج service role (أو migration) — مش بيتنفّذ من المتصفح.
-- 1) الباكِت يبقى خاص
update storage.buckets set public = false where id = 'avatars';
-- 2) ممنوع أي قراءة/كتابة من anon أو مستخدمين على المسار ده (الخدمة بس بتوصل)
drop policy if exists "avatars no public read" on storage.objects;
create policy "avatars no public read" on storage.objects for select to anon, authenticated using (false);

-- 3) العميل: رابط موقّع لصورته هو بس
create or replace function public.sm_my_avatar(p_ttl int default 600)
returns text language plpgsql security definer set search_path = public, storage as $$
declare uid uuid := auth.uid(); p text; r record;
begin
  if uid is null then return null; end if;
  p := uid::text || '/photo.jpg';
  select * into r from storage.create_signed_url('avatars', p, least(greatest(coalesce(p_ttl,600),60),3600));
  return r.signedURL;
exception when others then return null;
end $$;
revoke all on function public.sm_my_avatar(int) from public;
grant execute on function public.sm_my_avatar(int) to authenticated;

-- 4) الموظف: يشوف صورة أي عميل — بنفس صلاحيات اللوحة الموجودة
create or replace function public.sm_staff_avatar(p_user uuid, p_ttl int default 600)
returns text language plpgsql security definer set search_path = public, storage as $$
declare allowed boolean := false; p text; r record;
begin
  if p_user is null then return null; end if;
  begin
    allowed := public.sm_is_staff() is true;
  exception when undefined_function then
    select (role in ('owner','admin','staff','manager')) or coalesce(array_length(permissions,1),0) > 0
      into allowed from public.profiles where id = auth.uid();
  end;
  if not coalesce(allowed,false) then raise exception 'forbidden' using errcode = '42501'; end if;
  p := p_user::text || '/photo.jpg';
  select * into r from storage.create_signed_url('avatars', p, least(greatest(coalesce(p_ttl,600),60),3600));
  return r.signedURL;
exception when others then return null;
end $$;
revoke all on function public.sm_staff_avatar(uuid,int) from public;
grant execute on function public.sm_staff_avatar(uuid,int) to authenticated;
