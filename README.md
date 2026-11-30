# Portal Cabang Dinas Pendidikan Wilayah 1

Portal web terpusat untuk mengakses katalog aplikasi dan layanan pendidikan Cabang Dinas Pendidikan Wilayah 1 Sumatera Utara. Repository ini berisi frontend React/Vite dan backend Express dalam satu monorepo.

## Fitur Utama

- Login, registrasi staff, JWT session, dan auto logout setelah 10 menit tidak aktif.
- Role-based access control untuk **superadmin**, **admin**, **staff**, dan **sekolah**.
- Superadmin dapat membuat akun admin berisi nama, email, dan bagian/bidang; password sementara dikirim melalui email dan wajib diganti saat login pertama.
- Superadmin dapat mengelola role, akses aplikasi, katalog, akun sekolah, tugas, dan log aktivitas.
- Admin dapat menambah aplikasi dan mengubah status aplikasi menjadi `available` atau `offline`. Admin tidak dapat mengelola pengguna, sekolah, tugas, atau log.
- Superadmin dapat mengubah akun staff lama menjadi admin melalui pengaturan role dan mengisi bagian/bidangnya.
- Pendaftaran staff baru memerlukan persetujuan superadmin.
- Staff hanya dapat membuka aplikasi yang diberikan dan mengirim dokumen melalui aplikasi tersebut.
- Sekolah masuk menggunakan NPSN dan password sementara, lalu kode OTP email; pada login pertama sekolah wajib mengganti password.
- Semua akun sekolah secara default mendapat akses ke semua aplikasi, termasuk aplikasi baru; superadmin dapat membatasi aplikasi untuk sekolah tertentu.
- Superadmin dapat mengimpor banyak akun sekolah dari workbook Excel `.xlsx` menggunakan template dan panduan.
- Pencarian aplikasi, kategori, favorit, aplikasi terakhir dibuka, tema light/dark, dan tampilan responsive mobile.
- Pencarian global melalui dropdown untuk aplikasi, akun sekolah, akun pengguna, serta tugas/notifikasi sesuai role dan hak akses.

## Tech Stack

### Frontend

- **React 19** untuk UI berbasis komponen.
- **Vite 8** sebagai development server dan production bundler.
- **React Router 7** untuk routing SPA.
- **Axios** untuk komunikasi REST API.
- **`@e965/xlsx` (SheetJS API)** untuk membaca workbook `.xlsx` dan membuat template impor sekolah.
- **Iconify React** dengan **Material Symbols** untuk ikon antarmuka; data SVG ikon yang dipakai dibundel lokal dan tidak membutuhkan permintaan API Iconify saat aplikasi berjalan.
- **CSS custom responsive** untuk desktop dan mobile.
- **Oxlint** untuk linting dan **Vitest/Testing Library** untuk kebutuhan testing.

### Backend

- **Node.js 20+** sebagai runtime.
- **Express 5** sebagai REST API server.
- **MySQL** melalui package `mysql2/promise`.
- **JWT** melalui `jsonwebtoken` untuk autentikasi session.
- **bcryptjs** untuk hashing password.
- **Helmet**, **CORS**, **Morgan**, dan **dotenv** untuk keamanan, konfigurasi, serta logging.

### Deployment

- **Vercel** dapat digunakan untuk frontend dan backend sebagai dua project terpisah.
- Backend menyediakan entrypoint serverless melalui `backend/api/index.js`.

## Struktur Repository

```text
Portal-Cabdiswilayah1/
├── backend/
│   ├── api/                  # Entry point serverless Vercel
│   ├── mysql/                # Migrasi database MySQL
│   ├── src/
│   │   ├── config/           # Konfigurasi CORS
│   │   ├── middleware/       # JWT auth dan role guard
│   │   ├── routes/           # Auth, users, apps, dan activity logs
│   │   ├── audit.js          # Helper pencatatan audit log
│   │   ├── db.js             # MySQL connection pool
│   │   └── server.js         # Bootstrap Express
│   ├── supabase/             # Migrasi legacy/reference Supabase
│   └── package.json
├── frontend/
│   ├── public/               # Asset publik
│   ├── src/
│   │   ├── components/       # Komponen UI
│   │   ├── context/          # State user, aplikasi, tema, dan session
│   │   ├── layouts/          # Layout dashboard
│   │   ├── pages/            # Landing, auth, dashboard, profile, settings
│   │   ├── utils/            # Validasi data dan impor Excel sekolah
│   │   ├── api.js            # Axios instance dan token interceptor
│   │   └── App.jsx           # Routing utama
│   ├── vite.config.js
│   └── package.json
├── backup.sql                # Referensi backup database
├── deploy.md                 # Panduan deployment Vercel
└── README.md
```

