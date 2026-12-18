import { Suspense, lazy, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';

const BlackHoleScene = lazy(() => import('./BlackHoleScene.jsx'));

const easeOut = [0.22, 1, 0.36, 1];

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.65, ease: easeOut, delay: i * 0.08 },
  }),
};

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09 } },
};

const RESEARCH = [
  {
    category: 'Quantum Field Theory',
    title: 'Kramers–Wannier Duality as a Quantum Channel',
    body: 'Interpreting Kramers–Wannier duality in the one-dimensional Ising chain as a quantum channel, and its connection to non-invertible symmetries.',
  },
  {
    category: 'Quantum Information',
    title: 'Information Flow in Quantum Teleportation',
    body: 'Quantum teleportation studied through information flow in the Heisenberg picture, with attention to nonlocality.',
  },
  {
    category: 'Gravitation',
    title: 'Radiation from Large-D Black Holes',
    body: 'Radiation from black holes in large dimensions, using the membrane paradigm and Bondi coordinates.',
  },
  {
    category: 'Mathematical Physics',
    title: 'Berry Phase and Its Fiber Bundle Interpretation',
    body: 'Berry phase described with fiber bundles: connections, curvature and holonomy.',
  },
];

const slugify = (title) =>
  title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const BERRY_PDF_URL = `${import.meta.env.BASE_URL}notes/berry-phase-and-fibre-bundles.pdf`;
const QFT_PDF_URL = `${import.meta.env.BASE_URL}notes/from-classical-to-quantum-fields.pdf`;

/* Detail records keyed by the research-card data-project slug.
   Bibliographic fields and the abstract are transcribed from the arXiv
   record (primary source), verified 2026-12-19. Berry Phase fields are
   summarized from the author's PDF/TeX note (user-provided). */
const PROJECT_DETAILS = {
  'kramers-wannier-duality-as-a-quantum-channel': {
    category: 'Quantum Field Theory',
    paperTitle: 'Quantum operations for Kramers-Wannier duality',
    authors: 'Maaz Khan, Syed Anausha Bin Zakir Khan, and Arif Mohd',
    arxiv: '2405.09361',
    submitted: '15 May 2024',
    comments: '7 pages, 1 table, 4 figures',
    subjects: [
      'High Energy Physics - Theory (hep-th)',
      'Strongly Correlated Electrons (cond-mat.str-el)',
      'Quantum Physics (quant-ph)',
    ],
    abstract:
      'We study the Kramers-Wannier duality for the transverse-field Ising lattice on a ring. A careful consideration of the ring boundary conditions shows that the duality has to be implemented with a proper treatment of different charge sectors of both the twisted and untwisted Ising and the dual-Ising Hilbert spaces. We construct a superoperator that explicitly maps the Ising operators to the dual-Ising operators. The superoperator naturally acts on the tensor product of the Ising and the dual-Ising Hilbert space. We then show that the relation between our superoperator and the Kramers-Wannier duality operator that maps the Ising Hilbert space to the dual-Ising Hilbert space is naturally provided by quantum operations and the duality can be understood as a quantum operation that we construct. We provide the operator-sum representation for the Kramers-Wannier quantum operations and reproduce the well-known fusion rules. In addition to providing the quantum information perspective on the Kramers-Wannier duality, our explicit protocol will also be useful in implementing the Kramers-Wannier duality on a quantum computer.',
    points: [
      'Ring boundary conditions require treating the charge sectors of the twisted and untwisted Ising and dual-Ising Hilbert spaces.',
      'A superoperator is constructed that maps Ising operators to dual-Ising operators on the tensor product of the Ising and dual-Ising Hilbert spaces.',
      'The Kramers-Wannier duality operator between the two Hilbert spaces is expressed through quantum operations, with an operator-sum representation.',
      'The well-known fusion rules are reproduced from the quantum-operation formulation.',
      'The explicit protocol is aimed at implementing Kramers-Wannier duality on a quantum computer.',
    ],
    absUrl: 'https://arxiv.org/abs/2405.09361',
    pdfUrl: 'https://arxiv.org/pdf/2405.09361',
    doiUrl: 'https://doi.org/10.48550/arXiv.2405.09361',
  },
  'berry-phase-and-its-fiber-bundle-interpretation': {
    category: 'Mathematical Physics',
    paperTitle: 'Berry Phase and Fibre Bundles',
    authors: 'Syed Anausha Bin Zakir Khan',
    meta: 'Exposition note · 15 August 2026 · 24 pages',
    abstractHeading: 'About this note',
    abstract:
      'Develops the Berry phase from first principles: adiabatic evolution and the adiabatic invariant, then the Berry connection and curvature as gauge-theoretic quantities. Spin systems in magnetic fields illustrate the ideas, with coordinate singularities motivating multiple gauge patches; the discussion extends to arbitrary spin, fibre bundles, symmetry, non-Abelian Berry phases for degenerate systems, and Dirac monopoles culminating in the Dirac quantization condition.',
    points: [
      'Adiabatic evolution from the classical invariant I = H/ω to the quantum adiabatic theorem, separating dynamical and geometric phases γn.',
      'Berry connection An(R) = i⟨ψn(R)|∇R|ψn(R)⟩ is gauge-dependent; on closed loops γn = ∮ A·dR equals the curvature flux of F = ∇×A.',
      'Spin-½ in a magnetic field: north/south patches related by a gauge transformation, with γ± = ∓Ω/2 for solid angle Ω.',
      'General spin S in the language of forms: γm = −mΩ and ∫ F over S² equals −4πm.',
      'Fibre bundles: a physical state is a U(1) orbit over the parameter sphere S², with local sections glued by U(1) transition functions.',
      'Non-Abelian Berry quantities for degenerate systems (F = dA − iA∧A) and Dirac monopoles with quantization qg/2π ∈ ℤ.',
    ],
    links: [
      { label: 'Read note (PDF)', href: BERRY_PDF_URL },
      { label: 'Download PDF', href: BERRY_PDF_URL, download: true },
    ],
  },
};

