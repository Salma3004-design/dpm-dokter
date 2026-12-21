-- Foto kecil (thumbnail) untuk kartu edukasi: hemat bandwidth dan halaman lebih cepat.
-- Nullable: edukasi lama tanpa thumbnail tetap memakai foto penuh.
alter table public.education_photos add column if not exists thumb_url text;
alter table public.educations add column if not exists gambar_thumb text;
