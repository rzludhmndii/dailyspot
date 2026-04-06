# Daily Sports

Marketplace sederhana untuk sepatu olahraga dan alat olahraga menggunakan:

- HTML
- Tailwind CSS
- JavaScript vanilla
- Supabase Auth, Database, dan Storage

## Setup cepat

1. Buat project Supabase baru.
2. Jalankan isi file `database/schema.sql` di SQL Editor Supabase.
3. Edit `assets/js/config.js`, lalu isi:
   - `supabaseUrl`
   - `supabaseAnonKey`
   - `whatsappNumber`
4. Buat akun lewat `register.html`.
5. Jadikan akun admin dari SQL Editor:

```sql
update public.profiles
set role = 'admin'
where id = 'USER_UUID_KAMU';
```

6. Jalankan project lewat static server, misalnya Live Server atau server statis lain.

## Flow aplikasi

- User login diarahkan ke `index.html`
- Admin login diarahkan ke `admin/dashboard.html`
- Order dilakukan lewat tombol WhatsApp di detail produk
- Admin bisa kelola produk, kategori, gambar, dan stok