/* Reading records for the Notes list, keyed by note slug. Entries without a
   record remain "Coming Soon" buttons (ready for future notes). */
const NOTE_DETAILS = {
  'from-classical-to-quantum-fields-a-particle-first-approach': {
    category: 'Quantum Field Theory',
    title: 'From Classical to Quantum Fields: A Particle First Approach',
    authors: 'Syed Anausha Bin Zakir Khan',
    meta: 'Exposition note · 19 December 2026 · 8 pages',
    pdfUrl: QFT_PDF_URL,
    contents: [
      '1 · Classical fields from coupled particles',
      '2 · Symmetries, Noether’s theorem, and stress–energy',
      '3 · Hamiltonian formulation',
      '4 · The relativistic scalar field',
      '5 · The Dirac equation',
      '6 · One-particle states and the Poincaré group',
      '7 · Scattering: the S-matrix and interaction picture',
      '8 · Creation and annihilation operators; statistics',
      '9 · Fields from particles',
      '10 · Canonical quantisation of the real scalar field',
      '11 · Propagators: retarded, advanced, and Feynman',
      '12 · LSZ reduction (statement)',
      '13 · Wick’s theorem',
      '14 · Worked example: φ³ theory',
      '15 · Feynman rules (position space, φ³ theory)',
      'Appendix · Conventions and editorial notes',
    ],
  },
  'berry-phase-and-its-fiber-bundle-interpretation': {
    category: 'Mathematical Physics',
    title: 'Berry Phase and Fibre Bundles',
    authors: 'Syed Anausha Bin Zakir Khan',
    meta: 'Exposition note · 15 August 2026 · 24 pages',
    pdfUrl: BERRY_PDF_URL,
    contents: [
      '1 · Introduction',
      '2 · Adiabatic Evolution and Berry Phase',
      '3 · Berry Phase — connection and curvature',
      '4 · Spin-½ in a Magnetic Field',
      '5 · General Spin S in the Language of Forms',
      '6 · Thinking in Bundles',
      '7 · Berry Quantities Under Symmetry',
      '8 · Non-Abelian Berry Quantities for Degenerate Systems',
      '9 · Degenerate Spin System',
      '10 · Adding the Two Systems',
      '11 · Dirac Monopoles and Quantization Condition',
    ],
  },
};

