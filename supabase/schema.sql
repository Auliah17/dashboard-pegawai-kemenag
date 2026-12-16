-- Jalankan di Supabase: SQL Editor > New query > paste > Run
-- =========================================================

create table unit (
  id serial primary key,
  kunci text unique not null,          -- kantor, man2, man1, mtsn
  nama text not null,
  urut int default 0
);

create table bagian (
  id serial primary key,
  unit_id int not null references unit(id) on delete cascade,
  nama text not null,
  urut int default 0,
  unique (unit_id, nama)
);

create table pegawai (
  id uuid primary key default gen_random_uuid(),
  unit_id int not null references unit(id),
  bagian_id int references bagian(id),
  nama text not null,
  nip text,
  jk text not null check (jk in ('L','P')),
  tgl_lahir date not null,
  status text not null default 'PNS' check (status in ('PNS','CPNS','PPPK')),
  gol text,
  tmt_gol date,
  jabatan text,
  tmt_jabatan date,
  mk_tahun int,
  mk_bulan int,
  pend_nama text,
  pend_tahun int,
  jenjang text,                        -- teks asli, mis. "S-1/Sarjana"
  level text,                          -- SD, SMP, SMA/MA, D1..D4, S1, S2, S3, Lainnya
  tmt_pensiun date,                    -- kosong = hitung otomatis (lihat trigger)
  ket text,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (nama, tgl_lahir)
);
create index on pegawai (unit_id);

create table arsip (
  id serial primary key,
  tanggal date not null,
  unit_kunci text not null,            -- '*' = semua unit
  data jsonb not null,
  dibuat_oleh uuid references auth.users(id),
  dibuat_pada timestamptz default now(),
  unique (tanggal, unit_kunci)
);

create table log_aktivitas (
  id bigserial primary key,
  waktu timestamptz default now(),
  admin_id uuid,
  aksi text not null,
  pegawai_id uuid,
  nama text
);

-- Daftar admin (akun dibuat di Authentication > Users, lalu id-nya dimasukkan di sini)
create table admin_users (user_id uuid primary key references auth.users(id) on delete cascade);

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admin_users where user_id = auth.uid());
$$;

-- TMT pensiun otomatis (usia 58 tahun) + penanda waktu ubah
create or replace function pegawai_before() returns trigger language plpgsql as $$
begin
  if new.tmt_pensiun is null then
    new.tmt_pensiun := (date_trunc('month', new.tgl_lahir) + interval '58 years 1 month')::date;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger t_pegawai_before before insert or update on pegawai
  for each row execute function pegawai_before();

-- Catat riwayat perubahan otomatis
create or replace function pegawai_log() returns trigger language plpgsql security definer as $$
begin
  insert into log_aktivitas (admin_id, aksi, pegawai_id, nama)
  values (auth.uid(),
          case tg_op when 'INSERT' then 'tambah' when 'UPDATE' then 'ubah' else 'hapus' end,
          coalesce(new.id, old.id), coalesce(new.nama, old.nama));
  return null;
end $$;
create trigger t_pegawai_log after insert or update or delete on pegawai
  for each row execute function pegawai_log();

-- ================= KEAMANAN (Row Level Security) =================
alter table unit enable row level security;
alter table bagian enable row level security;
alter table pegawai enable row level security;
alter table arsip enable row level security;
alter table log_aktivitas enable row level security;
alter table admin_users enable row level security;

-- Unit & bagian boleh dibaca siapa saja
create policy unit_baca on unit for select using (true);
create policy bagian_baca on bagian for select using (true);
-- Selebihnya hanya admin
create policy pegawai_admin on pegawai for all using (is_admin()) with check (is_admin());
create policy arsip_baca on arsip for select using (true);           -- arsip hanya berisi angka ringkasan
create policy arsip_tulis on arsip for insert with check (is_admin());
create policy arsip_ubah on arsip for update using (is_admin());
create policy arsip_hapus on arsip for delete using (is_admin());
create policy log_baca on log_aktivitas for select using (is_admin());
create policy admin_baca on admin_users for select using (user_id = auth.uid());

-- ================= DATA PUBLIK (tanpa nama, NIP, tanggal lahir) =================
-- View ini berjalan dengan hak pemilik, jadi bisa dibaca anon walau tabel pegawai tertutup.
create view pegawai_publik as
select
  u.kunci as unit,
  coalesce(b.nama, '') as bagian,
  p.jk, p.status, p.gol, p.level,
  extract(year from age(current_date, p.tgl_lahir))::int as usia,
  p.mk_tahun, p.mk_bulan,
  p.tmt_pensiun
from pegawai p
join unit u on u.id = p.unit_id
left join bagian b on b.id = p.bagian_id;

grant select on pegawai_publik to anon, authenticated;

-- ================= DATA AWAL =================
insert into unit (kunci, nama, urut) values
  ('kantor','Kantor',1), ('man2','MAN 2',2), ('man1','MAN 1',3), ('mtsn','MTsN',4);

insert into bagian (unit_id, nama, urut)
select (select id from unit where kunci='kantor'), n, i from unnest(array[
  'Kepala Kantor','Subbagian Tata Usaha','Seksi Pendidikan Madrasah','Seksi Pendidikan Agama Islam',
  'Seksi Pendidikan Diniyah dan Pondok Pesantren','Seksi Bimbingan Masyarakat Islam','Penyelenggara Zakat dan Wakaf'
]) with ordinality as t(n, i);

-- ================= TABEL SEMENTARA UNTUK IMPOR DARI GOOGLE SHEET =================
create table impor_pegawai (
  unit text, bagian text, nama text, nip text, jk text, tgl_lahir date, status text,
  gol text, tmt_gol date, jabatan text, tmt_jabatan date, mk_tahun int, mk_bulan int,
  pend_nama text, pend_tahun int, jenjang text, level text, tmt_pensiun date, ket text
);
alter table impor_pegawai enable row level security;   -- tanpa policy = tertutup untuk publik

-- Setelah CSV diimpor ke impor_pegawai (Table Editor > impor_pegawai > Import data from CSV), jalankan:
-- insert into pegawai (unit_id, bagian_id, nama, nip, jk, tgl_lahir, status, gol, tmt_gol, jabatan, tmt_jabatan,
--                      mk_tahun, mk_bulan, pend_nama, pend_tahun, jenjang, level, tmt_pensiun, ket)
-- select u.id, b.id, i.nama, nullif(i.nip,''), i.jk, i.tgl_lahir, coalesce(nullif(i.status,''),'PNS'), i.gol, i.tmt_gol,
--        i.jabatan, i.tmt_jabatan, i.mk_tahun, i.mk_bulan, i.pend_nama, i.pend_tahun, i.jenjang, i.level, i.tmt_pensiun, i.ket
-- from impor_pegawai i
-- join unit u on u.kunci = i.unit
-- left join bagian b on b.unit_id = u.id and b.nama = nullif(i.bagian,'');
-- Lalu hapus tabel sementara:  drop table impor_pegawai;
