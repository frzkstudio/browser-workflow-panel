# Panel alur kerja di browser

Saya mengadaptasi panel yang bisa digeser dari proyek ekstensi Chrome berbantuan AI. Contoh ini menyimulasikan empat tahap produksi media dengan pengatur waktu lokal. Setiap tahap berlangsung 1,5 detik.

## Mencoba panel

Buka `index.html` di browser. Tekan **Mulai**, lalu **Jeda** setelah tahap pertama selesai. Hitungan berhenti sampai Anda memilih **Lanjut**. Ciutkan panel, geser lewat judul, dan buka lagi untuk melihat progres. Tombol **Ulangi** mengembalikan hitungan ke nol.

[Logika panel](panel.js) mengatur waktu, posisi, dan status tombol. [Manifest V3](manifest.json) juga memungkinkan panel dibuka sebagai popup ekstensi Chrome. Panel tidak meminta izin situs, tidak menyimpan data, dan akan kembali ke keadaan awal saat popup ditutup.

[Portofolio lainnya](https://github.com/frzkstudio/portofolio)
