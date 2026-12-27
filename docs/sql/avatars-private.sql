-- صور العملاء: باكِت سوبابيز خاص (مفيش أي ملف يتقرأ أو يتعدّد من برّه)،
-- والصور نفسها بتتقدم من الموقع على مسار غير قابل للتخمين /av/<2>/<2>/<40>.jpg
-- يحتاج service role / migration.
alter table public.profiles add column if not exists avatar_path text;

update storage.buckets set public = false where id = 'avatars';
drop policy if exists "avatars no public read" on storage.objects;
create policy "avatars no public read" on storage.objects for select to anon, authenticated using (false);

-- العميل: مسار صورته هو
create or replace function public.sm_my_avatar()
returns text language plpgsql security definer set search_path = public as $$
declare p text;
begin
  if auth.uid() is null then return null; end if;
  select avatar_path into p from public.profiles where id = auth.uid();
  return p;
end $$;
revoke all on function public.sm_my_avatar() from public;
grant execute on function public.sm_my_avatar() to authenticated;

-- الموظف: مسار صورة أي عميل — بنفس صلاحيات اللوحة الموجودة
create or replace function public.sm_staff_avatar(p_user uuid)
returns text language plpgsql security definer set search_path = public as $$
declare allowed boolean := false; p text;
begin
  if p_user is null or auth.uid() is null then return null; end if;
  begin
    allowed := public.sm_is_staff() is true;
  exception when undefined_function then
    select (role in ('owner','admin','staff','manager')) or coalesce(array_length(permissions,1),0) > 0
      into allowed from public.profiles where id = auth.uid();
  end;
  if not coalesce(allowed,false) then raise exception 'forbidden' using errcode = '42501'; end if;
  select avatar_path into p from public.profiles where id = p_user;
  return p;
end $$;
revoke all on function public.sm_staff_avatar(uuid) from public;
grant execute on function public.sm_staff_avatar(uuid) to authenticated;
