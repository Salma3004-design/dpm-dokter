-- Kebijakan RLS publik memanggil fungsi ini; pemanggil anon butuh hak EXECUTE.
-- Aman: hasilnya hanya role milik pemanggil sendiri (anon => null/false).
grant execute on function public.current_user_role() to anon;
grant execute on function public.is_admin()  to anon;
grant execute on function public.is_dokter() to anon;
