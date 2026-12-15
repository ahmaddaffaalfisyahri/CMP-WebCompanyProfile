import cmpLogo from '../assets/CMP_Logo_Transparant.png';

const defaultClients = [
  { id: 'adaro', name: 'Adaro Indonesia' },
  { id: 'amman', name: 'Amman Mineral Internasional' },
  { id: 'akr', name: 'AKR Corporindo' },
  { id: 'xlsmart', name: 'XLSMART' },
  { id: 'apical', name: 'Apical · PT Sari Dumai Oleo' },
  { id: 'gree', name: 'Gree Energy' },
];

export const clientPlacements = {
  afterAbout: 'Setelah About Us',
  afterServices: 'Setelah Services',
  afterPortfolio: 'Setelah Portfolio',
};
export const maxClientLogos = 24;

export function originalClientLogo(id) {
  return defaultClients.some(client => client.id === id) ? `/cmp/clients/${id}.png` : undefined;
}

export function getClientSettings(appearance) {
  return appearance.clients ?? {
    enabled: true,
    placement: 'afterPortfolio',
    items: defaultClients.map(client => ({
      ...client,
      name: appearance.text?.[`client_${client.id}_name`] ?? client.name,
    })),
  };
}

export const missions = [
  ['Integrated Solutions', 'Provide efficient electromechanical solutions through modern technology and best engineering design practices.'],
  ['Professional Services', 'Deliver quality M&E engineering, project management, services and maintenance.'],
  ['Customer Value', 'Enhance productivity and add value through innovative, results-oriented approaches.'],
  ['Project Success', 'Support industrial projects through quality and customer satisfaction.'],
];

export const services = [
  { id: 'design', title: 'Mechanical & Electrical Design', image: '/cmp/1226.jpg', description: 'We design mechanical and electrical systems to project requirements, with safety, installation, and efficient operation in mind.' },
  { id: 'procurement', title: 'Procurement', image: '/cmp/1106.jpg', description: 'We source materials and equipment to project specifications and coordinate delivery with the installation schedule.' },
  { id: 'manufacture', title: 'Manufacture', image: '/cmp/951.jpg', description: 'We fabricate electrical panels and components to engineering specifications, with quality checks throughout assembly.' },
  { id: 'erection', title: 'Project Erection', image: '/cmp/942.jpg', description: 'We install and commission systems on site, verifying that they work together safely and are ready for operation.' },
  { id: 'software', title: 'Software Development', image: '/cmp/975.jpg', description: 'We develop industrial control and monitoring software that helps operators see system status and manage daily operations.' },
  { id: 'troubleshooting', title: 'Troubleshooting', image: '/cmp/1012.jpg', description: 'We diagnose mechanical, electrical, and control faults and carry out repairs to restore operation and limit downtime.' },
];

const field = (name, label, value, options = {}) => ({ name, label, value, maxLength: options.rows ? 800 : 120, ...options });
const photo = (slot, label, original, desktop, mobile = desktop) => ({ slot, label, original, cropFrames: { desktop, mobile } });

