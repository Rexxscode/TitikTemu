# Product Requirements Document (PRD) — Titik Temu

> **Nama kerja:** Titik Temu *(dapat diganti kapan saja, mis. Bale, Serambi, Balairung, atau Simpul)*
> **Tagline:** *"Bukan yang dimaui mayoritas, tapi yang bisa diterima semua pihak."*
> **Target kompetisi:** Web Design and Development Competition — IDN International Festival (Subtema: **Leadership × Technology × Language**)
> **Versi dokumen:** v1.0 (Siap eksekusi untuk tim 1–3 developer pelajar)

---

## 1. Ringkasan Produk

**Titik Temu** adalah aplikasi web musyawarah digital *real-time* untuk sekolah, OSIS/MPK, dan komunitas pemuda. Alih-alih menentukan keputusan lewat debat yang didominasi segelintir orang vokal atau voting mayoritas (menang–kalah 51% vs 49%), Titik Temu memungkinkan seluruh peserta menulis pernyataan singkat dan memberi suara secara anonim (*Setuju / Tidak Setuju / Lewat*).

Di balik layar, algoritma *bridging consensus* transparan (PCA + *k-means* + *Bridge Score*) memetakan kelompok opini secara langsung dan mengangkat **pernyataan jembatan**—gagasan yang disepakati *lintas kelompok*. Pengurus lalu mengubah pernyataan tersebut menjadi **Janji (Komitmen)** yang progresnya dipantau publik, dan seluruh rekam jejaknya disimpan sebagai **Arsip Mufakat** untuk kepengurusan periode berikutnya.

### Ketergantungan Aturan yang Perlu Dikonfirmasi ke Panitia
- [ ] Izin penggunaan BaaS / *serverless backend* gratis (Supabase atau Firebase) untuk sinkronisasi *real-time*.
- [ ] Izin penggunaan API eksternal untuk fitur opsional terjemahan otomatis lintas bahasa.
- [ ] Konfirmasi bahwa repositori GitHub publik tidak melanggar aturan *"belum pernah dipublikasikan"*.

---

## 2. Masalah & Peluang

| Masalah Inti | Kondisi Saat Ini | Solusi Titik Temu |
|---|---|---|
| **Dominasi vokal & voting menang-kalah** | Rapat OSIS dikuasai siswa yang paling berani bicara; voting (Google Forms, Mentimeter, Pemilos) membelah kelompok menjadi mayoritas vs minoritas. | Voting anonim tanpa kolom balas-membalas + algoritma *bridging* yang hanya mengangkat pernyataan yang disepakati **semua** kelompok opini. |
| **Putusnya siklus tindak lanjut** | Survei/aspirasi siswa sering berhenti sebagai grafik tanpa kejelasan apakah pengurus benar-benar menindaklanjutinya. | Lapisan **Janji** yang mengubah konsensus menjadi komitmen berpenanggung jawab, bertenggat, dan berstatus publik. |
| **Amnesia kelembagaan OSIS** | Pergantian pengurus tiap tahun menghapus konteks *mengapa* suatu keputusan dulu diambil atau ditolak. | **Arsip Mufakat** otomatis yang merekam peta opini, titik temu, titik beda, dan hasil komitmen per sesi. |

---

## 3. Tujuan & Metrik Keberhasilan

### A. Metrik Produk (Diukur saat Uji Coba / Pilot di 2–3 Kelas atau OSIS)
- **Partisipasi aktif:** ≥ 80% peserta yang hadir di ruangan memberi minimal 5 suara.
- **Kecepatan bergabung:** Peserta dapat masuk ruang dan memberi suara pertama dalam **< 15 detik** sejak memindai QR.
- **Persepsi keadilan:** ≥ 75% peserta pada survei pasca-sesi menyatakan *"pendapat saya terasa dipertimbangkan"* (dibandingkan rapat biasa).
- **Kejujuran statistik:** 0 kasus peta klaster ditampilkan saat data berada di bawah ambang minimum (`N < 7` atau cakupan suara `< 60%`).

### B. Metrik Kompetisi (Selaras Rubrik Penilaian)
- **UI & UX (60% penyisihan):** Responsif mulus di mobile (360px+) dan desktop; skor **Lighthouse Accessibility ≥ 90**, Performance ≥ 85.
- **Clean Code (10% penyisihan):** Modul algoritma terpisah (`/src/engine`) dengan cakupan *unit test* ≥ 80% dan README lengkap.
- **Keandalan Demo Final:** Dapat berjalan 100% tanpa internet melalui **Mode Simulasi Offline** (wajib sesuai guidebook hlm. 9).