## Prasyarat

- Git.
- Node.js `20.x` atau lebih baru.
- npm `10.x` atau lebih baru.
- MySQL `8.x` atau kompatibel.
- Terminal PowerShell, Command Prompt, atau shell Linux/macOS.

## Clone Repository

Ganti `<URL_REPOSITORY>` dengan URL Git repository proyek:

```bash
git clone <URL_REPOSITORY>
cd Portal-Cabdiswilayah1
```

Contoh GitHub:

```bash
git clone https://github.com/USERNAME/Portal-Cabdiswilayah1.git
cd Portal-Cabdiswilayah1
```

## Setup Database MySQL

1. Buat database kosong:

```sql
CREATE DATABASE portal_cabdiswilayah1 CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

2. Impor skema MySQL proyek (`database.sql`) atau skema/backup database yang digunakan.
3. Jika tabel token reset password belum tersedia, jalankan migrasi:

```bash
mysql -u root -p portal_cabdiswilayah1 < backend/mysql/002_create_password_reset_tokens.sql
```

4. Jalankan migrasi akun sekolah:

```bash
mysql -u root -p portal_cabdiswilayah1 < backend/mysql/003_add_school_accounts.sql
```

5. Jalankan migrasi proteksi login dan sesi:

```bash
mysql -u root -p portal_cabdiswilayah1 < backend/mysql/004_create_login_protection.sql
```

6. Jalankan migrasi kode login sekolah:

```bash
mysql -u root -p portal_cabdiswilayah1 < backend/mysql/005_create_school_login_codes.sql
```

Pastikan setiap sekolah memiliki email pada kolom `schools.email`. Sekolah yang
belum memiliki email harus dibantu admin memperbarui datanya sebelum dapat
menerima kode login. Saat mengganti email sekolah secara manual, kosongkan juga
`email_verified_at`; kode OTP pertama ke email tersebut akan memverifikasinya.

7. Jalankan migrasi tugas sekolah:

```bash
mysql -u root -p portal_cabdiswilayah1 < backend/mysql/006_create_school_tasks.sql
```

8. Jalankan migrasi nomor telepon sekolah:

```bash
mysql -u root -p portal_cabdiswilayah1 < backend/mysql/007_add_school_phone.sql
```

9. Jalankan migrasi status password sekolah:

```bash
mysql -u root -p portal_cabdiswilayah1 < backend/mysql/008_school_password_setup.sql
```

10. Jalankan migrasi password sementara sekolah:

```bash
mysql -u root -p portal_cabdiswilayah1 < backend/mysql/009_school_temporary_passwords.sql
```

Pastikan setiap sekolah memiliki email yang dapat diakses. Saat superadmin
membuat akun, portal mengirim password sementara acak ke email tersebut.
Sekolah login dengan NPSN dan password sementara; kode OTP dikirim ke email
terdaftar dan berlaku 5 menit. Setelah OTP diverifikasi, sekolah wajib membuat
password baru sebelum dapat menggunakan portal. Untuk sekolah lama, superadmin
dapat mengirim password sementara baru dari daftar akun sekolah. Migrasi 008
mengakhiri sesi sekolah lama agar semua sekolah masuk kembali melalui alur ini.

11. Jalankan migrasi password sementara akun admin:

```bash
mysql -u root -p portal_cabdiswilayah1 < backend/mysql/010_admin_temporary_passwords.sql
```

Migrasi ini menambahkan `users.password_change_required`. Akun admin yang dibuat
superadmin mendapat password acak melalui email dan wajib menggantinya saat
login pertama. Jika email gagal terkirim, superadmin dapat mengirim ulang
password sementara dari daftar pengguna. Pastikan SMTP sudah dikonfigurasi.

12. Jalankan migrasi daftar divisi admin:

```bash
mysql -u root -p portal_cabdiswilayah1 < backend/mysql/011_create_admin_departments.sql
```

Migrasi ini menyediakan divisi awal Bidang SMA, Bidang SMK, dan Tata Usaha,
serta memasukkan bagian akun admin lama. Saat membuat atau mengedit akun admin,
superadmin dapat memilih divisi yang tersedia atau menambahkan divisi baru
langsung dari dropdown.

13. Jalankan migrasi indeks query dan cursor pagination:

```bash
mysql -u root -p portal_cabdiswilayah1 < backend/mysql/012_add_query_indexes.sql
```

Migrasi ini menambahkan indeks gabungan untuk urutan daftar dan filter status,
serta memperbarui indeks aktivitas, tugas, dan penerima tugas agar mendukung
pencarian halaman berikutnya.

14. Aktifkan akses semua aplikasi secara default untuk akun sekolah:

```bash
mysql -u root -p portal_cabdiswilayah1 < backend/mysql/013_default_school_all_app_access.sql
```

Migrasi ini memberi mode akses `all` ke semua akun sekolah yang sudah ada,
menghapus daftar izin lama yang kini tidak diperlukan, dan memastikan sekolah
baru serta aplikasi baru otomatis tersedia untuk akun sekolah. Superadmin tetap
dapat mengubah sekolah tertentu ke mode `selected` dari form edit sekolah.

15. Pastikan tabel berikut tersedia:

   - `users`
   - `applications`
   - `user_application_access`
   - `activity_logs`
   - `schools`
   - `school_application_access`
   - `school_email_verification_tokens`
   - `school_login_codes`
   - `school_tasks`
   - `school_task_recipients`
   - `login_ip_attempts`
   - `auth_sessions`
   - `password_reset_tokens`
   - `admin_departments`

> `backend/supabase/` adalah migrasi legacy/reference. Runtime backend saat ini memakai MySQL dari `backend/src/db.js`.

Kode login sekolah berlaku 5 menit dan dapat dicoba maksimal 5 kali. Login staf
dan sekolah diblokir selama 10 menit setelah 5 kegagalan login dari IP yang sama.
Sesi berakhir setelah 10 menit tanpa aktivitas (maksimal 24 jam).
Jika menggunakan reverse proxy, atur `TRUST_PROXY` hanya sesuai konfigurasi proxy
yang dipercaya agar IP klien tidak dapat dipalsukan.

## Upload Massal Akun Sekolah melalui Excel

1. Masuk sebagai superadmin, buka **Kelola Sekolah**, lalu klik **Panduan** untuk melihat format dan mengunduh template Excel.
2. Template berisi lembar **Data Sekolah** untuk data yang akan diimpor dan lembar **Contoh Pengisian** sebagai referensi. Isi data di lembar **Data Sekolah** saja; jangan mengubah header baris pertama.
3. Gunakan empat kolom berikut:

   | `npsn` | `nama_sekolah` | `email` | `telepon` |
   | --- | --- | --- | --- |
   | `12345678` | `SMA Negeri 1 Contoh` | `contoh@sekolah.sch.id` | `081234567890` |

4. Satu baris mewakili satu sekolah. NPSN harus 8 digit, email harus valid, dan telepon berisi 8-15 digit. Atur kolom NPSN dan telepon sebagai **Text/Teks** sebelum mengisi data agar angka nol di depan tidak terhapus.
5. Unggah file `.xlsx` melalui tombol **Upload Excel**. Ukuran maksimal 10 MB dan maksimal 500 sekolah per file.

Baris valid akan diproses walaupun ada baris lain yang tidak valid atau duplikat.
Baris yang dilewati dan alasan kegagalan ditampilkan setelah proses. Jika tidak ada
akun yang berhasil dibuat, hasilnya ditandai **Upload gagal**. Jika akun sudah
dibuat tetapi email password sementara gagal terkirim, kirim ulang password dari
daftar akun sekolah. Akun yang berhasil dibuat mendapatkan akses awal ke aplikasi
kategori Pendidikan.

Untuk mengatur aplikasi sekolah, buka **Edit** pada akun sekolah dan gunakan
**Pilih Semua** atau **Hapus Semua**, lalu simpan perubahan. Login superadmin
berakhir setelah 10 menit tanpa aktivitas; masuk kembali jika sesi kedaluwarsa
saat akan mengunggah file.

## Konfigurasi Backend

```bash
cd backend
npm install
```

Buat file `backend/.env`:

```env
PORT=3000
JWT_SECRET=ganti-dengan-secret-acak-minimal-32-karakter
FRONTEND_URL=http://localhost:5173
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASS=password_mysql_anda
DB_NAME=portal_cabdiswilayah1
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=akun-smtp
SMTP_PASS=password-smtp
SMTP_FROM="Portal Cabdiswilayah I <no-reply@example.com>"
```

Konfigurasi SMTP diperlukan untuk verifikasi email sekolah, pengiriman password sementara admin, dan reset password. Jangan commit file `.env` atau memasukkan password/database secret ke repository.

Jalankan backend:

```bash
npm run dev
```

API tersedia di `http://localhost:3000`.

