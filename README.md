# ⚽ FutsalGo — Platform Booking Lapangan Futsal

Aplikasi web booking lapangan futsal modern dibangun dengan Next.js 14, Prisma, dan Midtrans.

## 🚀 Tech Stack

| Layer | Teknologi |
|-------|-----------|
| Framework | Next.js 14 (App Router) |
| Styling | Tailwind CSS |
| Database | PostgreSQL via Neon |
| ORM | Prisma |
| Auth | NextAuth.js v5 |
| Payment | Midtrans Sandbox |
| Charts | Recharts |
| Hosting | Koyeb |

## ✨ Fitur

### 👤 User
- Register & login dengan session JWT
- Booking lapangan dengan pilihan tanggal dan jam (real-time slot availability)
- Pencegahan double-booking otomatis
- Riwayat booking lengkap
- Integrasi pembayaran Midtrans (Snap)

### 🔧 Admin
- Dashboard dengan revenue chart mingguan
- Manajemen semua booking (konfirmasi, batalkan, selesaikan)
- Scanner QR code untuk check-in pelanggan
- Manajemen lapangan (tambah, edit harga, nonaktifkan)
- Manajemen pengguna

## 🏁 Setup Lokal

### 1. Clone & Install

```bash
git clone https://github.com/YOUR_USERNAME/futsalgo.git
cd futsalgo
npm install
```

### 2. Setup Database (Neon)

1. Buat akun di [neon.tech](https://neon.tech)
2. Buat project baru → copy connection string
3. Buat file `.env.local`:

```env
DATABASE_URL="postgresql://user:password@ep-xxx.neon.tech/futsalgo?sslmode=require"
NEXTAUTH_SECRET="ganti-dengan-random-string-panjang"
NEXTAUTH_URL="http://localhost:3000"
MIDTRANS_SERVER_KEY="SB-Mid-server-xxxx"
MIDTRANS_CLIENT_KEY="SB-Mid-client-xxxx"
NEXT_PUBLIC_MIDTRANS_CLIENT_KEY="SB-Mid-client-xxxx"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### 3. Setup Midtrans Sandbox

1. Daftar di [sandbox.midtrans.com](https://sandbox.midtrans.com)
2. Settings → Access Keys → copy Server Key & Client Key
3. Masukkan ke `.env.local`

### 4. Migrasi & Seed Database

```bash
npx prisma db push
npx prisma db seed
```

### 5. Jalankan

```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000)

### Akun Demo
- **Admin:** `admin@futsalgo.com` / `admin123`
- **User:** `user@futsalgo.com` / `user123`

## 🌐 Deploy ke Koyeb

### 1. Push ke GitHub

```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/YOUR_USERNAME/futsalgo.git
git push -u origin main
```

### 2. Buat App di Koyeb

1. Login ke [app.koyeb.com](https://app.koyeb.com)
2. Create App → GitHub → pilih repo `futsalgo`
3. Region: **Singapore** (paling dekat Indonesia)
4. Instance: **Nano** (gratis)

### 3. Set Environment Variables di Koyeb

Di dashboard Koyeb → Environment:

```
DATABASE_URL          = [Neon connection string]
NEXTAUTH_SECRET       = [random 32+ char string]
NEXTAUTH_URL          = https://your-app.koyeb.app
MIDTRANS_SERVER_KEY   = [dari Midtrans sandbox]
MIDTRANS_CLIENT_KEY   = [dari Midtrans sandbox]
NEXT_PUBLIC_MIDTRANS_CLIENT_KEY = [sama dengan CLIENT_KEY]
```

### 4. Build & Run Command

- **Build:** `npm run build`
- **Run:** `npx prisma migrate deploy && node .next/standalone/server.js`

### 5. Seed Database Produksi

Setelah deploy pertama, jalankan via Koyeb terminal:
```bash
npx prisma db seed
```

### 6. Midtrans Webhook

Di dashboard Midtrans sandbox → Configuration → Payment Notification URL:
```
https://your-app.koyeb.app/api/payments/webhook
```

## 📁 Struktur Project

```
futsalgo/
├── app/
│   ├── api/
│   │   ├── auth/[...nextauth]/   # NextAuth handler
│   │   ├── register/             # User registration
│   │   ├── fields/               # CRUD lapangan
│   │   ├── bookings/             # CRUD booking + validasi QR
│   │   ├── payments/             # Midtrans create & webhook
│   │   └── admin/stats/          # Dashboard stats
│   ├── admin/                    # Halaman admin
│   │   ├── page.tsx              # Dashboard admin
│   │   ├── bookings/             # Manajemen booking
│   │   ├── scanner/              # QR Scanner
│   │   ├── fields/               # Manajemen lapangan
│   │   └── users/                # Manajemen pengguna
│   ├── dashboard/                # Halaman user
│   │   ├── page.tsx              # Dashboard user
│   │   ├── booking/              # Form booking
│   │   └── history/              # Riwayat
│   ├── login/                    # Halaman login
│   └── register/                 # Halaman register
├── components/
│   ├── Navbar.tsx
│   ├── Providers.tsx
│   ├── AdminRevenueChart.tsx
│   ├── AdminBookingActions.tsx
│   ├── AdminFieldForm.tsx
├── lib/
│   ├── prisma.ts                 # Prisma client
│   ├── auth.ts                   # NextAuth config
│   ├── midtrans.ts               # Midtrans config
│   └── utils.ts                  # Helper functions
├── prisma/
│   ├── schema.prisma             # Database schema
│   └── seed.ts                   # Data awal
├── middleware.ts                 # Route protection
├── .koyeb.yaml                   # Koyeb config
└── .env.example                  # Template env vars
```

## 🔒 Keamanan

- Password di-hash dengan bcrypt (salt rounds: 12)
- Session JWT dengan NextAuth
- RBAC: route admin dilindungi middleware
- Midtrans webhook diverifikasi dengan SHA-512 signature
- Double-booking dicegah dengan Prisma transaction check

## 📱 Midtrans Sandbox Testing

Untuk test pembayaran, gunakan kartu kredit sandbox Midtrans:
- **Nomor:** `4811 1111 1111 1114`
- **Expired:** `01/25`
- **CVV:** `123`