---

## 4. Target Pengguna & Persona

1. **Raka (Ketua / Pengurus OSIS — Moderator)**
   - *Kebutuhan:* Mengumpulkan aspirasi 50–300 siswa secara tertib tanpa perang komentar, lalu menunjukkan bukti tindak lanjut ke siswa dan pembina.
   - *Kendala:* Waktu rapat terbatas, siswa pendiam enggan bicara, dan program kerja sering dicap tidak transparan.
2. **Nadia (Siswa SMA — Peserta / Pemilih)**
   - *Kebutuhan:* Menyampaikan pendapat jujur tanpa takut dihakimi teman atau senior, serta tahu apakah suaranya benar-benar dipakai.
   - *Kendala:* Malas membuat akun/login; memakai HP dengan layar kecil dan koneksi sekolah yang kadang lambat.
3. **Bu Sari (Pembina OSIS / Guru P5 — Pengamat & Arsiparis)**
   - *Kebutuhan:* Memantau jalannya kegiatan "Suara Demokrasi" secara aman (bebas perundungan) dan menyimpan dokumentasi keputusan sekolah lintas angkatan.

---

## 5. Ruang Lingkup & Pemetaan Tahap Kompetisi

| Prioritas | Target Tahap | Fitur yang Masuk |
|---|---|---|
| **P0 (Wajib MVP)** | **First Draft** *(Hari 1–13 pasca-TM)* | Buat ruang + template studi kasus, gabung QR anonim, kirim pernyataan + moderasi, kartu voting aksesibel, *consensus engine* (unit-tested), peta opini D3 + daftar Titik Temu/Pemecah, Mode Simulasi Offline, UI responsif ID/EN. |
| **P1 (Wajib Final)** | **Final Submission** *(Pasca-Review)* | Penjelas posisi (*"Kenapa saya di sini?"*), *Room Mode* proyektor, lapisan **Janji** (pelacak komitmen), **Arsip Mufakat**, audit aksesibilitas WCAG, perbaikan dari uji coba pilot & masukan mentor. |
| **P2 (Stretch / Visi)** | **Pasca-Lomba / Roadmap** | Ruang lintas bahasa otomatis (API terjemahan), modul penganggaran partisipatif (*Dana Kita*), ekspor laporan PDF/CSV untuk guru. |
| **Di Luar Cakupan** | *Tidak dibangun* | Kolom komentar berutas/balas-membalas (sengaja ditiadakan demi mencegah debat toksik), akun media sosial/profil publik siswa, aplikasi native iOS/Android. |

---

## 6. Alur Pengguna (User Flows)

```mermaid
flowchart TD
  subgraph Moderator ["Alur Moderator (OSIS)"]
    M1["Buat Ruang: judul, pertanyaan, konteks"] --> M2["Tampilkan QR / Room Mode di Proyektor"]
    M2 --> M3["Moderasi pernyataan masuk (Terima / Tolak)"]
    M3 --> M4["Pantau Peta Opini & Titik Temu"]
    M4 --> M5["Tutup Musyawarah → Ubah Titik Temu jadi Janji"]
    M5 --> M6["Update Progres & Simpan ke Arsip Mufakat"]
  end

  subgraph Pemilih ["Alur Peserta (Siswa)"]
    P1["Scan QR / Masukkan Kode 6 Karakter"] --> P2["Beri suara kartu pernyataan: Setuju / Tidak / Lewat"]
    P2 --> P3["(Opsional) Ajukan pernyataan baru ≤ 200 karakter"]
    P3 --> P2
    P2 --> P4["Lihat Peta Opini & 'Kenapa saya di kelompok ini?'"]
    P4 --> P5["Pantau halaman Janji & Arsip Publik"]
  end
```

---

## 7. Spesifikasi Fitur Fungsional