## Konfigurasi Frontend

Buka terminal baru dari root project:

```bash
cd frontend
npm install
```

Buat file `frontend/.env`:

```env
VITE_API_URL=http://localhost:3000
```

Jalankan frontend:

```bash
npm run dev
```

Buka URL Vite, biasanya `http://localhost:5173`.

## Menjalankan Keduanya

Gunakan dua terminal:

```text
Terminal 1: cd backend  && npm run dev
Terminal 2: cd frontend && npm run dev
```

Frontend membaca API dari `VITE_API_URL`. Backend harus mengizinkan origin frontend melalui `FRONTEND_URL`.

## Role dan Hak Akses

| Role | Hak akses |
| --- | --- |
| `superadmin` / `super_user` | Akses semua aplikasi, kelola aplikasi, user, role, hak akses, dan audit log. |
| `admin` | Melihat katalog, menambah aplikasi, dan mengubah status aplikasi menjadi `available` atau `offline`. Divisi admin dipilih dari dropdown yang dikelola superadmin. Tidak dapat mengelola pengguna, sekolah, tugas, atau log. |
| `staff` / `medium_user` | Membuka aplikasi yang ditugaskan dan mengirim dokumen melalui aplikasi tersebut. |
| `school_user` | Login dengan NPSN, password, dan OTP email; wajib mengganti password sementara setelah login pertama, lalu membuka aplikasi yang ditugaskan setelah email terverifikasi dan akun disetujui. |

