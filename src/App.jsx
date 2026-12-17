import { Suspense, lazy } from 'react';
import { MotionConfig, motion } from 'framer-motion';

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

const NOTES = [
  {
    category: 'Quantum Field Theory',
    title: 'Dyson Expansion and Wick’s Theorem',
    body: 'Perturbative expansions, time ordering, contractions and the foundations of Feynman diagrams.',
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
          <div className="wrap hero-grid">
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

            <motion.div
              className="hero-visual"
              initial={{ opacity: 0, x: 32 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, ease: easeOut, delay: 0.25 }}
            >
              <Suspense fallback={<div className="bh-scene" aria-hidden="true" />}>
                <BlackHoleScene />
              </Suspense>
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
              {RESEARCH.map((project) => (
                <motion.button
                  type="button"
                  key={project.title}
                  className="research-card"
                  data-project={project.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}
                  variants={fadeUp}
                  whileHover={{ y: -2 }}
                >
                  <span className="project-category">{project.category}</span>
                  <h3>{project.title}</h3>
                  <p>{project.body}</p>
                </motion.button>
              ))}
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
              {NOTES.map((note) => (
                <motion.li
                  key={note.title}
                  className="note-item"
                  variants={fadeUp}
                  whileHover={{ y: -2 }}
                >
                  <div>
                    <span className="note-category">{note.category}</span>
                    <h3>{note.title}</h3>
                    <p>{note.body}</p>
                  </div>
                  <span className="note-status">Coming Soon</span>
                </motion.li>
              ))}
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
    </MotionConfig>
  );
}