const NOTES = [
  {
    category: 'Quantum Field Theory',
    title: 'From Classical to Quantum Fields: A Particle First Approach',
    body: 'A particle-first route from classical fields to quantum fields: canonical quantization, propagators, the Dyson series and Wick theorem.',
  },
  {
    category: 'Mathematical Physics',
    title: 'Differential Geometry',
    body: 'Smooth manifolds, tangent spaces, differential forms, connections and curvature.',
  },
  {
    category: 'Gauge Theories',
    title: 'Generalized Global Symmetries',
    body: 'Higher-form symmetries: mathematical structures and applications in quantum field theory.',
  },
  {
    category: 'Gravitation',
    title: 'Black Holes and the Membrane Paradigm',
    body: 'Black hole geometries, large-dimensional limits and effective descriptions of gravity.',
  },
  {
    category: 'Mathematical Physics',
    title: 'Berry Phase and Its Fiber Bundle Interpretation',
    body: 'Berry phase described with fiber bundles: connections, curvature and holonomy.',
  },
];

const INTERESTS = [
  'Quantum Field Theory',
  'Gauge Theories',
  'Geometry',
  'Quantum Gravity',
];

function SectionHead({ eyebrow, title, intro }) {
  return (
    <motion.div
      className="section-head"
      variants={fadeUp}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: '-80px' }}
    >
      <p className="eyebrow">{eyebrow}</p>
      <h2>{title}</h2>
      {intro ? <p className="section-intro">{intro}</p> : null}
    </motion.div>
  );
}

