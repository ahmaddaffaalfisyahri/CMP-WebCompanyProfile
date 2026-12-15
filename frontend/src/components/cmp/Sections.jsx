// Content transcribed from the supplied prototype; pending official PDF verification.
import { Fragment } from 'react';
import { ChevronDown, Layers, Settings, Target, TrendingUp } from 'lucide-react';
import { useCountUp, useInView } from '../../hooks/useInView.js';
import usePublicProjects from '../../hooks/usePublicProjects.js';
import WebsitePhoto from './WebsitePhoto.jsx';
import { Portfolio, Contact } from './Interactive.jsx';
import Solutions from './Solutions.jsx';
import ClientLogos from './ClientLogos.jsx';

const missionIcons = [Layers, Settings, TrendingUp, Target];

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

function StatisticsBar({ text, projectCount }) {
  const [facts, isVisible] = useInView(0.15);
  const animate = typeof IntersectionObserver !== 'undefined' && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const completed = useCountUp(projectCount, 900, animate && isVisible);
  const established = useCountUp(text.establishedYear, 1000, animate && isVisible);
  const disciplines = useCountUp(text.disciplineCount, 800, animate && isVisible);

  return (
    <section className="cmp-statistics" ref={facts} data-statistics-visible={animate && isVisible} aria-label="Company statistics">
      <div className="wrap">
        <ul className="cmp-glance-list" role="list" aria-label="Company facts">
          <li>
            <strong className="cmp-glance-value">
              <span className="sr-only">{projectCount > 0 ? `${projectCount}+` : projectCount}</span>
              <span aria-hidden="true">{animate ? completed : projectCount}{projectCount > 0 ? '+' : ''}</span>
            </strong>
            <span className="cmp-glance-label">Projects Completed</span>
          </li>
          <li>
            <strong className="cmp-glance-value">
              <span className="sr-only">{text.establishedYear}</span>
              <span aria-hidden="true">{animate ? established : text.establishedYear}</span>
            </strong>
            <span className="cmp-glance-label">{text.establishedLabel}</span>
          </li>
          <li>
            <strong className="cmp-glance-value">
              <span className="sr-only">{String(text.disciplineCount).padStart(2, '0')}</span>
              <span aria-hidden="true">{String(animate ? disciplines : text.disciplineCount).padStart(2, '0')}</span>
            </strong>
            <span className="cmp-glance-label">{text.disciplineLabel}</span>
            <p>{text.disciplineNote}</p>
          </li>
          <li>
            <strong className="cmp-glance-value">{text.projectSolutions}</strong>
            <span className="cmp-glance-label">{text.projectSolutionsLabel}</span>
            <p>{text.projectSolutionsNote}</p>
          </li>
        </ul>
      </div>
    </section>
  );
}

export default function Sections({ onSectionNavigation, text, photos, clients, showStatistics }) {
  const projects = usePublicProjects(photos);
  const clientStrip = clients && <ClientLogos title={text.clientsTitle} description={text.clientsDescription} items={clients.items} photos={photos} />;
  const heroLines = text.heroTitle
    .replace(/^([^\r\n]+?)[ \t]+(and)\r?\n([^\r\n]+)$/i, '$1\n$2\n$3')
    .split(/\r?\n/);
  const heroDescription = text.heroDescription.replace(/\b(solutions)\s*[-–—]\s*(from)\b/i, '$1 $2');

  return <main id="main" tabIndex={-1}><div className="hero-intro"><section className="hero" id="home">
    <div className="hero-photo">
      <WebsitePhoto slot="heroMain" photos={photos} alt={text.heroPhotoAlt} fetchPriority="high" />
    </div>
    <div className="wrap">
      <div className="hero-copy">
        <div className="eyebrow">{text.heroEyebrow}</div>
        <h1>{heroLines.map((line, index) => <Fragment key={index}>{index > 0 && <br />}{line}</Fragment>)}</h1>
        <p>{heroDescription}</p>
        <a className="btn hero-cta" href="#solutions">{text.heroAction}</a>
      </div>
    </div>
    <a className="hero-scroll" href="#about" aria-label="Scroll to About Us" onClick={onSectionNavigation}>
      <span>SCROLL</span>
      <ChevronDown size={24} strokeWidth={3} aria-hidden="true" />
    </a>
  </section>
{showStatistics && <StatisticsBar text={text} projectCount={projects.length} />}
<section className="section" id="about">
  <div className="wrap split">
    <div>
      <div className="eyebrow">{text.aboutEyebrow}</div>
      <h2 className="editable-lines">{text.aboutTitle}</h2>
      <p className="lead">{text.aboutIntro.replaceAll('{year}', text.establishedYear)}</p>
      <p className="lead">{text.aboutDetails}</p>
    </div>
    <div className="about-img">
      <div className="about-img-inner">
        <WebsitePhoto slot="aboutTeam" photos={photos} alt={text.aboutPhotoAlt} />
      </div>
    </div>
  </div>
</section>
</div>
<div className="section-flow">
{clients?.placement === 'afterAbout' && clientStrip}
<section className="section" id="direction">
  <div className="direction-photo" aria-hidden="true">
    <WebsitePhoto slot="vision" photos={photos} alt="" loading="lazy" decoding="async" />
  </div>
  <div className="wrap split">
    <div className="sectionhead direction-intro">
      <div>
        <div className="eyebrow">{text.directionEyebrow}</div>
        <h2 className="editable-lines">{text.directionTitle}</h2>
      </div>
    </div>
    <div className="direction">
      <article className="vision">
        <h3>{text.visionTitle}</h3>
        <p>{text.visionDescription}</p>
      </article>
      <ol className="missions" aria-label="Our missions">
        {missionIcons.map((icon, index) => {
          const key = `mission${index + 1}`;
          return <MissionRow key={key} icon={icon} number={String(index + 1).padStart(2, '0')} title={text[key + 'Title']} description={text[key + 'Description']} />;
        })}
      </ol>
    </div>
  </div>
</section>
<Solutions text={text} photos={photos} />
{clients?.placement === 'afterServices' && clientStrip}
<Portfolio text={text} projects={projects} />
</div>

{clients?.placement === 'afterPortfolio' && clientStrip}
<Contact contact={text} /></main>; }