### `FR-01` Pembuatan Ruang Musyawarah & Template Studi Kasus *(P0)*
- Moderator membuat ruang dengan: Judul, Pertanyaan Utama, Deskripsi Singkat, Bahasa Utama (ID/EN), serta 3–5 **pernyataan pemantik** awal agar pemilih pertama tidak melihat layar kosong.
- Menyediakan **Template Cepat** (mis. Kebijakan Sekolah, Evaluasi Acara, dan slot khusus *Studi Kasus Kompetisi*) agar mudah disesuaikan setelah Technical Meeting.
- Menghasilkan **Kode Ruang 6 karakter** (mis. `TM-4829`), tautan langsung, dan QR Code siap proyektor, plus **Kode Moderator** (disimpan di `localStorage` / tautan rahasia) tanpa perlu registrasi rumit.
- *Acceptance Criteria:* Ruang baru aktif dan siap menerima peserta dalam < 60 detik; pernyataan pemantik langsung muncul di antrean voting.

### `FR-02` Bergabung Anonim via QR / Kode Ruang *(P0)*
- Peserta masuk tanpa membuat akun, tanpa email, dan tanpa data pribadi (PII).
- Sistem membuat `session_token` acak per perangkat untuk mencegah suara ganda pada pernyataan yang sama.
- *Acceptance Criteria:* Memindai QR langsung membuka layar voting; menyegarkan (*refresh*) browser tetap mempertahankan riwayat suara peserta.

### `FR-03` Pengajuan Pernyataan & Moderasi Anti-Trolling *(P0)*
- Peserta dapat menulis pernyataan baru (maks. 200 karakter, satu gagasan per pernyataan).
- **Tanpa fitur balas-membalas (*no replies*):** semua pernyataan berdiri sejajar.
- Mode moderasi aktif secara default: pernyataan baru masuk ke **Antrean Moderasi** (status `pending`) dan hanya tampil ke pemilih lain setelah disetujui moderator (`approved`). Moderator dapat menolak (`rejected`) dengan alasan standar (duplikat, tidak sopan, di luar topik).
- Pembatasan laju (*rate limit*): maks. 3 pernyataan per peserta per 5 menit.
- *Acceptance Criteria:* Pernyataan yang ditolak tidak pernah tampil ke publik; kata duplikat atau spam dapat diblokir dalam 1 klik oleh moderator.

### `FR-04` Antarmuka Voting Aksesibel *(P0)*
- Menampilkan satu kartu pernyataan pada satu waktu (fokus penuh, tidak membanjiri layar HP).
- Tiga tombol besar: **Setuju**, **Tidak Setuju**, **Lewat** (beserta pintasan keyboard `A` / `D` / `S` atau panah, serta dukungan gestur geser opsional yang tetap punya tombol setara).
- Urutan pernyataan diprioritaskan secara cerdas: pernyataan yang belum banyak dinilai atau yang berpotensi menjadi jembatan antar kelompok didahulukan.
- *Acceptance Criteria:* Dapat dioperasikan 100% hanya dengan keyboard dan *screen reader*; indikator progres (mis. *"7 dari 12 pernyataan dinilai"*) selalu terlihat.

### `FR-05` Mesin Konsensus (*Consensus Engine*) & Ambang Sinyal Jujur *(P0)*
- Dibangun sebagai modul TypeScript murni (`/src/engine`) yang tidak bergantung pada UI atau database.
- **Alur perhitungan:**
  1. Bentuk matriks Pemilih × Pernyataan dengan nilai `+1` (Setuju), `-1` (Tidak Setuju), `0` (Lewat/Belum menilai).
  2. **Cek Ambang Sinyal Jujur:** jika jumlah pemilih aktif `N < 7` atau kepadatan matriks `< 60%` (atau pernyataan terverifikasi `< 4`), mesin mengembalikan status `INSUFFICIENT_DATA` dan **menolak** membuat klaster.
  3. Reduksi dimensi dengan **PCA (2D)** (*power iteration* dengan *mean-imputation* pada sel kosong).
  4. Pengelompokan dengan **k-means** untuk `k ∈ {2, 3}`, memilih `k` terbaik berdasarkan *silhouette score* (jika *silhouette* `< 0.2`, seluruh peserta dianggap 1 kelompok konsensus tunggal).
  5. Untuk setiap pernyataan *s* dan kelompok *g*, hitung persetujuan terhaluskan (*Laplace smoothing*):
     $$p_{s,g} = \frac{\text{setuju}_{s,g} + 1}{\text{total\_suara}_{s,g} + 2}$$
  6. **Skor Jembatan (*Bridge Score*):** $B_s = \prod_{g} p_{s,g}$ (dan tampilkan juga nilai minimum $\min_g p_{s,g}$).
  7. **Skor Pemecah (*Divisive Score*):** selisih persetujuan terbesar antar kelompok $\max_g p_{s,g} - \min_g p_{s,g}$.