export default function App() {
  const [selectedSlug, setSelectedSlug] = useState(null);
  const detail = selectedSlug ? PROJECT_DETAILS[selectedSlug] : null;
  const [selectedNoteSlug, setSelectedNoteSlug] = useState(null);
  const noteDetail = selectedNoteSlug ? NOTE_DETAILS[selectedNoteSlug] : null;
  const modalOpen = Boolean(detail || noteDetail);

  useEffect(() => {
    if (!modalOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setSelectedSlug(null);
        setSelectedNoteSlug(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [modalOpen]);

  return (
    <MotionConfig reducedMotion="user">
      <header className="nav">
        <div className="wrap nav-inner">
          <a className="skip-link" href="#top">Skip to content</a>
          <a className="logo" href="#home" aria-label="AK — home">
            <span className="mark mark--initial" aria-hidden="true">AK</span>
          </a>
          <nav className="nav-links" aria-label="Primary">
            <a href="#home">Home</a>
            <a href="#about">About</a>
            <a href="#research">Research</a>
            <a href="#notes">Notes</a>
          </nav>
          <motion.a
            className="btn btn--primary nav-cta"
            href="#research"
            whileHover={{ y: -2 }}
            whileTap={{ y: 0, scale: 0.98 }}
          >
            Read research projects
          </motion.a>
        </div>
      </header>

      <main id="top">
        <section id="home" className="hero">
          <div className="hero-bg">
            <Suspense fallback={<div className="bh-scene" aria-hidden="true" />}>
              <BlackHoleScene />
            </Suspense>
          </div>
          <div className="hero-scrim" aria-hidden="true" />
          <div className="wrap hero-wrap">
            <motion.div
              className="hero-text"
              variants={stagger}
              initial="hidden"
              animate="show"
            >
              <motion.p className="eyebrow" variants={fadeUp} custom={0}>
                Theoretical physics, geometry and gravity
              </motion.p>
              <motion.h1 variants={fadeUp} custom={1}>
                Syed Anausha Bin Zakir Khan
              </motion.h1>
              <motion.p className="hero-lead" variants={fadeUp} custom={2}>
                MSc Physics student at the Indian Institute of Technology
                (ISM) Dhanbad.
              </motion.p>
              <motion.div className="btn-row" variants={fadeUp} custom={3}>
                <motion.a
                  className="btn btn--primary"
                  href="#research"
                  whileHover={{ y: -2 }}
                  whileTap={{ y: 0, scale: 0.98 }}
                >
                  Read research projects
                </motion.a>
                <motion.a
                  className="btn btn--secondary"
                  href="#notes"
                  whileHover={{ y: -2 }}
                  whileTap={{ y: 0, scale: 0.98 }}
                >
                  Read notes
                </motion.a>
              </motion.div>
            </motion.div>
          </div>
        </section>

        <section id="about" className="section">
          <div className="wrap">
            <SectionHead
              eyebrow="About"
              title="About Syed Anausha Khan"
            />
            <div className="about-grid">
              <motion.div
                className="about-text"
                variants={fadeUp}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, margin: '-80px' }}
              >
                <p>
                  I completed my undergraduate studies in Physics at Aligarh
                  Muslim University.
                </p>
                <p>
                  I am particularly fascinated by the mathematical structures
                  underlying physical theories, and by the connections
                  between seemingly distinct areas of fundamental physics.
                </p>
              </motion.div>
              <motion.div
                variants={fadeUp}
                custom={1}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, margin: '-80px' }}
              >
                <h3 className="side-title">Research Interests</h3>
                <ul className="interest-rows">
                  {INTERESTS.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </motion.div>
            </div>
          </div>
        </section>

        <section id="research" className="section">
          <div className="wrap">
            <SectionHead
              eyebrow="Research"
              title="Research projects"
              intro="A collection of research projects, academic work and explorations in theoretical physics."
            />
            <motion.div
              className="research-grid"
              variants={stagger}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, margin: '-60px' }}
            >
              {RESEARCH.map((project) => {
                const slug = slugify(project.title);
                return (
                  <motion.button
                    type="button"
                    key={project.title}
                    className="research-card"
                    data-project={slug}
                    onClick={() => {
                      if (PROJECT_DETAILS[slug]) setSelectedSlug(slug);
                    }}
                    variants={fadeUp}
                    whileHover={{ y: -2 }}
                  >
                    <span className="project-category">{project.category}</span>
                    <h3>{project.title}</h3>
                    <p>{project.body}</p>
                  </motion.button>
                );
              })}
            </motion.div>
          </div>
        </section>

        <section id="notes" className="section">
          <div className="wrap">
            <SectionHead
              eyebrow="Notes"
              title="Notes and expositions"
              intro="A collection of personal notes, mathematical derivations and explorations of topics in theoretical physics."
            />
            <motion.ul
              className="notes-list"
              variants={stagger}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, margin: '-60px' }}
            >
              {NOTES.map((note) => {
                const slug = slugify(note.title);
                const hasNote = Boolean(NOTE_DETAILS[slug]);
                return (
                  <motion.button
                    type="button"
                    key={note.title}
                    className="note-item"
                    data-note={slug}
                    onClick={() => {
                      if (hasNote) setSelectedNoteSlug(slug);
                    }}
                    variants={fadeUp}
                    whileHover={{ y: -2 }}
                  >
                    <div>
                      <span className="note-category">{note.category}</span>
                      <h3>{note.title}</h3>
                      <p>{note.body}</p>
                    </div>
                    <span className={hasNote ? 'note-status note-status--ready' : 'note-status'}>
                      {hasNote ? 'Read note' : 'Coming Soon'}
                    </span>
                  </motion.button>
                );
              })}
            </motion.ul>
          </div>
        </section>
      </main>

      <footer className="closing">
        <div className="wrap">
          <motion.div
            className="close-row"
            variants={fadeUp}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: '-80px' }}
          >
            <div>
              <h2>Publications</h2>
              <p>No publications are listed on this page yet. Current work is described under Research projects.</p>
            </div>
            <motion.a
              className="btn btn--primary"
              href="#research"
              whileHover={{ y: -2 }}
              whileTap={{ y: 0, scale: 0.98 }}
            >
              Read research projects
            </motion.a>
          </motion.div>

          <div className="footer-columns">
            <div>
              <h3>Site</h3>
              <ul>
                <li><a href="#home">Home</a></li>
                <li><a href="#about">About</a></li>
                <li><a href="#research">Research</a></li>
                <li><a href="#notes">Notes</a></li>
              </ul>
            </div>
            <div>
              <h3>Affiliation</h3>
              <p>Indian Institute of Technology (ISM) Dhanbad</p>
              <p>Aligarh Muslim University</p>
            </div>
            <div>
              <h3>This site</h3>
              <p>Built with Vite, React, Three.js and Framer Motion.</p>
            </div>
          </div>

          <div className="legal-row">
            <span className="mark mark--initial" aria-hidden="true">AK</span>
            <span>Syed Anausha Bin Zakir Khan</span>
            <span>{new Date().getFullYear()}</span>
          </div>
        </div>
      </footer>

      <AnimatePresence>
        {detail && (
          <motion.div
            className="project-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedSlug(null)}
          >
            <motion.div
              className="project-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="project-modal-title"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              transition={{ duration: 0.25, ease: easeOut }}
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                className="project-modal-close"
                aria-label="Close project details"
                onClick={() => setSelectedSlug(null)}
              >
                ×
              </button>
              <span className="project-category">{detail.category}</span>
              <h3 id="project-modal-title">{detail.paperTitle}</h3>
              <p className="project-modal-authors">{detail.authors}</p>
              <p className="project-modal-meta">
                {detail.meta ?? `arXiv:${detail.arxiv} · Submitted ${detail.submitted} · ${detail.comments}`}
              </p>
              {detail.subjects && (
                <p className="project-modal-subjects">
                  Subjects: {detail.subjects.join(' · ')}
                </p>
              )}
              <h4>{detail.abstractHeading ?? 'Abstract'}</h4>
              <p>{detail.abstract}</p>
              <h4>Key points</h4>
              <ul>
                {detail.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
              <div className="project-modal-links">
                {detail.links ? (
                  detail.links.map((link) => (
                    <a
                      key={link.label}
                      href={link.href}
                      target={link.download ? undefined : '_blank'}
                      rel={link.download ? undefined : 'noreferrer'}
                      download={link.download ? true : undefined}
                      className={link.download ? 'project-modal-download' : undefined}
                    >
                      {link.label}
                    </a>
                  ))
                ) : (
                  <>
                    <a href={detail.absUrl} target="_blank" rel="noreferrer">arXiv record</a>
                    <a href={detail.pdfUrl} target="_blank" rel="noreferrer">PDF</a>
                    <a href={detail.doiUrl} target="_blank" rel="noreferrer">DOI</a>
                  </>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
        {noteDetail && (
          <motion.div
            className="project-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedNoteSlug(null)}
          >
            <motion.div
              className="project-modal note-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="note-modal-title"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              transition={{ duration: 0.25, ease: easeOut }}
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                className="project-modal-close"
                aria-label="Close note"
                onClick={() => setSelectedNoteSlug(null)}
              >
                ×
              </button>
              <span className="project-category">{noteDetail.category}</span>
              <h3 id="note-modal-title">{noteDetail.title}</h3>
              <p className="project-modal-authors">{noteDetail.authors}</p>
              <p className="project-modal-meta">{noteDetail.meta}</p>
              <div className="project-modal-links note-modal-actions">
                <a
                  className="project-modal-download"
                  href={noteDetail.pdfUrl}
                  download
                >
                  Download PDF
                </a>
                <a href={noteDetail.pdfUrl} target="_blank" rel="noreferrer">
                  Open PDF in new tab
                </a>
              </div>
              <iframe
                className="note-pdf-frame"
                title={`${noteDetail.title} — PDF`}
                src={`${noteDetail.pdfUrl}#toolbar=1&navpanes=1&view=FitH`}
              />
              <p className="project-modal-meta">
                If the PDF preview does not display in your browser, use “Download PDF” above.
              </p>
              <h4>Contents</h4>
              <ul>
                {noteDetail.contents.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
