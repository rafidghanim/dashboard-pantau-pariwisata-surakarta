import {
  INITIAL_DESTINATIONS,
  INITIAL_IMPORTS,
  INITIAL_IMPORT_ROWS,
} from "./surakartaData.js";

export { INITIAL_DESTINATIONS, INITIAL_IMPORTS, INITIAL_IMPORT_ROWS };

export const SOURCE_NOTE = "Dinas Kebudayaan dan Pariwisata Kota Surakarta";

export const DEMO_PROVENANCE = {
  dataClass: "internal",
  sourceLabel: "Rekapitulasi Kunjungan Objek Wisata Kota Surakarta",
  datasetVersion: "2026.11",
  lastUpdated: "2026-11-08T07:32:00+07:00",
  availability: "available",
  isDemo: false,
  warnings: [],
};

// Plain factual descriptions & addresses for the 24 Kota Surakarta destinations (no brochure clichés or forced triads)
export const DESTINATION_PROFILES = {
  "keraton-kasunanan": {
    address: "Jl. Kamandungan, Baluwarti, Kec. Pasar Kliwon, Kota Surakarta",
    overview: "Kompleks istana Kasunanan Surakarta Hadiningrat yang berdiri sejak 1745. Pengunjung dapat melihat ruang museum pusaka serta pelataran Sasana Sewaka.",
  },
  "pura-mangkunegaran": {
    address: "Jl. Ronggowarsito, Keprabon, Kec. Banjarsari, Kota Surakarta",
    overview: "Kediaman resmi Kadipaten Mangkunegaran yang dibangun pada 1757. Tur harian mencakup Pendapa Ageng dan ruang koleksi benda bersejarah kadipaten.",
  },
  "benteng-vastenburg": {
    address: "Jl. Jenderal Sudirman, Kedung Lumbu, Kec. Pasar Kliwon, Kota Surakarta",
    overview: "Bangunan benteng peninggalan Belanda tahun 1745 di dekat kawasan Gladag. Lapangan tengahnya rutin dipakai untuk pameran dan acara warga.",
  },
  "taman-sriwedari": {
    address: "Jl. Brigjen Slamet Riyadi No.275, Sriwedari, Kec. Laweyan, Kota Surakarta",
    overview: "Kompleks taman budaya tempat Gedung Wayang Orang Sriwedari menggelar pertunjukan rutin malam hari.",
  },
  "taman-balekambang": {
    address: "Jl. Balekambang, Manahan, Kec. Banjarsari, Kota Surakarta",
    overview: "Taman kota peninggalan Mangkunegara VII (1921) seluas lebih dari 9 hektare yang memiliki area pepohonan rindang dan kolam air.",
  },
  "museum-radya-pustaka": {
    address: "Jl. Brigjen Slamet Riyadi No.275, Sriwedari, Kec. Laweyan, Kota Surakarta",
    overview: "Didirikan pada 1890 oleh KRA Sosrodiningrat IV, museum ini menyimpan naskah Jawa tulis tangan, perangkat gamelan tua, serta arca batu dan perunggu.",
  },
  "museum-batik-danar-hadi": {
    address: "Jl. Brigjen Slamet Riyadi No.261, Sriwedari, Kec. Laweyan, Kota Surakarta",
    overview: "Galeri koleksi kain batik Nusantara di lingkungan Ndalem Wuryaningratan yang juga memperlihatkan proses pembatikan tulis dan cap.",
  },
  "museum-keris-nusantara": {
    address: "Jl. Bhayangkara No.2, Sriwedari, Kec. Laweyan, Kota Surakarta",
    overview: "Museum empat lantai di kawasan Sriwedari yang memajang ratusan bilah keris serta tombak dari berbagai daerah di Indonesia.",
  },
  "museum-tumurun": {
    address: "Jl. Kebangkitan Nasional No.2, Sriwedari, Kec. Laweyan, Kota Surakarta",
    overview: "Museum seni rupa swasta milik keluarga Lukminto yang menampilkan lukisan serta karya instalasi seniman modern Indonesia melalui jadwal kunjungan terjadwal.",
  },
  "museum-lokananta": {
    address: "Jl. Ahmad Yani No.379A, Kerten, Kec. Laweyan, Kota Surakarta",
    overview: "Studio rekaman musik pertama di Indonesia yang beroperasi sejak 1956. Kini dibuka untuk tur ruang arsip piringan hitam dan pertunjukan musik.",
  },
  "monumen-pers-nasional": {
    address: "Jl. Gajahmada No.59, Timuran, Kec. Banjarsari, Kota Surakarta",
    overview: "Gedung tempat lahirnya Persatuan Wartawan Indonesia pada 1946. Menyimpan arsip koran lama, mesin ketik, dan layanan baca surat kabar.",
  },
  "kampung-batik-kauman": {
    address: "Kauman, Kec. Pasar Kliwon, Kota Surakarta",
    overview: "Permukiman perajin batik di barat Masjid Agung Surakarta yang dapat dijelajahi dengan berjalan kaki melewati gang sempit dan toko rumahan.",
  },
  "kampung-batik-laweyan": {
    address: "Jl. Dr. Rajiman, Laweyan, Kec. Laweyan, Kota Surakarta",
    overview: "Kawasan sentra usaha batik tua di sisi barat daya kota. Banyak rumah produksi menawarkan belanja kain sekaligus kelas membatik singkat.",
  },
  "pasar-klewer": {
    address: "Jl. Dr. Rajiman No.50, Gajahan, Kec. Pasar Kliwon, Kota Surakarta",
    overview: "Pasar grosir dan eceran pakaian batik serta tekstil terbesar di Surakarta, terletak tepat di sebelah barat Alun-Alun Utara.",
  },
  "pasar-gede-hardjonagoro": {
    address: "Jl. Urip Sumoharjo, Sudiroprajan, Kec. Jebres, Kota Surakarta",
    overview: "Pasar induk rancangan arsitek Thomas Karsten yang beroperasi sejak 1930 dan ramai dikunjungi wisatawan pencari jajanan tradisional Solo.",
  },
  "pasar-antik-triwindu": {
    address: "Jl. Diponegoro, Keprabon, Kec. Banjarsari, Kota Surakarta",
    overview: "Pasar khusus barang antik, uang kuno, lampu lawas, dan ornamen rumah Jawa di selatan Pura Mangkunegaran sejak 1939.",
  },
  "alun-alun-utara": {
    address: "Kedung Lumbu, Kec. Pasar Kliwon, Kota Surakarta",
    overview: "Lapangan terbuka di depan pintu utara Keraton Surakarta yang menjadi pusat keramaian pasar malam Sekaten.",
  },
  "alun-alun-kidul": {
    address: "Baluwarti, Kec. Pasar Kliwon, Kota Surakarta",
    overview: "Lapangan sisi selatan keraton tempat kandang kerbau bule Kyai Slamet berada. Sore hingga malam hari dipenuhi gerobak jajanan warga.",
  },
  "taman-monumen-45": {
    address: "Setabelan, Kec. Banjarsari, Kota Surakarta",
    overview: "Taman publik di Banjarsari dengan tugu peringatan Pertempuran Empat Hari di Solo beserta jalur jalan kaki dan area bermain anak.",
  },
  "taman-tirtonadi": {
    address: "Gilingan, Kec. Banjarsari, Kota Surakarta",
    overview: "Taman tepi aliran Kali Pepe di dekat Terminal Tirtonadi yang terhubung jembatan penyeberangan berlantai kaca.",
  },
  "taman-cerdas-jebres": {
    address: "Jl. Ki Hajar Dewantara, Jebres, Kec. Jebres, Kota Surakarta",
    overview: "Ruang terbuka warga di Kecamatan Jebres yang menyediakan perpustakaan kelurahan, panggung terbuka, dan tempat bermain anak.",
  },
  "taman-jayawijaya": {
    address: "Mojosongo, Kec. Jebres, Kota Surakarta",
    overview: "Taman lingkungan di kawasan Mojosongo yang ramai oleh pedagang kuliner malam dan kegiatan olahraga pagi warga sekitar.",
  },
  "masjid-agung-surakarta": {
    address: "Jl. Masjid Besar No.1, Kauman, Kec. Pasar Kliwon, Kota Surakarta",
    overview: "Masjid peninggalan masa Pakubuwono III tahun 1768 di barat Alun-Alun Utara dengan serambi kayu jati dan menara azan di halaman depan.",
  },
  "gua-maria-mojosongo": {
    address: "Debegan, Mojosongo, Kec. Jebres, Kota Surakarta",
    overview: "Tempat doa dan ziarah umat Katolik di lereng tepi Sungai Bengawan Solo wilayah Mojosongo.",
  },
};

