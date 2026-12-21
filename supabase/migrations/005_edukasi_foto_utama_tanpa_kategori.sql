-- Edukasi berbasis foto: kategori dihapus, teks/caption (isi_artikel) bersifat opsional.
alter table public.educations drop column if exists kategori;
alter table public.educations alter column isi_artikel drop not null;
alter table public.educations alter column isi_artikel set default '';
