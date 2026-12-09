// Content transcribed from the supplied prototype; pending official PDF verification.
import { Fragment } from 'react';
import { ChevronDown, Layers, Settings, Target, TrendingUp } from 'lucide-react';
import { useCountUp, useInView } from '../../hooks/useInView.js';
import WebsitePhoto from './WebsitePhoto.jsx';
import { Portfolio, Contact } from './Interactive.jsx';
import Solutions from './Solutions.jsx';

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
          <span className="cmp-glance-label">{text.establishedLabel}</span>
          <p>{text.establishedNote}</p>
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
  );
}

export default function Sections({ onSectionNavigation, text, photos }) {
  const heroLines = text.heroTitle
    .replace(/^([^\r\n]+?)[ \t]+(and)\r?\n([^\r\n]+)$/i, '$1\n$2\n$3')
    .split(/\r?\n/);
  const heroDescription = text.heroDescription.replace(/\b(solutions)\s*[-–—]\s*(from)\b/i, '$1 $2');

  return <main id="main"><div className="hero-intro"><section className="hero" id="home">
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
<section className="section" id="about">
  <div className="wrap split">
    <div>
      <div className="eyebrow">{text.aboutEyebrow}</div>
      <h2 className="editable-lines">{text.aboutTitle}</h2>
      <p className="lead">{text.aboutIntro.replaceAll('{year}', text.establishedYear)}</p>
      <p className="lead">{text.aboutDetails}</p>
      <CompanyFacts text={text} />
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
<Portfolio text={text} photos={photos} />
</div>

<Contact contact={text} /></main>; }