- *Acceptance Criteria:* Lulus minimal 10 *unit test* otomatis (termasuk kasus ekstrem: semua setuju, 2 kubu terbelah tajam, suara sedikit di bawah ambang, dan matriks jarang).

### `FR-06` Peta Opini Interaktif & Daftar Pernyataan *(P0)*
- **Peta Opini (D3/SVG):** menampilkan titik tiap pemilih dalam ruang 2D dengan area klaster (Kelompok A, B, C) yang diberi warna ramah buta warna (*Okabe-Ito palette*) + bentuk/pola pembeda. Posisi pengguna sendiri ditandai khusus (*"Kamu di sini"*).
- **Tab Ringkasan:**
  - **Titik Temu (Konsensus):** pernyataan dengan *Bridge Score* tertinggi, dilengkapi batang persetujuan per kelompok (mis. *"Kelompok A: 86% · Kelompok B: 82%"*).
  - **Titik Beda (Pemecah):** pernyataan yang paling membelah kelompok, membantu pengurus memahami akar perbedaan.
- Saat status masih `INSUFFICIENT_DATA`, tampilkan bilah progres jujur (*"Menunggu minimal 7 peserta aktif agar peta opini akurat — saat ini 4/7"*).
- *Acceptance Criteria:* Peta tetap terbaca dan interaktif di layar 360px (dapat diketuk untuk melihat detail kelompok); transisi animasi menghormati `prefers-reduced-motion`.

### `FR-07` Penjelas Posisi — *"Kenapa Saya di Kelompok Ini?"* *(P1)*
- Kartu interaktif yang menjelaskan posisi pemilih secara transparan: menampilkan 3 pernyataan yang paling membedakan kelompoknya dari kelompok lain beserta jawaban pemilih pada 3 pernyataan tersebut.
- *Acceptance Criteria:* Setiap pemilih yang sudah menilai ≥ 5 pernyataan melihat penjelasan yang sesuai dengan suara aktualnya (bukan teks statis).

### `FR-08` *Room Mode* (Tampilan Proyektor) *(P1)*
- Tampilan layar penuh berkontras tinggi untuk diproyeksikan di kelas/aula/panggung final:
  - Kiri: QR Code besar + kode ruang + jumlah peserta & suara *real-time*.
  - Kanan: Peta Opini langsung + 3 pernyataan **Titik Temu** teratas yang otomatis menyala ketika skornya melewati ambang konsensus.
- *Acceptance Criteria:* Semua teks utama terbaca jelas dari jarak proyektor (ukuran font minimal setara `24px` di 1080p); tanpa tombol navigasi yang mengganggu.

### `FR-09` Lapisan Janji (Komitmen & Pelacak Progres) *(P1)*
- Moderator dapat mengklik *"Jadikan Janji"* pada pernyataan Titik Temu mana pun.
- Setiap Janji memiliki: teks komitmen, penanggung jawab (mis. *"Sie Kesiswaan OSIS"*), target tanggal, dan status (`Direncanakan` → `Berjalan` → `Selesai` / `Ditunda beserta alasan`).
- Setiap perubahan status mencatat waktu dan catatan singkat yang dapat dilihat publik di tautan ruang yang sama.
- *Acceptance Criteria:* Peserta yang membuka kembali tautan ruang pasca-rapat langsung melihat daftar Janji dan progres terbarunya.

### `FR-10` Arsip Mufakat (Memori Kelembagaan) *(P1)*
- Ketika ruang ditutup (`closed`), sistem membekukan (*snapshot*) hasil akhir: ringkasan pertanyaan, jumlah peserta, peta opini final, daftar Titik Temu, daftar Titik Beda, dan daftar Janji terkait.
- Halaman `/arsip` memungkinkan pengurus periode baru mencari keputusan masa lalu berdasarkan kata kunci, kategori, atau tahun ajaran.
- *Acceptance Criteria:* Ruang yang sudah ditutup bersifat *read-only* dan tetap dapat diakses lewat `/arsip` beserta seluruh konteks keputusannya.

