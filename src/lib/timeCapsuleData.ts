export type Lang = "id" | "en";

export interface TechSpecItem {
  labelId: string;
  labelEn: string;
  valueId: string;
  valueEn: string;
}

export interface EraProfile {
  start: number;
  end: number;
  labelId: string;
  labelEn: string;
  headlineId: string;
  headlineEn: string;
  techStoryId: string;
  techStoryEn: string;
  musicQuery: string;
  musicGenreTag: string;
  worldFallbackTopic: string;
  techFallbackTopic: string;
  tags: string[];
  specs: TechSpecItem[];
}

export interface DynamicTrack {
  title: string;
  artist: string;
  releaseYear: number | null;
  cover: string;
  previewUrl: string;
  noteId: string;
  noteEn: string;
}

export interface WorldContext {
  title: string;
  story: string;
  imageUrl: string;
  caption: string;
  tags: string[];
}

export interface TechContext {
  headline: string;
  story: string;
  imageUrl: string;
  caption: string;
  specs: TechSpecItem[];
}

const ERA_PROFILES: EraProfile[] = [
  {
    start: 1900,
    end: 1919,
    labelId: "Awal Abad 20",
    labelEn: "Early 20th Century",
    headlineId: "Era Telegraf, Film Bisu & Piringan Hitam Shellac",
    headlineEn: "Telegraphs, Silent Film & Shellac Records",
    techStoryId:
      "Komunikasi jarak jauh masih mengandalkan surat pos dan kode Morse lewat telegraf kabel. Hiburan layar lebar belum bersuara, sementara musik rumahan diputar lewat gramofon manual.",
    techStoryEn:
      "Long-distance messages relied on postal mail and Morse code over telegraph lines. Cinema was still silent, and home audio spun on hand-cranked gramophones.",
    musicQuery: "early jazz ragtime classic",
    musicGenreTag: "ragtime jazz",
    worldFallbackTopic: "Silent film",
    techFallbackTopic: "Electrical telegraph",
    tags: ["Telegraph", "Silent Cinema", "Gramophone", "Steam & Rail"],
    specs: [
      {
        labelId: "Komunikasi",
        labelEn: "Communication",
        valueId: "Telegraf & Pos Surat",
        valueEn: "Telegraph & Mail",
      },
      {
        labelId: "Media Musik",
        labelEn: "Audio Format",
        valueId: "Piringan Shellac 78 RPM",
        valueEn: "78 RPM Shellac Disc",
      },
      {
        labelId: "Visual",
        labelEn: "Visual Media",
        valueId: "Film Bisu Hitam-Putih",
        valueEn: "Silent Black-and-White Film",
      },
      {
        labelId: "Komputasi",
        labelEn: "Computing",
        valueId: "Mesin Hitung Mekanik",
        valueEn: "Mechanical Calculators",
      },
    ],
  },
  {
    start: 1920,
    end: 1929,
    labelId: "Dekade 1920-an",
    labelEn: "The 1920s",
    headlineId: "Ledakan Siaran Radio Tabung & Awal Film Bersuara",
    headlineEn: "Vacuum-Tube Radio Broadcasts & Early Talkies",
    techStoryId:
      "Pesawat radio AM mulai masuk ke ruang tamu, membuat keluarga bisa mendengar berita dan musik secara serentak untuk pertama kalinya. Menjelang akhir dekade, film bioskop mulai memiliki jalur audio.",
    techStoryEn:
      "AM radios entered living rooms so families could hear live news and music together for the first time, while feature films began adding synchronized sound late in the decade.",
    musicQuery: "1920s jazz blues swing",
    musicGenreTag: "jazz",
    worldFallbackTopic: "Roaring Twenties",
    techFallbackTopic: "Vacuum tube",
    tags: ["AM Radio", "Early Talkies", "Jazz Age", "Art Deco"],
    specs: [
      {
        labelId: "Komunikasi",
        labelEn: "Communication",
        valueId: "Radio AM & Telepon Kabel",
        valueEn: "AM Radio & Landline",
      },
      {
        labelId: "Media Musik",
        labelEn: "Audio Format",
        valueId: "Piringan 78 RPM Elektrik",
        valueEn: "Electric 78 RPM Disc",
      },
      {
        labelId: "Hiburan",
        labelEn: "Entertainment",
        valueId: "Bioskop & Siaran Langsung",
        valueEn: "Cinema & Live Radio",
      },
      {
        labelId: "Mesin",
        labelEn: "Machinery",
        valueId: "Tabung Vakum & Mesin Ketik",
        valueEn: "Vacuum Tubes & Typewriters",
      },
    ],
  },
  {
    start: 1930,
    end: 1939,
    labelId: "Dekade 1930-an",
    labelEn: "The 1930s",
    headlineId: "Masa Keemasan Radio Keluarga & Awal Eksperimen TV",
    headlineEn: "Golden Age of Home Radio & Early TV Experiments",
    techStoryId:
      "Siaran radio menjadi pusat informasi dunia sepanjang dekade ini. Di laboratorium Eropa dan Amerika, transmisi televisi eksperimental serta mesin hitung relai mulai dirintis.",
    techStoryEn:
      "Broadcast radio served as the world's main news artery, while labs in Europe and North America tested early television signals and relay-based calculating machines.",
    musicQuery: "1930s swing big band jazz",
    musicGenreTag: "swing",
    worldFallbackTopic: "Golden Age of Radio",
    techFallbackTopic: "Superheterodyne receiver",
    tags: ["Radio Drama", "Big Band", "Technicolor", "Relay Computing"],
    specs: [
      {
        labelId: "Komunikasi",
        labelEn: "Communication",
        valueId: "Radio Gelombang Pendek",
        valueEn: "Shortwave & AM Radio",
      },
      {
        labelId: "Media Musik",
        labelEn: "Audio Format",
        valueId: "Piringan Hitam 78 RPM",
        valueEn: "78 RPM Records",
      },
      {
        labelId: "Layar",
        labelEn: "Screen",
        valueId: "Bioskop & TV Eksperimental",
        valueEn: "Cinema & Early TV Tests",
      },
      {
        labelId: "Komputasi",
        labelEn: "Computing",
        valueId: "Kalkulator Relai & Punch Card",
        valueEn: "Relays & Punch Cards",
      },
    ],
  },
  {
    start: 1940,
    end: 1949,
    labelId: "Dekade 1940-an",
    labelEn: "The 1940s",
    headlineId: "Komputer Mainframe Tabung Vakum & Awal Pita Magnetik",
    headlineEn: "Vacuum-Tube Mainframes & Early Magnetic Tape",
    techStoryId:
      "Belum ada internet maupun komputer rumahan. Mesin hitung elektronik generasi paling awal seperti Colossus dan ENIAC masih sebesar ruangan penuh, sementara radio AM dan surat kabar menjadi sumber informasi utama.",
    techStoryEn:
      "There was no internet or home PC yet. Early electronic machines like Colossus and ENIAC filled entire rooms, while AM radio and print newspapers carried the news of the world.",
    musicQuery: "1940s big band swing jazz",
    musicGenreTag: "swing",
    worldFallbackTopic: "1940s",
    techFallbackTopic: "ENIAC",
    tags: ["AM Radio News", "Vacuum Tubes", "Mainframe Dawn", "78 RPM"],
    specs: [
      {
        labelId: "Komputasi",
        labelEn: "Computing",
        valueId: "ENIAC / Mainframe Tabung",
        valueEn: "ENIAC / Tube Mainframe",
      },
      {
        labelId: "Media Musik",
        labelEn: "Audio Format",
        valueId: "78 RPM & Awal LP 33 RPM",
        valueEn: "78 RPM & Early 33 RPM LP",
      },
      {
        labelId: "Komunikasi",
        labelEn: "Communication",
        valueId: "Radio AM, Telegraf & Surat",
        valueEn: "AM Radio, Telegraph & Post",
      },
      {
        labelId: "Visual",
        labelEn: "Visual Media",
        valueId: "Film 35mm & Proyektor",
        valueEn: "35mm Film & Projectors",
      },
    ],
  },
  {
    start: 1950,
    end: 1959,
    labelId: "Dekade 1950-an",
    labelEn: "The 1950s",
    headlineId: "Transistor Saku, TV Hitam-Putih & Vinyl 45 RPM",
    headlineEn: "Pocket Transistors, Monochrome TV & 45 RPM Vinyl",
    techStoryId:
      "Penemuan transistor mulai mengecilkan ukuran radio hingga muat di saku. Televisi hitam-putih pelan-pelan menggeser dominasi radio di ruang keluarga, dan piringan vinyl mendorong budaya musik populer modern.",
    techStoryEn:
      "Transistors shrank radios enough to fit in a coat pocket. Monochrome TV sets started gathering families around the living room, and 45 RPM vinyl singles powered modern pop culture.",
    musicQuery: "1950s rock and roll classic",
    musicGenreTag: "rock and roll",
    worldFallbackTopic: "1950s",
    techFallbackTopic: "Transistor radio",
    tags: ["Transistor Radio", "B&W TV", "Vinyl 45 RPM", "Space Race Dawn"],
    specs: [
      {
        labelId: "Gadget Saku",
        labelEn: "Pocket Tech",
        valueId: "Radio Transistor",
        valueEn: "Transistor Radio",
      },
      {
        labelId: "Layar Rumah",
        labelEn: "Home Screen",
        valueId: "TV Tabung Hitam-Putih",
        valueEn: "Monochrome CRT TV",
      },
      {
        labelId: "Media Musik",
        labelEn: "Audio Format",
        valueId: "Vinyl 45 & 33⅓ RPM",
        valueEn: "45 & 33⅓ RPM Vinyl",
      },
      {
        labelId: "Komputasi",
        labelEn: "Computing",
        valueId: "Mainframe Bisnis & Pita Magnetik",
        valueEn: "Mainframes & Magnetic Tape",
      },
    ],
  },
  {
    start: 1960,
    end: 1969,
    labelId: "Dekade 1960-an",
    labelEn: "The 1960s",
    headlineId: "Era Luar Angkasa, Kaset Pita Awal & Komputer Apollo",
    headlineEn: "The Space Race, Compact Cassettes & Guidance Computers",
    techStoryId:
      "Komputer navigasi seperti Apollo Guidance Computer membuktikan sistem digital bisa ringkas dan andal. Di rumah, televisi berwarna dan kaset pita kompak mulai hadir sebagai standar baru.",
    techStoryEn:
      "Mission hardware like the Apollo Guidance Computer proved digital systems could be compact and dependable. At home, color TV and the Compact Cassette arrived on shelves.",
    musicQuery: "1960s classic rock soul",
    musicGenreTag: "classic rock",
    worldFallbackTopic: "Apollo 11",
    techFallbackTopic: "Apollo Guidance Computer",
    tags: ["Space Race", "Color TV", "Compact Cassette", "ARPANET Dawn"],
    specs: [
      {
        labelId: "Komputasi",
        labelEn: "Computing",
        valueId: "Minikomputer & Sirkuit Terpadu",
        valueEn: "Integrated Circuits & Minis",
      },
      {
        labelId: "Media Musik",
        labelEn: "Audio Format",
        valueId: "Vinyl Stereo & Kaset Awal",
        valueEn: "Stereo Vinyl & Early Cassette",
      },
      {
        labelId: "Penyiaran",
        labelEn: "Broadcast",
        valueId: "Satelit & TV Berwarna",
        valueEn: "Satellites & Color TV",
      },
      {
        labelId: "Jaringan Awal",
        labelEn: "Early Network",
        valueId: "Riset Packet Switching (1969)",
        valueEn: "Early Packet Switching (1969)",
      },
    ],
  },
  {
    start: 1970,
    end: 1979,
    labelId: "Dekade 1970-an",
    labelEn: "The 1970s",
    headlineId: "Lahirnya Mikroprosesor, Konsol Awal & Kaset Walkman",
    headlineEn: "Microprocessors, Early Consoles & Portable Cassettes",
    techStoryId:
      "Chip mikroprosesor memungkinkan komputer tidak lagi seukuran lemari besar. Menjelang akhir dekade, pemutar kaset portabel seperti Walkman mulai mengubah cara orang membawa musik ke jalan.",
    techStoryEn:
      "Single-chip microprocessors pulled computing out of room-sized cabinets. By decade's end, portable cassette players began taking personal playlists out onto the street.",
    musicQuery: "1970s classic rock funk disco",
    musicGenreTag: "rock",
    worldFallbackTopic: "1970s",
    techFallbackTopic: "Microprocessor",
    tags: ["Microprocessor", "Home Consoles", "Cassette Tape", "Floppy 8-inch"],
    specs: [
      {
        labelId: "Komputasi",
        labelEn: "Computing",
        valueId: 'Altair, Apple II & Disket 5.25"',
        valueEn: 'Early Microcomputers & 5.25"',
      },
      {
        labelId: "Media Musik",
        labelEn: "Audio Format",
        valueId: "Kaset Pita & Vinyl LP",
        valueEn: "Cassette Tape & LP Vinyl",
      },
      {
        labelId: "Video Rumah",
        labelEn: "Home Video",
        valueId: "Kaset VHS & Betamax Awal",
        valueEn: "Early VHS & Betamax",
      },
      {
        labelId: "Gaming",
        labelEn: "Gaming",
        valueId: "Arcade & Konsol 8-bit Awal",
        valueEn: "Arcades & Early Consoles",
      },
    ],
  },
  {
    start: 1980,
    end: 1989,
    labelId: "Dekade 1980-an",
    labelEn: "The 1980s",
    headlineId: "PC Masuk Meja Kerja, Era CD Audio & Walkman",
    headlineEn: "Desktop PCs, Early Audio CDs & The Walkman Era",
    techStoryId:
      "Komputer personal seperti IBM PC dan Macintosh mulai akrab dengan ruang kerja dan rumah. Musik berpindah perlahan dari kaset pita ke keping Compact Disc digital yang bening tanpa desis.",
    techStoryEn:
      "Desktop machines like the IBM PC and Macintosh moved onto everyday desks, while music began shifting from magnetic cassettes to hiss-free digital Compact Discs.",
    musicQuery: "1980s synth pop classic rock",
    musicGenreTag: "pop rock",
    worldFallbackTopic: "1980s",
    techFallbackTopic: "IBM Personal Computer",
    tags: ["Desktop PC", "Audio CD", "Walkman", "8-bit Gaming"],
    specs: [
      {
        labelId: "Komputasi",
        labelEn: "Computing",
        valueId: "IBM PC, Mac & MS-DOS",
        valueEn: "IBM PC, Mac & MS-DOS",
      },
      {
        labelId: "Media Simpan",
        labelEn: "Storage",
        valueId: 'Disket 5.25" & 3.5"',
        valueEn: '5.25" & 3.5" Floppy Disk',
      },
      {
        labelId: "Media Musik",
        labelEn: "Audio Format",
        valueId: "Kaset Pita & CD Digital",
        valueEn: "Cassette & Audio CD",
      },
      {
        labelId: "Komunikasi",
        labelEn: "Communication",
        valueId: "Telepon Kabel, Fax & Pager",
        valueEn: "Landline, Fax & Pager",
      },
    ],
  },
  {
    start: 1990,
    end: 1994,
    labelId: "Awal 1990-an",
    labelEn: "Early 1990s",
    headlineId: "Awal World Wide Web, DOS/Windows 3.1 & Era 16-bit",
    headlineEn: "Dawn of the Web, Windows 3.1 & 16-bit Gaming",
    techStoryId:
      "Protokol World Wide Web baru dibuka untuk publik. Mayoritas komputer rumahan masih berbasis perintah teks DOS atau Windows 3.1, dengan game konsol 16-bit yang jadi primadona.",
    techStoryEn:
      "The World Wide Web had just opened to the public. Most home computers still lived in DOS prompts or Windows 3.1, while 16-bit consoles ruled living-room TVs.",
    musicQuery: "early 90s grunge alternative rock",
    musicGenreTag: "alternative rock",
    worldFallbackTopic: "World Wide Web",
    techFallbackTopic: "Game Boy",
    tags: ["Early Web", "16-bit Era", "CD & Cassette", "Windows 3.1"],
    specs: [
      {
        labelId: "Sistem Operasi",
        labelEn: "Operating System",
        valueId: "MS-DOS & Windows 3.1",
        valueEn: "MS-DOS & Windows 3.1",
      },
      {
        labelId: "Media Simpan",
        labelEn: "Storage",
        valueId: "Disket 1.44 MB & CD-ROM",
        valueEn: "1.44 MB Floppy & CD-ROM",
      },
      {
        labelId: "Media Musik",
        labelEn: "Audio Format",
        valueId: "Kaset Pita & Discman CD",
        valueEn: "Cassette & CD Discman",
      },
      {
        labelId: "Gadget Saku",
        labelEn: "Pocket Tech",
        valueId: "Pager & Game Boy",
        valueEn: "Pager & Game Boy",
      },
    ],
  },
  {
    start: 1995,
    end: 1999,
    labelId: "Akhir 1990-an",
    labelEn: "Late 1990s",
    headlineId: "Modem Dial-Up, Windows 95/98 & Gelombang Pertama MP3",
    headlineEn: "Dial-Up Modems, Windows 95/98 & Early MP3 Files",
    techStoryId:
      "Masuk internet berarti mendengarkan dering modem dial-up sambil berharap telepon rumah tidak diangkat. Ponsel layar monokrom mulai populer, dan format file MP3 mulai diputar di PC.",
    techStoryEn:
      "Going online meant listening to a screeching dial-up modem while hoping nobody picked up the house phone. Monochrome handsets took off, and MP3s began playing on desktops.",
    musicQuery: "late 90s alternative rock pop",
    musicGenreTag: "rock",
    worldFallbackTopic: "IMac G3",
    techFallbackTopic: "Dial-up internet access",
    tags: ["Dial-Up Web", "Windows 98", "Winamp MP3", "32-bit Gaming"],
    specs: [
      {
        labelId: "Koneksi Web",
        labelEn: "Web Access",
        valueId: "Modem Dial-Up 33.6–56 Kbps",
        valueEn: "33.6–56 Kbps Dial-Up",
      },
      {
        labelId: "Sistem Operasi",
        labelEn: "Operating System",
        valueId: "Windows 95 / 98",
        valueEn: "Windows 95 / 98",
      },
      {
        labelId: "Media Musik",
        labelEn: "Audio Format",
        valueId: "CD Audio & MP3 Awal",
        valueEn: "Audio CD & Early MP3",
      },
      {
        labelId: "Ponsel",
        labelEn: "Mobile",
        valueId: "Layar Monokrom & SMS",
        valueEn: "Monochrome LCD & SMS",
      },
    ],
  },
  {
    start: 2000,
    end: 2004,
    labelId: "Awal 2000-an",
    labelEn: "Early 2000s",
    headlineId: "Windows XP, Flashdisk Awal, Warnet & Layar Warna",
    headlineEn: "Windows XP, Early USB Drives, LAN Cafes & Color Phones",
    techStoryId:
      "Burner CD-R dan flashdisk puluhan megabyte mulai menggantikan disket. Di banyak kota, bilik warnet jadi pusat mabar dan chatting instan, sementara ponsel mulai beralih ke layar berwarna.",
    techStoryEn:
      "CD-R burners and megabyte-sized USB drives replaced floppy disks. LAN cafes became the hangout hub for multiplayer matches and instant chat, while phones turned to color LCDs.",
    musicQuery: "2000s alternative rock pop",
    musicGenreTag: "rock",
    worldFallbackTopic: "Windows XP",
    techFallbackTopic: "PlayStation 2",
    tags: ["Windows XP", "LAN Cafes", "USB Drives", "Polyphonic Phones"],
    specs: [
      {
        labelId: "Media Simpan",
        labelEn: "Storage",
        valueId: "CD-R & Flashdisk MB",
        valueEn: "CD-R & MB USB Sticks",
      },
      {
        labelId: "Komunikasi",
        labelEn: "Messaging",
        valueId: "SMS & Instant Messenger",
        valueEn: "SMS & Instant Messenger",
      },
      {
        labelId: "Gaming",
        labelEn: "Gaming",
        valueId: "Konsol DVD & LAN PC",
        valueEn: "DVD Consoles & LAN PC",
      },
      {
        labelId: "Audio",
        labelEn: "Audio",
        valueId: "MP3 Player & Walkman CD",
        valueEn: "MP3 Players & CD Walkman",
      },
    ],
  },
  {
    start: 2005,
    end: 2009,
    labelId: "Akhir 2000-an",
    labelEn: "Late 2000s",
    headlineId: "Jaringan 3G, Video Online Awal & Layar Sentuh Kapasitif",
    headlineEn: "3G Networks, Early Online Video & Capacitive Touchscreens",
    techStoryId:
      "Kirim lagu antar-HP tak lagi pakai inframerah karena Bluetooth makin merata. Tombol fisik QWERTY masih sangat digemari, tapi kemunculan ponsel layar sentuh penuh mulai mengubah arah industri.",
    techStoryEn:
      "Bluetooth replaced infrared for sharing MP3s between handsets. Physical QWERTY keyboards remained huge favorites even as full-screen capacitive touchphones began reshaping mobile design.",
    musicQuery: "late 2000s rock indie pop",
    musicGenreTag: "indie rock",
    worldFallbackTopic: "YouTube",
    techFallbackTopic: "Smartphone",
    tags: ["3G Rollout", "Online Video", "Bluetooth", "First Touchphones"],
    specs: [
      {
        labelId: "Jaringan",
        labelEn: "Network",
        valueId: "3G Seluler & Wi-Fi Awal",
        valueEn: "3G Mobile & Early Wi-Fi",
      },
      {
        labelId: "Transfer File",
        labelEn: "File Sharing",
        valueId: "Bluetooth & MicroSD",
        valueEn: "Bluetooth & MicroSD",
      },
      {
        labelId: "Tren Ponsel",
        labelEn: "Mobile Trend",
        valueId: "QWERTY & Touch Awal",
        valueEn: "QWERTY & Early Touch",
      },
      {
        labelId: "Video",
        labelEn: "Online Video",
        valueId: "Streaming SD 240p–480p",
        valueEn: "240p–480p SD Streaming",
      },
    ],
  },
  {
    start: 2010,
    end: 2014,
    labelId: "Awal 2010-an",
    labelEn: "Early 2010s",
    headlineId: "Era Toko Aplikasi, 4G LTE & Awal Streaming Cloud",
    headlineEn: "App Stores, 4G LTE & Early Cloud Streaming",
    techStoryId:
      "Layar sentuh penuh telah menjadi standar global. Toko aplikasi mobile melahirkan ratusan ribu tool harian, sementara folder MP3 lokal mulai pelan-pelan bergeser ke cloud dan layanan streaming.",
    techStoryEn:
      "Full touchscreens became the global default. Mobile app stores turned phones into everyday toolkits, while local MP3 folders gradually gave way to cloud drives and streaming queues.",
    musicQuery: "2010s indie pop alternative rock",
    musicGenreTag: "pop",
    worldFallbackTopic: "App Store (Apple)",
    techFallbackTopic: "4G",
    tags: ["4G LTE", "App Ecosystem", "HD Video", "Cloud Sync"],
    specs: [
      { labelId: "Jaringan", labelEn: "Network", valueId: "3G+ & 4G LTE", valueEn: "3G+ & 4G LTE" },
      {
        labelId: "Penyimpanan",
        labelEn: "Storage",
        valueId: "Cloud Awal & SSD SATA",
        valueEn: "Early Cloud & SATA SSD",
      },
      {
        labelId: "Media Musik",
        labelEn: "Audio",
        valueId: "Transisi ke Streaming",
        valueEn: "Shift to Streaming",
      },
      {
        labelId: "Video",
        labelEn: "Video",
        valueId: "YouTube HD 720p–1080p",
        valueEn: "720p–1080p HD Video",
      },
    ],
  },
  {
    start: 2015,
    end: 2019,
    labelId: "Akhir 2010-an",
    labelEn: "Late 2010s",
    headlineId: "Streaming 4K, Audio Nirkabel & Aplikasi Serba Mobile",
    headlineEn: "4K Streaming, Wireless Audio & Mobile-First Life",
    techStoryId:
      "Layanan streaming musik dan film mendominasi ruang hiburan harian. Laptop makin tipis berkat penyimpanan NVMe SSD, dan aksesori wearable seperti earphone nirkabel mulai ramai digunakan.",
    techStoryEn:
      "Streaming platforms anchored daily entertainment. Thin laptops accelerated on NVMe SSDs, while wearables and wireless earbuds moved into everyday commutes.",
    musicQuery: "late 2010s pop rock indie",
    musicGenreTag: "pop",
    worldFallbackTopic: "Streaming media",
    techFallbackTopic: "Solid-state drive",
    tags: ["4K Streaming", "NVMe SSD", "Wireless Audio", "Mobile-First"],
    specs: [
      {
        labelId: "Penyimpanan",
        labelEn: "Storage",
        valueId: "NVMe SSD & Cloud",
        valueEn: "NVMe SSD & Cloud",
      },
      {
        labelId: "Audio",
        labelEn: "Audio",
        valueId: "Streaming & TWS Awal",
        valueEn: "Streaming & Early TWS",
      },
      {
        labelId: "Konektivitas",
        labelEn: "Connectivity",
        valueId: "4G LTE & Wi-Fi 5",
        valueEn: "4G LTE & Wi-Fi 5",
      },
      {
        labelId: "Layar",
        labelEn: "Display",
        valueId: "OLED Ponsel & 4K TV",
        valueEn: "OLED Phones & 4K TVs",
      },
    ],
  },
  {
    start: 2020,
    end: 2099,
    labelId: "Dekade 2020-an",
    labelEn: "The 2020s",
    headlineId: "Era 5G, Audio Lossless, Kerja Jarak Jauh & AI Generatif",
    headlineEn: "5G, Lossless Audio, Remote Work & Generative AI",
    techStoryId:
      "Internet kecepatan tinggi dan komputasi awan menyatukan pekerjaan, hiburan, dan belajar dari mana saja. Model AI generatif, chip ARM hemat daya, dan jaringan 5G menjadi wajah baru teknologi.",
    techStoryEn:
      "High-speed broadband and cloud infrastructure merged work, study, and entertainment anywhere. Generative AI models, power-efficient ARM chips, and 5G networks define the current chapter.",
    musicQuery: "2020s pop rock indie hits",
    musicGenreTag: "pop",
    worldFallbackTopic: "Artificial intelligence",
    techFallbackTopic: "5G",
    tags: ["5G & Wi-Fi 6", "Generative AI", "Lossless Audio", "Remote Era"],
    specs: [
      {
        labelId: "Jaringan",
        labelEn: "Network",
        valueId: "5G & Wi-Fi 6/7",
        valueEn: "5G & Wi-Fi 6/7",
      },
      {
        labelId: "Komputasi",
        labelEn: "Computing",
        valueId: "ARM Efficiency & AI Cloud",
        valueEn: "ARM Silicon & AI Cloud",
      },
      {
        labelId: "Audio",
        labelEn: "Audio",
        valueId: "Lossless Streaming & ANC",
        valueEn: "Lossless Streaming & ANC",
      },
      {
        labelId: "Tren Utama",
        labelEn: "Key Shift",
        valueId: "Hybrid Work & AI Tools",
        valueEn: "Hybrid Work & AI Tools",
      },
    ],
  },
];