export const websiteSections = [
  { id: 'home', label: 'Beranda', groups: [{ fields: [
    field('heroEyebrow', 'Nama perusahaan di beranda', 'PT Cipta Maju Persada'),
    field('heroTitle', 'Judul utama (maksimal 3 baris)', 'Engineering\nfor Better\nPerformance.', { rows: 3, maxLength: 120 }),
    field('heroDescription', 'Deskripsi utama', 'Integrated Mechanical, Electrical & Automation solutions from planning and engineering to installation, commissioning and maintenance.', { rows: 3, maxLength: 450 }),
    field('heroAction', 'Teks tombol layanan', 'Explore Our Services'),
    field('heroPhotoAlt', 'Deskripsi foto utama', 'CMP technicians inspecting an industrial electrical panel'),
  ], photos: [photo('heroMain', 'Foto utama', '/cmp/hero-engineering.png', 10 / 7, 3 / 2)] }] },
  { id: 'about', label: 'Tentang CMP', groups: [{ fields: [
    field('aboutEyebrow', 'Label bagian', 'About us'),
    field('aboutTitle', 'Judul', 'More Than Engineering.\nA Partner in Progress.', { rows: 2 }),
    field('aboutIntro', 'Paragraf pertama', 'Since its inception in {year}, CMP has played an active role in the development, engineering and implementation of Mechanical, Electrical and Automation systems. We deliver professional, effective and value-added services tailored to each project.', { rows: 4, hint: '{year} mengikuti nilai Tahun berdiri.' }),
    field('aboutDetails', 'Paragraf kedua', 'We bring these disciplines together from design and procurement through installation and commissioning. We work with clients to account for site conditions and operating requirements, and provide maintenance support once systems are in service.', { rows: 4 }),
    field('aboutPhotoAlt', 'Deskripsi foto tim', 'CMP team at a project site'),
  ], photos: [photo('aboutTeam', 'Foto tim CMP', '/cmp/1127.jpg', 16 / 11, 15 / 11)] }, { title: 'Ringkasan perusahaan', fields: [
    field('establishedYear', 'Tahun berdiri', 2020, { type: 'number', min: 1800, max: new Date().getFullYear() }),
    field('establishedLabel', 'Judul tahun berdiri', 'Established'),
    field('establishedNote', 'Keterangan tahun berdiri', 'Our beginning'),
    field('disciplineCount', 'Jumlah disiplin inti', 3, { type: 'number', min: 1, max: 99 }),
    field('disciplineLabel', 'Judul disiplin inti', 'Core Disciplines'),
    field('disciplineNote', 'Keterangan disiplin inti', 'Mechanical · Electrical · Automation'),
    field('projectSolutions', 'Nilai Project Solutions', 'End-to-End', { maxLength: 36 }),
    field('projectSolutionsLabel', 'Judul solusi proyek', 'Project Solutions'),
    field('projectSolutionsNote', 'Keterangan solusi proyek', 'Design to maintenance'),
  ] }] },
  { id: 'direction', label: 'Visi & Misi', groups: [{ fields: [
    field('directionEyebrow', 'Label bagian', 'Our direction'),
    field('directionTitle', 'Judul bagian', 'Vision &\nMission', { rows: 2 }),
    field('visionTitle', 'Judul visi', 'Our Vision'),
    field('visionDescription', 'Isi visi', 'To be a trusted Mechanical & Electrical company in Indonesia, delivering innovative, efficient and high-value electromechanical solutions and growing alongside our customers across industrial sectors.', { rows: 4 }),
  ], photos: [photo('vision', 'Foto latar visi dan misi', '/cmp/vision-conveyor.webp', 16 / 10, 4 / 3)] }, ...missions.map(([title, description], index) => ({
    title: `Misi ${index + 1}`,
    fields: [field(`mission${index + 1}Title`, 'Judul', title), field(`mission${index + 1}Description`, 'Isi misi', description, { rows: 3 })],
  }))] },
  { id: 'services', label: 'Layanan', groups: [{ fields: [
    field('servicesEyebrow', 'Label bagian', 'Turn-Key Solutions'),
    field('servicesTitle', 'Judul layanan', 'INTERACTIVE PROCESS'),
    field('servicesDescription', 'Pengantar layanan', 'A step-by-step service flow that integrates engineering, procurement, fabrication, installation, system development, and ongoing support.', { rows: 3 }),
  ] }, ...services.map(({ id, title, description, image }, index) => ({
    title: `Tahap ${index + 1}`,
    fields: [field(`service_${id}_title`, 'Nama layanan', title), field(`service_${id}_description`, 'Deskripsi layanan', description, { rows: 3 })],
    photos: [photo(`service_${id}`, `Foto tahap ${index + 1}`, image, 16 / 9, 4 / 3)],
  }))] },
  { id: 'portfolio', label: 'Portofolio', groups: [{ fields: [
    field('portfolioEyebrow', 'Label bagian', 'Our work'),
    field('portfolioTitle', 'Judul portofolio', 'Proven Solutions.\nReal Projects.', { rows: 2 }),
    field('portfolioDescription', 'Pengantar portofolio', 'Explore selected mechanical, electrical, automation and network projects.', { rows: 3 }),
    field('projectScopeLabel', 'Judul lingkup pekerjaan', 'Scope of work'),
  ] }] },
  { id: 'clients', label: 'Our Clients', groups: [{ fields: [
    field('clientsTitle', 'Judul bagian', 'Our Clients'),
    field('clientsDescription', 'Deskripsi singkat', 'We support clients across industries with mechanical, electrical, and automation solutions.', { maxLength: 160, rows: 2 }),
  ] }] },
  { id: 'contact', label: 'Kontak', groups: [{ fields: [
    field('contactEyebrow', 'Label bagian', 'Contact us'),
    field('contactTitle', 'Judul kontak', 'Let’s Build\nWhat’s Next.', { rows: 2 }),
    field('contactDescription', 'Pengantar kontak', 'Get in touch with CMP for your next engineering project.', { rows: 3 }),
    field('officeLabel', 'Label alamat', 'Office'),
    field('address', 'Alamat kantor', 'Komplek Grogol Permai Blok D4/D5, Jl. Dr. Latumenten, Grogol Petamburan, Jelambar.', { rows: 2, maxLength: 400 }),
    field('phoneLabel', 'Label telepon', 'Phone'),
    field('phone', 'Telepon kantor', '+62 21-540-1398', { type: 'tel', maxLength: 48 }),
    field('emailLabel', 'Label email', 'Email'),
    field('email', 'Email resmi', 'info@ciptamajupersada.com', { type: 'email', maxLength: 254 }),
    field('mapsLabel', 'Teks tombol peta', 'Open in Google Maps'),
    field('mapsUrl', 'Link Google Maps', 'https://maps.app.goo.gl/eYFtcd3PDqLzWXcK6', { type: 'url', maxLength: 2048 }),
  ] }, { title: 'Formulir kontak', fields: [
    field('contactFormTitle', 'Judul formulir', 'Send Us a Message.'),
    field('contactNameLabel', 'Label nama', 'Your name'),
    field('contactEmailLabel', 'Label email formulir', 'Email address'),
    field('contactMessageLabel', 'Label pesan', 'Your message'),
    field('contactSubmitLabel', 'Tombol kirim', 'Send Message'),
  ] }] },
  { id: 'navigation', label: 'Logo & Navigasi', groups: [{ fields: [
    field('navHome', 'Label Beranda', 'Home'),
    field('navAbout', 'Label Tentang CMP', 'About Us'),
    field('navServices', 'Label Layanan', 'Services'),
    field('navProjects', 'Label Portofolio', 'Portfolio'),
    field('navContact', 'Label Kontak', 'Contact Us'),
    field('logoAlt', 'Deskripsi logo', 'CMP Cipta Maju Persada'),
  ], photos: [{ slot: 'logo', label: 'Logo header dan footer', original: cmpLogo }] }, { title: 'Footer', fields: [
    field('footerName', 'Nama perusahaan', 'PT Cipta Maju Persada'),
    field('footerDescription', 'Deskripsi perusahaan', 'Mechanical, Electrical & Automation.'),
    field('footerExplore', 'Judul tautan navigasi', 'Explore CMP'),
    field('footerDirection', 'Label Visi & Misi', 'Vision & Mission'),
    field('footerServices', 'Label Solusi', 'Turn-Key Solutions'),
    field('footerProjects', 'Label Karya', 'Our Work'),
    field('footerContact', 'Judul tautan kontak', 'Contact'),
    field('footerCallToAction', 'Label ajakan kontak', 'Discuss your next project'),
    field('footerSlogan', 'Slogan', 'Engineering for Better Performance.'),
  ] }] },
];

const groups = websiteSections.flatMap(section => section.groups);
export const defaultWebsiteText = Object.fromEntries(groups.flatMap(group => group.fields.map(({ name, value }) => [name, value])));
export const originalSectionPhotos = Object.fromEntries(groups.flatMap(group => (group.photos || []).map(({ slot, original }) => [slot, original])));