### `FR-11` Mode Simulasi Offline *(P0 — Wajib Cadangan Demo)*
- Tombol/rute khusus (`/demo` atau toggle di halaman utama) yang menjalankan **seluruh aplikasi 100% di sisi klien tanpa koneksi internet**, menggunakan dataset terkurasi (mis. 120 pemilih sintetis terbagi dalam 2–3 kubu opini pada topik nyata sekolah).
- Dilengkapi kontrol simulasi: *"Tambah 10 pemilih"*, *"Putar otomatis"*, dan *"Ikut voting sebagai pemilih ke-121"* sehingga juri tetap bisa melihat titik mereka muncul di peta meskipun internet mati.
- *Acceptance Criteria:* Mematikan Wi-Fi / mengaktifkan mode *Offline* di DevTools tidak memunculkan error; semua fitur inti (voting, peta, penjelas, Room Mode, Janji) tetap berfungsi penuh.

### `FR-12` Antarmuka Dwibahasa (ID/EN) & Ruang Lintas Bahasa *(P0 untuk UI / P2 untuk Auto-Translate)*
- **P0:** Seluruh label UI, instruksi, dan halaman demo tersedia dalam **Bahasa Indonesia** dan **Bahasa Inggris** dengan tombol alih instan (mendukung juri & peserta internasional).
- **P2 (jika API eksternal diizinkan):** Pernyataan yang dikirim dalam bahasa berbeda otomatis diterjemahkan ke bahasa pilihan pembaca dengan lencana *"Terjemahan otomatis"* dan tombol *"Lihat teks asli"*.

---

## 8. Spesifikasi Non-Fungsional (NFR)

| Kategori | Persyaratan |
|---|---|
| **Responsivitas** | *Mobile-first* (360px–430px untuk pemilih) & *desktop-first* (1280px–1920px untuk moderator & proyektor). Diuji di Chrome, Edge, dan Firefox (guidebook hlm. 6). |
| **Aksesibilitas** | Kepatuhan WCAG 2.1 AA: kontras teks ≥ 4,5:1, navigasi keyboard penuh, atribut ARIA pada kartu & grafik, alternatif tabel data untuk peta opini (ramah *screen reader*), dukungan `prefers-reduced-motion`. |
| **Performa** | *First Contentful Paint* < 1,5 detik pada jaringan 4G; perhitungan ulang *consensus engine* untuk 300 pemilih × 50 pernyataan selesai dalam < 150ms (jalankan di Web Worker bila perlu). |
| **Privasi & Keamanan** | Nol pengumpulan data pribadi siswa (tanpa nama asli/email/NISN di tabel suara); sanitasi teks pernyataan terhadap XSS; pembatasan laju kirim; moderasi pra-tayang. |
| **Ketersediaan** | Di-deploy di hosting gratis (Vercel/Netlify) + Supabase/Firebase free tier dengan skrip *keep-alive* agar tidak ter-pause sejak First Draft hingga pengumuman pemenang (hlm. 8). |

---

## 9. Sitemap & Struktur Halaman

```text
/                       → Beranda: penjelasan singkat, tombol "Buat Ruang", "Gabung Kode", "Coba Demo"
/buat                   → Wizard pembuatan ruang + pilih template studi kasus
/r/:kode                → Halaman Peserta: Kartu Voting → Peta Opini → Penjelas Posisi → Tab Janji
/r/:kode/moderator      → Panel Moderator: Antrean Moderasi, Statistik, Tutup Ruang, Kelola Janji
/r/:kode/layar          → Room Mode: Tampilan Proyektor (QR + Peta Live + Top 3 Titik Temu)
/arsip                  → Arsip Mufakat: Daftar & pencarian keputusan masa lalu + status Janji
/demo                   → Mode Simulasi Offline (120 pemilih sintetis + kontrol interaktif)
/tentang                → Cara kerja algoritma (transparan), rujukan Pol.is/vTaiwan, & aksesibilitas
```

---

## 10. Model Data & Arsitektur Sistem

