// Content transcribed from the supplied prototype; pending official PDF verification.
import { Fragment, useEffect, useState } from 'react';
import { ChevronDown, Layers, Settings, Target, TrendingUp } from 'lucide-react';
import { useCountUp, useInView } from '../../hooks/useInView.js';
import { imageUrl } from '../../utils/api.js';
import { defaultWebsiteText, originalSectionPhotos, readAppearance, readLegacyContact } from '../../utils/websiteSettings.js';
import { Portfolio, Contact } from './Interactive.jsx';
import Solutions from './Solutions.jsx';

const missions = [
  {
    number: '01',
    icon: Layers,
    title: 'Integrated Solutions',
    description: 'Provide efficient electromechanical solutions through modern technology and best engineering design practices.',
  },
  {
    number: '02',
    icon: Settings,
    title: 'Professional Services',
    description: 'Deliver quality M&E engineering, project management, services and maintenance.',
  },
  {
    number: '03',
    icon: TrendingUp,
    title: 'Customer Value',
    description: 'Enhance productivity and add value through innovative, results-oriented approaches.',
  },
  {
    number: '04',
    icon: Target,
    title: 'Project Success',
    description: 'Support industrial projects through quality and customer satisfaction.',
  },
];

function MissionRow({ number, title, description, icon: Icon }) {
  return (
    <li className="mission">
      <span className="mission-number" aria-hidden="true">{number}</span>
      <Icon className="mission-icon" aria-hidden="true" />
      <div className="mission-copy">
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
    </li>
  );
}

function SitePhoto({ slot, photos, ...attributes }) {
  const original = originalSectionPhotos[slot];
  return <img
    {...attributes}
    src={imageUrl(photos[slot] || original)}
    onError={event => {
      if (event.currentTarget.getAttribute('src') !== original) event.currentTarget.src = original;
    }}
  />;
}

function CompanyFacts({ text }) {
  const [facts, isVisible] = useInView(0.15, '0px 0px -64px 0px');
  const animate = typeof IntersectionObserver !== 'undefined' && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const established = useCountUp(text.establishedYear, 1800, animate && isVisible);
  const disciplines = useCountUp(text.disciplineCount, 1400, animate && isVisible);

  return (
    <div className="cmp-glance" ref={facts}>
      <ul className="cmp-glance-list" role="list" aria-label="Company facts">
        <li>
          <strong className="cmp-glance-value">
            <span className="sr-only">{text.establishedYear}</span>
            <span aria-hidden="true">{animate ? established : text.establishedYear}</span>
          </strong>
          <span className="cmp-glance-label">Established</span>
          <p>Our beginning</p>
        </li>
        <li>
          <strong className="cmp-glance-value">
            <span className="sr-only">{String(text.disciplineCount).padStart(2, '0')}</span>
            <span aria-hidden="true">{String(animate ? disciplines : text.disciplineCount).padStart(2, '0')}</span>
          </strong>
          <span className="cmp-glance-label">Core Disciplines</span>
          <p>Mechanical · Electrical · Automation</p>
        </li>
        <li>
          <strong className="cmp-glance-value">{text.projectSolutions}</strong>
          <span className="cmp-glance-label">Project Solutions</span>
          <p>Design to maintenance</p>
        </li>
      </ul>
    </div>
  );
}

export default function Sections({ onSectionNavigation }) {
  const [appearance, setAppearance] = useState({ text: {}, photos: {} });
  const [legacyContact, setLegacyContact] = useState({});

  useEffect(() => {
    const controller = new AbortController();
    readAppearance(controller.signal).then(setAppearance).catch(() => {});
    readLegacyContact(controller.signal).then(setLegacyContact).catch(() => {});
    return () => controller.abort();
  }, []);

  const text = { ...defaultWebsiteText, ...legacyContact, ...appearance.text };
  const { photos } = appearance;
  const heroLines = text.heroTitle
    .replace(/^([^\r\n]+?)[ \t]+(and)\r?\n([^\r\n]+)$/i, '$1\n$2\n$3')
    .split(/\r?\n/);
  const heroDescription = text.heroDescription.replace(/\b(solutions)\s*[-–—]\s*(from)\b/i, '$1 $2');

  return <main id="main"><div className="hero-intro"><section className="hero" id="home">
    <div className="hero-photo">
      <SitePhoto slot="heroMain" photos={photos} alt="CMP technicians inspecting an industrial electrical panel" fetchPriority="high" />
    </div>
    <div className="wrap">
      <div className="hero-copy">
        <div className="eyebrow">PT Cipta Maju Persada</div>
        <h1>{heroLines.map((line, index) => <Fragment key={index}>{index > 0 && <br />}{line}</Fragment>)}</h1>
        <p>{heroDescription}</p>
        <a className="btn hero-cta" href="#solutions">Explore Our Services</a>
      </div>
    </div>
    <a className="hero-scroll" href="#about" aria-label="Scroll to About Us" onClick={onSectionNavigation}>
      <span>SCROLL</span>
      <ChevronDown size={24} strokeWidth={3} aria-hidden="true" />
    </a>
  </section>
<section className="section" id="about">
  <div className="wrap split">
    <div>
      <div className="eyebrow">About us</div>
      <h2>More Than Engineering.<br />A Partner in Progress.</h2>
      <p className="lead">Since its inception in {text.establishedYear}, CMP has played an active role in the development, engineering and implementation of Mechanical, Electrical and Automation systems. We deliver professional, effective and value-added services tailored to each project.</p>
      <p className="lead">We bring these disciplines together from design and procurement through installation and commissioning. We work with clients to account for site conditions and operating requirements, and provide maintenance support once systems are in service.</p>
      <CompanyFacts text={text} />
    </div>
    <div className="about-img">
      <div className="about-img-inner">
        <SitePhoto slot="aboutTeam" photos={photos} alt="CMP team at a project site" />
      </div>
    </div>
  </div>
</section>
</div>
<div className="section-flow">
<section className="section" id="direction">
  <div className="direction-photo" aria-hidden="true">
    <SitePhoto slot="vision" photos={photos} alt="" loading="lazy" decoding="async" />
  </div>
  <div className="wrap split">
    <div className="sectionhead direction-intro">
      <div>
        <div className="eyebrow">Our direction</div>
        <h2>Vision &amp;<br />Mission</h2>
      </div>
    </div>
    <div className="direction">
      <article className="vision">
        <h3>Our Vision</h3>
        <p>To be a trusted Mechanical & Electrical company in Indonesia, delivering innovative, efficient and high-value electromechanical solutions and growing alongside our customers across industrial sectors.</p>
      </article>
      <ol className="missions" aria-label="Our missions">
        {missions.map(mission => <MissionRow key={mission.number} {...mission} />)}
      </ol>
    </div>
  </div>
</section>
<Solutions />
<Portfolio photos={photos} />
</div>

<Contact contact={text} /></main>; }
