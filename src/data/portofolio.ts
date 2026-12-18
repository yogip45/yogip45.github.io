export const experiences = [
  {
    role: "Web Developer",
    period: "Jan 2025 - Present",
    isCurrent: true,
    company: "PT Indo Techno Medic",
    description:
      "Working on Technomedic SIMRS, a web-based Hospital Management System. My work includes developing new features, maintaining existing modules, managing multi-user access, improving PostgreSQL queries, integrating external APIs, and fixing issues found in production. I also help with on-site implementations, system configuration, user training, and technical support at partner hospitals.",
  },
  {
    role: "Cyber Security Engineer (Trainee)",
    period: "Feb - Jun 2024",
    isCurrent: false,
    company: "PT Gama Multi Usaha Mandiri",
    description:
      "Joined the Kampus Merdeka Cyber Security Blue Team program, where I learned and worked on security monitoring, vulnerability assessment, incident analysis, and defensive security practices.",
  },
  {
    role: "Web Developer (Intern)",
    period: "Aug - Dec 2023",
    isCurrent: false,
    company: "Dinas Komunikasi dan Informatika Kabupaten Kebumen",
    description:
      "Developed a Waste Bank Management System using CodeIgniter 3 and MySQL. The application helps manage waste collection records, transactions, and administrative reports.",
  },
];

export const educations = [
  {
    institution: "Politeknik Negeri Cilacap",
    degree: "Diploma III in Informatics Engineering - Cum Laude",
    period: "2021 - 2024",
    badge: "GPA 3.75 / 4.00",
    description:
      "Studied software development, database management, and information technology. I was also involved in the Programmer and English Clubs, and received Bronze and Silver Certificates in the Cisco NetAcad Riders competitions in 2023 and 2024.",
  },
  {
    institution: "SMK Negeri 1 Gombong",
    degree: "Computer and Network Engineering (TKJ)",
    period: "2018 - 2021",
    badge: null,
    description:
      "Learned the basics of computer networking, network administration, server configuration, and hardware troubleshooting, with practical work in setting up and maintaining network infrastructure.",
  },
];

export const services = [
  {
    icon: "fa-solid fa-code",
    title: "Web Development",
    description:
      "Developing and maintaining web applications for hospital operations, including SIMRS modules and patient-facing portals.",
    delay: 0,
  },
  {
    icon: "fa-solid fa-diagram-project",
    title: "API Integration",
    description:
      "Working on application workflows, multi-user access, and REST API integrations to connect different parts of a system.",
    delay: 80,
  },
  {
    icon: "fa-solid fa-database",
    title: "Database Management",
    description:
      "Writing and improving queries, working with relational databases, and troubleshooting database-related issues across PostgreSQL, MySQL, and SQL Server.",
    delay: 160,
  },
  {
    icon: "fa-solid fa-server",
    title: "Deployment & System Setup",
    description:
      "Working with Linux servers and helping configure and deploy applications in hospital environments.",
    delay: 80,
  },
  {
    icon: "fa-solid fa-chalkboard-user",
    title: "User Training & Technical Support",
    description:
      "Helping hospital staff get familiar with new systems, answering technical questions, and providing support during implementation.",
    delay: 160,
  },
];

export const showcaseItems = [
  {
    image: "/assets/img/gallery/simrs.png",
    alt: "Hospital Management System / SIMRS",
    type: "Project" as const,
    title: "Hospital Management System / SIMRS",
    description:
      "Working on SIMRS modules used for clinical and administrative activities at Technomedic.",
    delay: 0,
  },
  {
    image: "/assets/img/gallery/cikrak.png",
    alt: "Waste Bank Management",
    type: "Project" as const,
    title: "Waste Bank Management",
    description:
      "A web application built with CodeIgniter 3 during my internship at Diskominfo Kebumen.",
    delay: 80,
  },
  {
    image: "/assets/img/gallery/bronze_cert.png",
    alt: "Cisco Bronze Certificate",
    type: "Achievement" as const,
    title: "Cisco NetAcad Riders",
    description: "Bronze Certificate — 2023",
    delay: 160,
  },
  {
    image: "/assets/img/gallery/silver_cert.png",
    alt: "Cisco Silver Certificate",
    type: "Achievement" as const,
    title: "Cisco NetAcad Riders",
    description: "Silver Certificate — 2024",
    delay: 0,
  },
  {
    image: "/assets/img/gallery/mtcna.png",
    alt: "MikroTik MTCNA",
    type: "Credential" as const,
    title: "MTCNA Certified",
    description: "MikroTik Certified Network Associate",
    delay: 80,
  },
  {
    image: "/assets/img/gallery/jwd.png",
    alt: "Junior Web Developer BNSP",
    type: "Credential" as const,
    title: "Junior Web Developer",
    description: "BNSP Certification — Digital Talent Scholarship",
    delay: 160,
  },
];

export const techStack = [
  { name: "PHP", icon: "devicon-php-plain colored" },
  { name: "CodeIgniter", icon: "devicon-codeigniter-plain colored" },
  { name: "PostgreSQL", icon: "devicon-postgresql-plain colored" },
  { name: "MySQL", icon: "devicon-mysql-plain colored" },
  { name: "SQL Server", icon: "devicon-microsoftsqlserver-plain colored" },
  { name: "Bootstrap", icon: "devicon-bootstrap-plain colored" },
  { name: "jQuery", icon: "devicon-jquery-plain colored" },
  { name: "Ubuntu", icon: "devicon-ubuntu-plain colored" },
  { name: "CentOS", icon: "devicon-centos-plain colored" },
  { name: "Nginx", icon: "devicon-nginx-plain colored" },
  { name: "Docker", icon: "devicon-docker-plain colored" },
  { name: "Bash", icon: "devicon-bash-plain text-brown-dark" },
];

export const hobbies = [
  {
    icon: "fa-solid fa-headphones-simple",
    title: "Personal Audio & Music",
    description:
      "Listening to alternative rock, metal, and J-Pop, usually with my IEMs on. I also keep track of what I listen to on Last.fm.",
    delay: 0,
  },
  {
    icon: "fa-solid fa-server",
    title: "Home Lab & Self-Hosting",
    description:
      "Experimenting with mini PCs, Docker, private mesh networks, and local DNS. Mostly a way to learn by setting things up myself.",
    delay: 80,
  },
  {
    icon: "fa-solid fa-book-open",
    title: "Books & Manga",
    description:
      "Reading mystery fiction, classic literature, and manga whenever I get some quiet time.",
    delay: 160,
  },
  {
    icon: "fa-solid fa-film",
    title: "Anime & Tech Essays",
    description:
      "Watching anime, listening to soundtracks, and occasionally getting lost in videos about technology and infrastructure.",
    delay: 240,
  },
];
