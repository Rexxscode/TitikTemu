# Titik Temu

Musyawarah digital real-time yang anonim untuk OSIS, sekolah, dan komunitas pemuda. Titik Temu tidak memilih suara terbanyak begitu saja: ia memetakan kelompok opini, mengangkat **Titik Temu** (pernyataan yang disepakati lintas kelompok), lalu mengubahnya menjadi **Janji** yang bisa dipantau publik dan diarsipkan sebagai **Arsip Mufakat**.

- **Anonim**: pemilih dikenali dari token acak di browser, bukan akun atau nama.
- **Bridging consensus**: PCA + k-means + Bridge Score, dihitung identik di PHP dan TypeScript.
- **Dua bahasa**: seluruh antarmuka tersedia dalam Bahasa Indonesia dan English.
- **Pintar tanpa server**: Mode Demo menjalankan simulasi 120 pemilih sepenuhnya di browser.
- **Mode Ruang**: layar proyektor terpisah dengan kode ruang, QR, peta opini, dan daftar Titik Temu.

## Teknologi

| Bagian | Teknologi |
| --- | --- |
| Frontend | React 19, Vite 8, TypeScript 7, React Router, Vitest, oxlint |
| Backend | Laravel 13, PHP 8.3+, MySQL (Laragon) / SQLite untuk pengujian |
| Font | Fraunces Variable & Plus Jakarta Sans Variable (di-bundle lewat `@fontsource-variable`, tanpa CDN) |

```
TitikTemu/
├── backend/     API Laravel: room, vote, moderasi, janji, arsip, konsensus
├── frontend/    Aplikasi React: halaman peserta, moderator, Room Mode, arsip, demo
└── prd_titik_temu.md
```

## Menjalankan secara lokal

Prasyarat: PHP 8.3+ beserta ekstensi standar Laravel, Composer, Node.js 20+, dan MySQL (misalnya lewat Laragon).