Pendaftaran publik selalu menghasilkan akun `staff` dengan status `pending`.
Superadmin dapat membuat akun `admin` dari **Monitoring Pengguna**. Admin wajib
mengganti password sementara setelah login pertama.

## Endpoint Utama

Endpoint terproteksi memakai header:

```http
Authorization: Bearer <jwt_token>
```

### Auth

- `POST /auth/register` - registrasi staff publik.
- `POST /auth/login` - login dan mendapatkan JWT.
- `POST /auth/admin/change-password` - mengganti password sementara akun admin.
- `PATCH /auth/profile` - mengubah nama lengkap user aktif.
- `POST /auth/reset-password` - ganti password dengan validasi password lama.
- `GET /auth/me` - mengambil data user aktif.
- `POST /auth/logout` - logout stateless.
- `POST /auth/school-login` - memeriksa NPSN dan password, lalu mengirim kode login ke email terdaftar.
- `POST /auth/school-login/verify` - memverifikasi kode login sekolah dan membuat sesi.
- `POST /auth/school/change-password` - mengganti password sementara setelah login sekolah pertama.
- `POST /auth/school/request-link` - mengirim tautan verifikasi ke email sekolah.
- `POST /auth/school/verify` - memverifikasi email sekolah menggunakan token sekali pakai.

### Aplikasi

