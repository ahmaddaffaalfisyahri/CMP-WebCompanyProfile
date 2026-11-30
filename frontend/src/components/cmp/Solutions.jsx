import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Factory, FileText, HardHat, LaptopMinimal, Package, Wrench } from 'lucide-react';
import { useInView } from '../../hooks/useInView.js';
import { prefersReducedMotion } from '../../utils/scroll.js';
import './solutions.css';

const services = [
  {
    id: 'design',
    icon: FileText,
    title: 'Mechanical & Electrical Design',
    image: '/cmp/1226.jpg',
    alt: 'Industrial storage tanks from the Tank Monitoring & Management System project',
    description: 'We design mechanical and electrical systems to project requirements, with safety, installation, and efficient operation in mind.',
  },
  {
    id: 'procurement',
    icon: Package,
    title: 'Procurement',
    image: '/cmp/1106.jpg',
    alt: 'Industrial electrical panel cabinets from the Biogas Electrical & Automation project',
    description: 'We source materials and equipment to project specifications and coordinate delivery with the installation schedule.',
  },
  {
    id: 'manufacture',
    icon: Factory,
    title: 'Manufacture',
    image: '/cmp/951.jpg',
    alt: 'Fabrication work at the warehouse engineering and construction project',
    description: 'We fabricate electrical panels and components to engineering specifications, with quality checks throughout assembly.',
  },
  {
    id: 'erection',
    icon: HardHat,
    title: 'Project Erection',
    image: '/cmp/942.jpg',
    alt: 'A technician working on installed piping at the warehouse project',
    description: 'We install and commission systems on site, verifying that they work together safely and are ready for operation.',
  },
  {
    id: 'software',
    icon: LaptopMinimal,
    title: 'Software Development',
    image: '/cmp/975.jpg',
    alt: 'A technician working at a tank monitoring control panel',
    description: 'We develop industrial control and monitoring software that helps operators see system status and manage daily operations.',
  },
  {
    id: 'troubleshooting',
    icon: Wrench,
    title: 'Troubleshooting',
    image: '/cmp/1012.jpg',
    alt: 'Technicians inspecting an electrical cabinet during an assessment and repair project',
    description: 'We diagnose mechanical, electrical, and control faults and carry out repairs to restore operation and limit downtime.',
  },
];

export default function Solutions() {
  const [{ activeStep, previousPhoto }, setSelection] = useState({ activeStep: 0, previousPhoto: null });
  const [sectionContent, sectionVisible] = useInView(0, '24px 0px');
  const [tabList, tabsVisible] = useInView();
  const previousButton = useRef(null);
  const nextButton = useRef(null);
  const lastStep = services.length - 1;
  const entrance = typeof IntersectionObserver === 'undefined' ? undefined : sectionVisible ? 'shown' : 'pending';

  useEffect(() => {
    const list = tabList.current;

    function revealTab(behavior) {
      const tab = list.querySelector('[aria-selected="true"]');
      const visible = list.getBoundingClientRect();
      const bounds = tab.getBoundingClientRect();
      const offset = bounds.left < visible.left
        ? bounds.left - visible.left
        : Math.max(0, bounds.right - visible.right);

      list.scrollBy({ left: offset, behavior: offset ? behavior : 'instant' });
    }

    revealTab(prefersReducedMotion() ? 'instant' : 'smooth');
    const handleResize = () => revealTab('instant');
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [activeStep, tabList]);

  function selectStep(target) {
    setSelection(current => current.activeStep === target
      ? current
      : { activeStep: target, previousPhoto: current.activeStep });
  }

  function handleTabKey(event) {
    let target;
    switch (event.key) {
      case 'ArrowLeft': target = Math.max(0, activeStep - 1); break;
      case 'ArrowRight': target = Math.min(lastStep, activeStep + 1); break;
      case 'Home': target = 0; break;
      case 'End': target = lastStep; break;
      default: return;
    }

    event.preventDefault();
    tabList.current.querySelectorAll('[role="tab"]')[target].focus({ preventScroll: true });
    selectStep(target);
  }

  function navigateStep(offset) {
    const target = activeStep + offset;
    if (target < 0 || target > lastStep) return;

    // Keep keyboard focus in the controls when the focused button becomes disabled.
    const currentButton = offset < 0 ? previousButton : nextButton;
    if (document.activeElement === currentButton.current) {
      if (target === 0) nextButton.current.focus({ preventScroll: true });
      if (target === lastStep) previousButton.current.focus({ preventScroll: true });
    }
    selectStep(target);
  }

  return (
    <section className="section" id="solutions" aria-labelledby="solutions-heading" data-service-entrance={entrance}>
      <div className="wrap" ref={sectionContent}>
        <div className="sectionhead">
          <div className="eyebrow">Turn-Key Solutions</div>
          <h2 id="solutions-heading">INTERACTIVE PROCESS</h2>
          <p className="lead">A step-by-step service flow that integrates engineering, procurement, fabrication, installation, system development, and ongoing support.</p>
        </div>

        <div
          className="service-tabs"
          role="tablist"
          aria-label="Project delivery stages"
          ref={tabList}
          data-visible={tabsVisible}
          onKeyDown={handleTabKey}
        >
          {services.map(({ id, title, icon: Icon }, index) => (
            <div className="service-tab-item" role="presentation" key={id} style={{ '--service-step-index': index }}>
              <button
                className="service-tab"
                type="button"
                role="tab"
                id={`service-tab-${id}`}
                aria-controls={`service-panel-${id}`}
                aria-selected={index === activeStep}
                tabIndex={index === activeStep ? 0 : -1}
                onClick={() => selectStep(index)}
              >
                <span className="service-icon" aria-hidden="true"><Icon /></span>
                <span className="service-tab-title">{title}</span>
              </button>
              {index < lastStep && (
                <span className="service-separator" aria-hidden="true"><ChevronRight /></span>
              )}
            </div>
          ))}
        </div>

        <div className="service-stage" data-switching={previousPhoto !== null}>
          <button
            className="service-arrow service-previous"
            type="button"
            aria-label="Previous stage"
            ref={previousButton}
            disabled={activeStep === 0}
            onClick={() => navigateStep(-1)}
          >
            <ChevronLeft aria-hidden="true" />
          </button>

          {services.map(({ id, title, description, image, alt }, index) => (
            <div
              className="service-panel"
              role="tabpanel"
              id={`service-panel-${id}`}
              key={id}
              aria-labelledby={`service-tab-${id}`}
              aria-hidden={index !== activeStep}
              tabIndex={index === activeStep ? 0 : -1}
              data-photo-layer={index === activeStep ? 'active' : index === previousPhoto ? 'previous' : undefined}
            >
              <div className="service-photo">
                <img src={image} alt={alt} loading="lazy" decoding="async" />
              </div>
              <div className="service-panel-copy">
                <h3>{title}</h3>
                <p>{description}</p>
              </div>
            </div>
          ))}

          <button
            className="service-arrow service-next"
            type="button"
            aria-label="Next stage"
            ref={nextButton}
            disabled={activeStep === lastStep}
            onClick={() => navigateStep(1)}
          >
            <ChevronRight aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