### 1. Backend (http://localhost:8000)

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
```

Bawaan `.env.example` sudah mengarah ke MySQL Laragon:

```dotenv
APP_URL=http://localhost:8000
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=titik_temu
DB_USERNAME=root
DB_PASSWORD=
```

Buat database `titik_temu` di Laragon/MySQL, lalu jalankan migrasi dan server:

```bash
php artisan migrate
php artisan serve
```

### 2. Frontend (http://localhost:5173)

```bash
cd frontend
npm install
npm run dev
```

Vite mem-proxy `/api/*` ke `http://localhost:8000`, jadi tidak perlu konfigurasi CORS saat development. Font sudah ikut ter-bundle di hasil build.

## Pengujian

```bash
# Backend: 34 feature/unit test, memakai SQLite :memory: (lihat phpunit.xml)
cd backend
php artisan test
vendor/bin/pint --test

# Frontend: engine, simulasi demo, dan paritas terjemahan
cd frontend
npm test
npm run lint
npm run build
```

## Halaman

| Rute | Isi |
| --- | --- |
| `/` | Beranda: gabung lewat kode ruang, buat ruang, atau coba demo |
| `/buat` | Formulir pembuatan ruang dengan template topik dan token moderator sekali tampil |
| `/r/:code` | Ruang peserta: Musyawarah (voting kartu), Peta Opini, Penjelas Posisi, Janji |
| `/r/:code/moderator` | Panel moderator: antrean moderasi, pernyataan, peta & statistik, Janji, tutup ruang |
| `/r/:code/layar` | Room Mode untuk proyektor: kode ruang, QR, peta opini, Titik Temu |
| `/arsip` | Arsip Mufakat: pencarian dan filter kategori/tahun |
| `/arsip/:code` | Detail arsip beku: hasil akhir, peta, pernyataan, Janji beserta riwayatnya |
| `/demo` | Mode Demo offline dengan 120 pemilih sintetis dan pratinjau Room Mode |
| `/tentang` | Penjelasan cara kerja, batas algoritma, dan etika penggunaan |

## Alur utama

1. **Buat ruang** (`POST /api/rooms`) dengan judul, pertanyaan, 3–5 pernyataan pemantik, bahasa, kategori, dan tahun ajaran. Server mengembalikan `moderatorToken` satu kali; simpan sebaiknya di URL `#token=...` (klien menyimpannya di `localStorage` lalu menghapus hash dari address bar).
2. **Peserta bergabung** lewat kode 6 karakter. Browser membuat token pemilih acak (`X-Voter-Token`); server hanya menyimpan hash SHA-256-nya. Setiap peserta menilai pernyataan dengan **Setuju / Tidak Setuju / Lewat** dan boleh mengusulkan pernyataan baru (maks. 200 karakter, 3 usulan per 5 menit).
3. **Moderasi**: bila aktif, pernyataan baru masuk antrean. Moderator menerima atau menolak dengan alasan (`duplicate`, `rude`, `off_topic`, `other`). Menonaktifkan moderasi otomatis menyetujui antrean yang menunggu.
4. **Peta opini & Titik Temu** dihitung dari matriks suara anonim dan disegarkan lewat polling ringan (ruang/peta setiap 5 detik, Room Mode setiap 3 detik).
5. **Janji**: moderator mengangkat Titik Temu menjadi komitmen berpenanggung jawab dan bertenggat. Progres diperbarui (`planned → in_progress → done`, atau `deferred` dengan alasan baru) dan seluruh riwayatnya tampil publik.
6. **Tutup ruang** membekukan hasil sebagai Arsip Mufakat read-only. Suara dan pernyataan baru ditolak (`409 ROOM_CLOSED`), tetapi progres Janji tetap bisa diperbarui.

## Ringkasan algoritma Bridging Consensus

Implementasi PHP (`backend/app/Domain/Consensus/ConsensusEngine.php`) dan TypeScript (`frontend/src/engine/`) memakai semantik yang sama:

- **Pemilih aktif** adalah pemilih dengan minimal satu suara sah pada pernyataan yang disetujui.
- **Data belum cukup** bila pemilih aktif < 7, pernyataan < 4, atau cakupan suara < 60%. Antarmuka menampilkan penjelasan, bukan grafik yang menyesatkan.
- Nilai kosong diisi rata-rata per pernyataan lalu dipusatkan; dua komponen utama dicari dengan *power iteration* deterministik.
- *k-means* deterministik (farthest-first) untuk `k ∈ {2, 3}`; bila *silhouette* terbaik < 0,2, kelompok diringkas menjadi `k = 1`.
- Untuk setiap pernyataan dan kelompok, `p = (setuju + 1) / (tegas + 2)` (Laplace; *Lewat* tidak masuk penyebut tetapi menambah cakupan).
- `bridgeScore = Π p` lintas kelompok, `divisiveScore = max − min`. Sebuah pernyataan disebut **Titik Temu** bila `bridgeScore ≥ 0,6`.
- Urutan kelompok: ukuran menurun, lalu titik pusat sumbu-x menaik; warna dan bentuk mengikuti palet Okabe–Ito yang ramah buta warna.

## API

Semua respons JSON. Error memakai bentuk `{ "code": "...", "message": "...", ... }`.

| Method | Endpoint | Keterangan |
| --- | --- | --- |
| `GET` | `/api/health` | Status layanan |
| `POST` | `/api/rooms` | Buat ruang; mengembalikan `room` dan `moderatorToken` |
| `GET` | `/api/rooms/{code}` | State ruang untuk peserta (pernyataan, suara saya, Janji, statistik) |
| `GET` | `/api/rooms/{code}/matrix` | Matriks suara anonim untuk mesin konsensus |
| `GET` | `/api/rooms/{code}/commitments` | Daftar Janji publik |
| `POST` | `/api/rooms/{code}/votes` | Simpan/ubah suara (`X-Voter-Token`) |
| `POST` | `/api/rooms/{code}/statements` | Usulkan pernyataan baru (`X-Voter-Token`) |
| `GET` | `/api/rooms/{code}/moderation` | Ringkasan moderasi termasuk antrean dan Janji (`X-Moderator-Token`) |
| `PATCH` | `/api/rooms/{code}/statements/{id}` | Setujui/tolak pernyataan (`X-Moderator-Token`) |
| `PATCH` | `/api/rooms/{code}/settings` | Aktif/nonaktifkan moderasi (`X-Moderator-Token`) |
| `POST` | `/api/rooms/{code}/commitments` | Buat Janji (`X-Moderator-Token`) |
| `PATCH` | `/api/rooms/{code}/commitments/{id}` | Perbarui status/isi Janji (`X-Moderator-Token`) |
| `POST` | `/api/rooms/{code}/close` | Tutup ruang dan bekukan arsip (`X-Moderator-Token`) |
| `GET` | `/api/archive` | Cari arsip: `?q=&category=&year=` |
| `GET` | `/api/archive/{code}` | Detail arsip ruang yang sudah ditutup |

Kode ruang memakai alfabet `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` (tanpa karakter yang mudah tertukar) dan pencariannya tidak peka huruf besar/kecil.

## Mode Demo offline

`/demo` tidak memanggil API sama sekali: 120 pemilih sintetis, simulasi suara, terapan mesin konsensus yang sama, voting sebagai pemilih baru, pengubah status Janji, dan pratinjau Room Mode semuanya berjalan di klien. Cocok untuk presentasi saat jaringan tidak tersedia.

## Aksesibilitas & UI

- Palet warna hangat ala editorial (kertas, tinta, hijau pinus, vermilion) dengan font display Fraunces dan teks Plus Jakarta Sans.
- Fokus terlihat jelas, *skip link*, landmark semantik, `aria-live` untuk pembaruan penting, tablist dengan navigasi panah/Home/End, serta tabel data alternatif untuk Peta Opini.
- Menghormati `prefers-reduced-motion`; kontras teks dijaga untuk WCAG AA.
- Tata letak responsif dari layar ponsel 390px hingga proyektor 1440px+; Room Mode punya tema gelap khusus.
