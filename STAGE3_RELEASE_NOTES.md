# NOVIA HOME Dashboard EMQX Stage 3 — R10.1.1

## Perubahan
- Durasi timer kini berupa input angka bebas dalam menit, minimum 1 menit dan maksimum 10.080 menit (7 hari), selaras dengan batas firmware dan APK.
- Menambahkan floating bottom navigation untuk Beranda, Perangkat, Timer, Jadwal, Monitoring, dan Energi.
- Navigasi bawah mengikuti tab aktif dan aman untuk area bawah layar Android (safe-area inset).
- Cache PWA dinaikkan ke r3 agar browser mengambil aset Stage 3.

## Kontrak MQTT
Tidak ada perubahan pada topic, payload, ACK, atau komunikasi EMQX Stage 2.

## Validasi
Pemeriksaan sintaks JavaScript dan konsistensi ID tab dilakukan secara statis. Tetap perlu uji browser/perangkat nyata untuk layout, navigasi, timer 1 menit, dan timer panjang.