### Entitas Inti
- **`rooms`**: `id`, `code` (unik 6 char), `title`, `question`, `description`, `language`, `status` (`open` | `closed`), `moderator_hash`, `created_at`, `closed_at`
- **`statements`**: `id`, `room_id`, `text` (≤ 200 char), `lang`, `status` (`pending` | `approved` | `rejected`), `is_seed`, `created_at`
- **`votes`**: `id`, `room_id`, `statement_id`, `voter_token`, `value` (`1` | `-1` | `0`), `created_at` *(unik pada `statement_id + voter_token`)*
- **`commitments`**: `id`, `room_id`, `statement_id`, `title`, `owner_name`, `due_date`, `status` (`planned` | `in_progress` | `done` | `deferred`), `update_note`, `updated_at`
- **`archive_snapshots`**: `room_id`, `participant_count`, `clusters_json`, `bridge_ids`, `divisive_ids`, `archived_at`

### Diagram Arsitektur
```mermaid
flowchart LR
  subgraph Client ["Browser (React + Vite + Tailwind di Vercel)"]
    UI["Halaman & Komponen Aksesibel"]
    ENG["/src/engine (TS Murni + Unit Tests)\nPCA · k-means · Silhouette · Bridge Score"]
    VIZ["Visualisasi Peta Opini (D3/SVG)"]
    SIM["Dataset & Engine Simulasi Offline"]
    UI --> ENG
    ENG --> VIZ
    UI <--> SIM
  end

  subgraph Backend ["BaaS Gratis (Supabase / Firebase)"]
    DB[("Postgres / Firestore\nrooms, statements, votes, commitments")]
    RT["Realtime Subscription (WebSocket)"]
    DB <--> RT
  end

  UI <--> RT
  UI <--> DB
```

### Struktur Folder Disarankan (Untuk Skor Clean Code 10%)
```text
src/
  engine/          # Algoritma murni (pca.ts, kmeans.ts, bridge.ts, index.ts) + *.test.ts
  components/      # Komponen UI reusable (VotingCard, OpinionMap, BridgeList, QRPanel)
  pages/           # Halaman sesuai sitemap
  services/        # Adapter data (realtimeAdapter.ts, offlineSimulationAdapter.ts)
  i18n/            # Kamus ID & EN
  data/            # Dataset simulasi & template studi kasus
```

---

## 11. Rencana Pengujian & Validasi

1. **Pengujian Unit (*Unit Testing*):** Jalankan Vitest pada `/src/engine` untuk memverifikasi akurasi PCA, *k-means*, ambang sinyal jujur, dan *Bridge Score*.
2. **Pengujian Responsivitas & Lintas Browser:** Uji seluruh halaman pada viewport 360px, 768px, dan 1440px di Chrome, Edge, dan Firefox.
3. **Audit Aksesibilitas:** Jalankan Lighthouse dan axe DevTools; dokumentasikan skor sebelum & sesudah perbaikan untuk Bab Pengujian di proposal final.
4. **Uji Coba Lapangan (Pilot):** Jalankan sesi nyata di 2–3 kelas atau rapat OSIS (target total 50–100 siswa) menggunakan pertanyaan nyata sekolah; kumpulkan metrik partisipasi + survei singkat untuk mengisi bab *"Perjalanan Perbaikan"* dan *"Catatan Tindak Lanjut Review"*.

---

## 12. Risiko & Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Panitia melarang backend/BaaS (hanya static frontend) | Tinggi | Rancang `services/` berbasis *adapter pattern*. Jika BaaS dilarang, beralih ke WebRTC/P2P atau mode sesi lokal/simulasi tanpa mengubah UI maupun `/src/engine`. |
| Jumlah peserta terlalu kecil saat demo/pilot (`N < 7`) | Sedang | Ambang sinyal jujur menolak klasterisasi palsu; siapkan tombol cepat untuk memicu Mode Simulasi dengan 120 pemilih. |
| Wi-Fi gedung final mati saat demo langsung | Tinggi | Jalankan `/demo` lokal (offline) yang sudah dilatih sebagai cadangan instan. |
| Komentar tidak pantas saat demo bersama audiens | Sedang | Antrean moderasi aktif secara default; saat demo panggung, hanya pernyataan terkurasi + pernyataan yang lolos klik moderator yang tampil. |
| Pertanyaan *"Ini cuma kloning Pol.is?"* | Sedang | Cantumkan Pol.is, vTaiwan, dan Community Notes secara terbuka di halaman `/tentang` & proposal; tekankan 4 pembeda inti (ambang kelompok kecil, penjelas posisi, lapisan Janji, dan Arsip Mufakat). |