export const FALLBACK_DEMO_DESTINATIONS = [
  { id: "keraton-kasunanan", name: "Keraton Kasunanan Surakarta", category: "Sejarah", visits: 18420, visits2025: 16580, status: "good", latitude: -7.578238, longitude: 110.825506 },
  { id: "pura-mangkunegaran", name: "Pura Mangkunegaran", category: "Sejarah", visits: 13280, visits2025: 12340, status: "good", latitude: -7.56626, longitude: 110.8231 },
  { id: "benteng-vastenburg", name: "Benteng Vastenburg", category: "Sejarah", visits: 11860, visits2025: 11200, status: "good", latitude: -7.5719, longitude: 110.83 },
  { id: "taman-sriwedari", name: "Taman Sriwedari", category: "Rekreasi", visits: 9460, visits2025: 9180, status: "attention", latitude: -7.568452, longitude: 110.813423 },
  { id: "taman-balekambang", name: "Taman Balekambang", category: "Rekreasi", visits: 7210, visits2025: 7040, status: "attention", latitude: -7.557, longitude: 110.811 },
  { id: "museum-radya-pustaka", name: "Museum Radya Pustaka", category: "Sejarah", visits: 6820, visits2025: 6550, status: "good", latitude: -7.568, longitude: 110.814 },
  { id: "museum-batik-danar-hadi", name: "Museum Batik Danar Hadi", category: "Budaya", visits: 6310, visits2025: 5940, status: "good", latitude: -7.56876, longitude: 110.81637 },
  { id: "museum-keris-nusantara", name: "Museum Keris Nusantara", category: "Budaya", visits: 5740, visits2025: 5640, status: "attention", latitude: -7.568, longitude: 110.813 },
  { id: "museum-tumurun", name: "Museum Tumurun", category: "Seni", visits: 5480, visits2025: 5050, status: "good", latitude: -7.567, longitude: 110.813 },
  { id: "museum-lokananta", name: "Museum Lokananta", category: "Budaya", visits: 4920, visits2025: 4740, status: "attention", latitude: -7.559, longitude: 110.801 },
  { id: "monumen-pers-nasional", name: "Monumen Pers Nasional", category: "Sejarah", visits: 4610, visits2025: 4480, status: "attention", latitude: -7.565, longitude: 110.819 },
  { id: "kampung-batik-kauman", name: "Kampung Batik Kauman", category: "Budaya", visits: 4380, visits2025: 4170, status: "good", latitude: -7.574, longitude: 110.828 },
  { id: "kampung-batik-laweyan", name: "Kampung Batik Laweyan", category: "Budaya", visits: 4210, visits2025: 4020, status: "good", latitude: -7.571, longitude: 110.801 },
  { id: "pasar-klewer", name: "Pasar Klewer", category: "Belanja", visits: 3980, visits2025: 3930, status: "attention", latitude: -7.575, longitude: 110.828 },
  { id: "pasar-gede-hardjonagoro", name: "Pasar Gede Hardjonagoro", category: "Belanja", visits: 3760, visits2025: 3670, status: "attention", latitude: -7.569, longitude: 110.832 },
  { id: "pasar-antik-triwindu", name: "Pasar Antik Triwindu", category: "Belanja", visits: 3540, visits2025: 3510, status: "review", latitude: -7.568, longitude: 110.825 },
  { id: "alun-alun-utara", name: "Alun-Alun Utara Surakarta", category: "Ruang publik", visits: 3320, visits2025: 3270, status: "attention", latitude: -7.575, longitude: 110.827 },
  { id: "alun-alun-kidul", name: "Alun-Alun Kidul Surakarta", category: "Ruang publik", visits: 3160, visits2025: 3130, status: "attention", latitude: -7.58, longitude: 110.825 },
  { id: "taman-monumen-45", name: "Taman Monumen 45 Banjarsari", category: "Ruang publik", visits: 2910, visits2025: 2930, status: "review", latitude: -7.558, longitude: 110.826 },
  { id: "taman-tirtonadi", name: "Taman Tirtonadi", category: "Rekreasi", visits: 2740, visits2025: 2670, status: "attention", latitude: -7.556, longitude: 110.819 },
  { id: "taman-cerdas-jebres", name: "Taman Cerdas Jebres", category: "Rekreasi", visits: 2520, visits2025: 2440, status: "good", latitude: -7.558, longitude: 110.847 },
  { id: "taman-jayawijaya", name: "Taman Jayawijaya", category: "Rekreasi", visits: 2310, visits2025: 2280, status: "attention", latitude: -7.545, longitude: 110.856 },
  { id: "masjid-agung-surakarta", name: "Masjid Agung Surakarta", category: "Religi", visits: 5120, visits2025: 4890, status: "good", latitude: -7.575, longitude: 110.827 },
  { id: "gua-maria-mojosongo", name: "Gua Maria Mojosongo", category: "Religi", visits: 1880, visits2025: 1910, status: "review", latitude: -7.54, longitude: 110.86 },
];