- `GET /api/apps` - katalog sesuai role/akses user.
- `GET /api/search?q=kata-kunci` - pencarian dropdown global atas aplikasi, sekolah, pengguna, dan tugas sesuai role/hak akses.
- `GET /api/apps/:id/redirect` - memvalidasi akses dan mengembalikan URL aplikasi.
- `POST /api/apps` - menambah aplikasi oleh admin/superadmin.
- `PATCH /api/apps/:id` - admin hanya mengubah status ke `available`/`offline`; superadmin dapat mengedit aplikasi.
- `DELETE /api/apps/:id` - hapus aplikasi oleh superadmin.

### User dan Audit

- `GET /api/users` - daftar user khusus superadmin; menerima `limit` (default 50, maksimal 100), `cursor`, `q`, dan `status`.
- `GET /api/schools` - daftar sekolah khusus superadmin; menerima `limit` (default 50, maksimal 100), `cursor`, `q`, dan `status`.
- `GET /api/activity-logs` - melihat audit log khusus superadmin dengan pagination cursor (`limit` default 50, maksimal 100).
- `GET /api/school-tasks` - daftar tugas sekolah/admin dengan pagination cursor (`limit` default 50, maksimal 100).
- Endpoint daftar mengembalikan `nextCursor`; teruskan nilainya untuk meminta halaman berikutnya. Cursor tidak perlu diurai oleh client.
- `GET /api/users/admin-departments` - daftar divisi admin, khusus superadmin.
- `POST /api/users/admin-departments` - menambahkan divisi baru, khusus superadmin.
- `POST /api/users/admins` - membuat akun admin dan mengirim password sementara, khusus superadmin.
- `POST /api/users/admins/:id/send-temporary-password` - mengirim ulang password sementara, khusus superadmin.
- `PATCH /api/users/:id/admin-profile` - mengubah bagian/bidang akun admin, khusus superadmin.
- `PATCH /api/users/:id/approve` - menyetujui user baru, khusus superadmin.
- `PATCH /api/users/:id/reject` - menolak user baru, khusus superadmin.
- `PATCH /api/users/:id/role` - mengubah role, khusus superadmin.
- `PUT /api/users/:id/app-access` - mengatur akses aplikasi, khusus superadmin.
- `POST /api/schools`, `PATCH /api/schools/:npsn`, dan `DELETE /api/schools/:npsn` - mengelola akun sekolah oleh superadmin. Pembuatan menerima NPSN, nama, email, dan nomor telepon, lalu mengirim password sementara ke email sekolah. Sekolah baru mendapat semua aplikasi secara default.
- `POST /api/schools/:npsn/send-temporary-password` - membuat dan mengirim password sementara baru; sekolah wajib menggantinya setelah login.
- `/api/school-tasks` - superadmin membuat tugas ke semua sekolah aktif; sekolah melihat notifikasi, instruksi/lampiran, membuka tautan tujuan, dan menandai tugas selesai.
- `PUT /api/schools/:npsn/app-access` - mengatur mode akses sekolah: `all` untuk semua aplikasi (termasuk aplikasi baru) atau `selected` untuk daftar aplikasi tertentu.

## Perintah Development

### Backend

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Menjalankan API dengan Nodemon. |
| `npm start` | Menjalankan API mode normal/production. |

### Frontend

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Menjalankan Vite dengan hot reload. |
| `npm run build` | Memeriksa dan membuat bundle production. |
| `npm run preview` | Menjalankan preview hasil build. |
| `npm run lint` | Menjalankan Oxlint. |

Sebelum membuat pull request:

```bash
cd frontend
npm run lint
npm run build

cd ../backend
node --check src/server.js
```

## Deployment

Deployment frontend dan backend direkomendasikan sebagai dua project Vercel:

1. Deploy folder `backend` sebagai API.
2. Atur environment variable MySQL, `JWT_SECRET`, dan `FRONTEND_URL` di Vercel.
3. Deploy folder `frontend` dengan `VITE_API_URL` mengarah ke URL backend.
4. Pastikan CORS backend mengizinkan domain frontend production.

Panduan detail tersedia di [deploy.md](deploy.md).

## Lisensi

Hak Cipta © Kelompok Mahasiswa UNIMED🤙.
