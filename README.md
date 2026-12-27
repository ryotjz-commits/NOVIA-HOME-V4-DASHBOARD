# NOVIA HOME Dashboard — EMQX MQTT Stage 2

## Entry point
`index.html` adalah halaman aktif GitHub Pages. Upload isi folder proyek ke root repository Pages. File `dashboard.html` dan JavaScript di root merupakan salinan lama/tidak aktif.

## Komunikasi aktif
Dashboard aktif menggunakan MQTT over WebSocket Secure (WSS) langsung ke EMQX Cloud:
- Host: `zfff819f.aka.ap-southeast-1.emqxsl.com`
- Port WebSocket TLS: `8084`
- Path: `/mqtt`
- Device ID: `esp1` sampai `esp4`
- Namespace: `novia/{deviceId}/...`

Library browser MQTT dimuat dari `https://unpkg.com/mqtt/dist/mqtt.min.js`. Browser memerlukan internet untuk mengambil library tersebut pada kunjungan pertama. Komunikasi perangkat tetap dilakukan melalui EMQX, bukan Cloudflare Worker/Blynk.

## Akun dan keamanan
Pengguna memasukkan username/password MQTT pada panel **AKUN MQTT**. Kredensial hanya disimpan di `sessionStorage` tab browser, bukan di source code, GitHub, localStorage, atau server dashboard. Tutup tab atau tekan disconnect untuk mengakhiri sesi. Buat ACL EMQX terpisah untuk tiap akun ESP; akun hanya boleh publish ke `novia/{deviceId}/cmd/#` dan subscribe ke `novia/{deviceId}/state/#` sesuai kebutuhan.

Kredensial MQTT tidak boleh dimasukkan ke chat atau repository. Untuk penggunaan multi-user/produksi, pertimbangkan backend broker bridge dengan autentikasi pengguna dan penerbitan kredensial terbatas; browser direct WSS berarti password tetap berada di memori browser selama sesi.

## Kontrak MQTT yang digunakan
- Subscribe: `novia/{deviceId}/state/#`
- Relay publish: `novia/{deviceId}/cmd/relay`, payload `{requestId, channel:1..4, state:true|false}`
- Timer publish: `novia/{deviceId}/cmd/timer`, payload `{requestId, channel:1..4, action:"start"|"cancel", target:false, durationMs:...}`
- Jadwal publish: `novia/{deviceId}/cmd/schedule`, payload `{requestId, channel:1..4, enabled, onMinute:0..1439, offMinute:0..1439}`
- ACK: `novia/{deviceId}/state/ack`, correlated by `requestId`
- State relay: `novia/{deviceId}/state/relay`, keys `ch1`..`ch4`
- State automation: `novia/{deviceId}/state/automation`, array `channels[]`
- Presence: `novia/{deviceId}/state/status`, JSON `online`.

Perintah dianggap terkonfirmasi hanya jika ACK diterima. MQTT QoS untuk publish firmware saat ini 0, sehingga ACK aplikasi adalah konfirmasi handler ESP32, bukan jaminan delivery broker QoS 1.

## Perbedaan yang diketahui
Firmware MQTT saat ini menyimpan jadwal ON/OFF harian per channel dan belum menerima weekday mask. Karena itu UI menyembunyikan pemilih hari dan menampilkan jadwal setiap hari. Jadwal berjalan lokal pada ESP32 saat MQTT/internet tidak tersedia.

## Deployment dan pengujian
1. Deploy isi folder ini ke GitHub Pages melalui HTTPS.
2. Pastikan EMQX mengaktifkan WebSocket TLS pada port 8084 dan path `/mqtt`.
3. Pastikan akun browser memiliki izin subscribe `novia/{deviceId}/state/#` serta publish `novia/{deviceId}/cmd/#`.
4. Uji koneksi masing-masing ESP1–ESP4 dengan akun terpisah.
5. Uji relay ON/OFF dan pastikan ACK diterima.
6. Uji timer, pembatalan timer, jadwal harian, status online/offline, reconnect, serta kontrol lokal ketika broker/internet terputus.
7. Uji mode AP lokal ESP32 secara terpisah; halaman GitHub Pages tidak otomatis berubah menjadi dashboard AP lokal.

Tahap ini adalah migrasi frontend statis berdasarkan kontrak firmware yang tersedia. Belum ada bukti pengujian koneksi browser ke broker, ACL akun, maupun hardware fisik. Jangan menyatakan produksi stabil sebelum pengujian tersebut selesai.


## Stage 2 — tab, multi-device, monitoring, energi
- Navigasi sidebar dipisah menjadi Beranda, Perangkat & Tambah, Timer, Jadwal, Monitoring, dan Energi.
- Registrasi ESP1–ESP4 menyimpan nama, lokasi, username, dan password di `sessionStorage` tab browser; hanya satu ESP aktif pada satu waktu.
- Timer menyediakan pilihan durasi hingga 7 hari sesuai batas kontrak firmware (10.080 menit).
- Monitoring membaca status koneksi WSS, presence ESP32, sinkronisasi terakhir, dan riwayat lokal.
- Power Monitor menghitung estimasi kWh/biaya berdasarkan durasi relay terpantau ON dan watt per channel yang diatur pengguna. Tarif dan watt dapat diedit; akumulasi disimpan lokal per ESP.
- Estimasi energi bukan pengukuran listrik langsung. Akurasi dibatasi oleh waktu browser aktif/terhubung dan perubahan status MQTT yang berhasil diterima.
- Pengaturan akun/perangkat dan riwayat energi tersimpan lokal di browser, bukan disinkronkan antar HP/browser.