const worldCache = new Map<string, WorldContext>();
const techCache = new Map<string, TechContext>();
const trackCache = new Map<string, DynamicTrack[]>();

export function escapeHtml(value: string): string {
  return String(value)
    .replace(/&/g, "&")
    .replace(/</g, "<")
    .replace(/>/g, ">")
    .replace(/"/g, "")
    .replace(/'/g, "'");
}

export function getEraProfile(year: number): EraProfile {
  return (
    ERA_PROFILES.find((era) => year >= era.start && year <= era.end) ||
    (year < 1900 ? ERA_PROFILES[0] : ERA_PROFILES[ERA_PROFILES.length - 1])
  );
}

export function getGenerationLabel(year: number, lang: Lang): string {
  if (year < 1928) return lang === "id" ? "Greatest Generation" : "Greatest Generation";
  if (year <= 1945) return "Silent Generation";
  if (year <= 1964) return "Baby Boomer";
  if (year <= 1980) return lang === "id" ? "Generasi X" : "Gen X";
  if (year <= 1996) return lang === "id" ? "Milenial (Gen Y)" : "Millennial";
  if (year <= 2012) return "Gen Z";
  if (year <= 2024) return "Gen Alpha";
  return "Gen Beta";
}

async function fetchWikiSummary(
  topic: string,
  wikiLang: "id" | "en",
): Promise<{ title: string; extract: string; imageUrl: string } | null> {
  try {
    const res = await fetch(
      `https://${wikiLang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(topic)}`,
    );
    if (!res.ok) return null;
    const data = await res.json();
    if (data.type === "disambiguation") return null;
    const extract = (data.extract || "").trim();
    const imageUrl = data.thumbnail?.source || data.originalimage?.source || "";
    if (!extract && !imageUrl) return null;
    return { title: data.title || topic, extract, imageUrl };
  } catch {
    return null;
  }
}

async function searchWikiArticle(
  query: string,
  wikiLang: "id" | "en",
  excludeYearIndex = true,
): Promise<{ title: string; extract: string; imageUrl: string } | null> {
  try {
    const url =
      `https://${wikiLang}.wikipedia.org/w/api.php?action=query&generator=search` +
      `&gsrsearch=${encodeURIComponent(query)}&gsrlimit=6&prop=pageimages|extracts` +
      `&exintro=1&explaintext=1&exsentences=2&piprop=thumbnail&pithumbsize=640&format=json&origin=*`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    const pages = Object.values<any>(data.query?.pages || {}).sort(
      (a, b) => (a.index ?? 99) - (b.index ?? 99),
    );
    const chosen = pages.find((p) => {
      const title: string = p.title || "";
      if (
        excludeYearIndex &&
        (/^(List of|Daftar)/i.test(title) || /^\d{4}\s+(in|dalam)\s+/i.test(title))
      ) {
        return false;
      }
      return Boolean((p.extract || "").trim());
    });
    if (!chosen) return null;
    return {
      title: chosen.title || "",
      extract: (chosen.extract || "").trim(),
      imageUrl: chosen.thumbnail?.source || "",
    };
  } catch {
    return null;
  }
}

export async function fetchWorldYearContext(
  year: number,
  lang: Lang,
  sameYearEvent?: { text: string; imageUrl?: string },
): Promise<WorldContext> {
  const key = `${year}:${lang}:${sameYearEvent?.text?.slice(0, 24) || ""}`;
  const cached = worldCache.get(key);
  if (cached) return cached;

  const era = getEraProfile(year);
  const summaryLang = lang === "id" ? await fetchWikiSummary(String(year), "id") : null;
  const summaryEn =
    !summaryLang || summaryLang.extract.length < 130
      ? await fetchWikiSummary(String(year), "en")
      : null;

  const activeSummary =
    lang === "id" && summaryLang && summaryLang.extract.length >= 130
      ? summaryLang
      : summaryEn || summaryLang;

  const looksLikeDryCalendar =
    !activeSummary?.extract ||
    /^(Tahun \d{4} adalah|\d{4} adalah tahun|\d{4} \([^)]+\) was a (common|leap) year)/i.test(
      activeSummary.extract,
    );

  const eraLabel = lang === "id" ? era.labelId : era.labelEn;
  const baseStory = sameYearEvent?.text
    ? lang === "id"
      ? `Di tahun ${year} (${eraLabel}), suasana dunia ditandai oleh teknologi ${era.specs[0].valueId.toLowerCase()} dan media ${era.specs[1].valueId.toLowerCase()}. Salah satu catatan besar tepat di tanggal lahirmu: ${sameYearEvent.text}`
      : `In ${year} (${eraLabel}), everyday life revolved around ${era.specs[0].valueEn.toLowerCase()} and ${era.specs[1].valueEn.toLowerCase()}. A headline from your exact birth date: ${sameYearEvent.text}`
    : !looksLikeDryCalendar && activeSummary?.extract
      ? activeSummary.extract
      : lang === "id"
        ? `Tahun ${year} berada di periode ${eraLabel}. Kehidupan sehari-hari saat itu ditopang oleh ${era.specs[0].valueId.toLowerCase()}, sementara hiburan utama hadir lewat ${era.specs[2].valueId.toLowerCase()} dan ${era.specs[1].valueId.toLowerCase()}.`
        : `The year ${year} unfolded during ${eraLabel}. Everyday life ran on ${era.specs[0].valueEn.toLowerCase()}, while culture traveled through ${era.specs[2].valueEn.toLowerCase()} and ${era.specs[1].valueEn.toLowerCase()}.`;

  let imageUrl = sameYearEvent?.imageUrl || activeSummary?.imageUrl || "";
  if (!imageUrl) {
    const fallback = await fetchWikiSummary(era.worldFallbackTopic, "en");
    imageUrl = fallback?.imageUrl || "";
  }

  const result: WorldContext = {
    title:
      lang === "id"
        ? `${year}: Potret Dunia di ${era.labelId}`
        : `${year}: World Snapshot in ${era.labelEn}`,
    story: baseStory,
    imageUrl,
    caption:
      lang === "id"
        ? `Arsip visual: ${sameYearEvent ? `Momen ${year}` : `${era.worldFallbackTopic} · ${era.labelId}`}`
        : `Visual archive: ${sameYearEvent ? `Moment from ${year}` : `${era.worldFallbackTopic} · ${era.labelEn}`}`,
    tags: [String(year), eraLabel, ...era.tags.slice(0, 3)],
  };

  worldCache.set(key, result);
  return result;
}

export async function fetchTechYearContext(year: number, lang: Lang): Promise<TechContext> {
  const key = `${year}:${lang}`;
  const cached = techCache.get(key);
  if (cached) return cached;

  const era = getEraProfile(year);
  const queryText =
    lang === "id" ? `${year} penemuan teknologi komputer` : `${year} invention technology science`;

  let article = await searchWikiArticle(queryText, lang === "id" ? "id" : "en");
  if (!article && lang === "id") {
    article = await searchWikiArticle(`${year} invention technology computer`, "en");
  }

  let imageUrl = article?.imageUrl || "";
  let captionTarget = article?.title || era.techFallbackTopic;
  if (!imageUrl) {
    const fallback = await fetchWikiSummary(era.techFallbackTopic, "en");
    imageUrl = fallback?.imageUrl || "";
    captionTarget = fallback?.title || era.techFallbackTopic;
  }

  const eraStory = lang === "id" ? era.techStoryId : era.techStoryEn;
  const enrichedStory =
    article?.title && article.extract
      ? lang === "id"
        ? `${eraStory} Sorotan arsip sekitar ${year}: ${article.title} — ${article.extract}`
        : `${eraStory} Archive spotlight around ${year}: ${article.title} — ${article.extract}`
      : eraStory;

  const result: TechContext = {
    headline: lang === "id" ? era.headlineId : era.headlineEn,
    story: enrichedStory,
    imageUrl,
    caption:
      lang === "id"
        ? `Arsip teknologi: ${captionTarget} (${era.labelId})`
        : `Tech archive: ${captionTarget} (${era.labelEn})`,
    specs: era.specs,
  };

  techCache.set(key, result);
  return result;
}

export async function fetchDynamicTracksByYear(year: number, lang: Lang): Promise<DynamicTrack[]> {
  const key = `${year}:${lang}`;
  const cached = trackCache.get(key);
  if (cached) return cached;

  const era = getEraProfile(year);
  const urls = [
    `https://itunes.apple.com/search?term=${encodeURIComponent(`${year} ${era.musicGenreTag}`)}&entity=song&limit=50`,
    `https://itunes.apple.com/search?term=${encodeURIComponent(era.musicQuery)}&entity=song&limit=100`,
  ];

  const responses = await Promise.allSettled(
    urls.map(async (u) => {
      const r = await fetch(u);
      return r.ok ? r.json() : { results: [] };
    }),
  );

  const rawItems: any[] = [];
  for (const res of responses) {
    if (res.status === "fulfilled" && Array.isArray(res.value?.results)) {
      rawItems.push(...res.value.results);
    }
  }

  const seen = new Set<string>();
  const candidates: Array<{ track: DynamicTrack; gap: number; inEra: boolean }> = [];

  for (const item of rawItems) {
    const title = (item.trackName || "").trim();
    const artist = (item.artistName || "").trim();
    if (!title || !artist) continue;

    const dedupeKey = `${title.toLowerCase().replace(/\s*\(.*?\)\s*/g, "")}::${artist.toLowerCase()}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const parsedYear = item.releaseDate ? new Date(item.releaseDate).getUTCFullYear() : NaN;
    const releaseYear = Number.isFinite(parsedYear) ? parsedYear : null;
    const gap = releaseYear !== null ? Math.abs(releaseYear - year) : 99;
    const inEra = releaseYear !== null && releaseYear >= era.start && releaseYear <= era.end;

    const noteId =
      releaseYear === year
        ? `Rilis tepat pada tahun ${year}`
        : releaseYear !== null
          ? `Rilis ${releaseYear} · Koleksi era ${era.labelId}`
          : `Pilihan katalog era ${era.labelId}`;
    const noteEn =
      releaseYear === year
        ? `Released in ${year}`
        : releaseYear !== null
          ? `Released ${releaseYear} · ${era.labelEn} catalog`
          : `${era.labelEn} catalog pick`;

    candidates.push({
      gap,
      inEra,
      track: {
        title,
        artist,
        releaseYear,
        cover: (item.artworkUrl100 || "").replace("100x100bb", "200x200bb"),
        previewUrl: item.previewUrl || "",
        noteId,
        noteEn,
      },
    });
  }

  candidates.sort((a, b) => {
    if (a.inEra !== b.inEra) return a.inEra ? -1 : 1;
    if (a.gap !== b.gap) return a.gap - b.gap;
    return Number(Boolean(b.track.previewUrl)) - Number(Boolean(a.track.previewUrl));
  });

  const picked = candidates.slice(0, 5).map((c) => c.track);
  trackCache.set(key, picked);
  return picked;
}
