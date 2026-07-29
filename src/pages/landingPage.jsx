import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/landP.css";
import Footer from "../components/footer";

// Encapsulated data mock sets for reactive simulator engines
const ORGANIZATION_MOCKS = {
  Teens: { total: 142, females: 88, males: 54, chart: [45, 65, 30] },
  Main: { total: 584, females: 312, males: 272, chart: [85, 40, 70] },
  Workers: { total: 96, females: 44, males: 52, chart: [25, 90, 55] },
};

export default function LandingPage() {
  const navigate = useNavigate();
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [selectedOrg, setSelectedOrg] = useState("Main");
  const scrollRevealRefs = useRef([]);

  // Capture reactive datasets for active dashboard preview selection
  const activeMetrics = ORGANIZATION_MOCKS[selectedOrg];

  // 1. Kinetic Mouse Coordinates Spotlight Effect Tracker
  useEffect(() => {
    const handleGlobalMouseMove = (e) => {
      const cards = document.querySelectorAll(
        ".dashboard-preview-window, .feature-showcase-card",
      );
      cards.forEach((card) => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        card.style.setProperty("--mouse-x", `${x}px`);
        card.style.setProperty("--mouse-y", `${y}px`);
      });
    };

    window.addEventListener("mousemove", handleGlobalMouseMove);
    return () => window.removeEventListener("mousemove", handleGlobalMouseMove);
  }, []);

  // 2. Hardware Accelerated Scroll Animation Intersection Observer
  useEffect(() => {
    const observerOptions = { threshold: 0.1, rootMargin: "0px 0px -50px 0px" };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("active");
          observer.unobserve(entry.target); // Kill secondary evaluations once rendered active
        }
      });
    }, observerOptions);

    scrollRevealRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  const addToRevealRefs = (el) => {
    if (el && !scrollRevealRefs.current.includes(el)) {
      scrollRevealRefs.current.push(el);
    }
  };

  return (
    <div className="landing-page-root-wrapper">
      {/* Top Fluid Glass Header Dispersion Bar */}
      <header className="landing-site-header">
        <div className="landing-frame-container header-inner-flex">
          <div className="brand-group">
            <div className="logo-container">Ω</div>
            <h1>
              Aura<span className="brand-accent-suffix">Sync</span>
            </h1>
          </div>

          <button
            className="mobile-nav-toggle"
            onClick={() => setIsMobileNavOpen(!isMobileNavOpen)}
            aria-label="Toggle navigation viewport"
          >
            <span
              style={{
                transform: isMobileNavOpen
                  ? "rotate(45deg) translate(5px, 5px)"
                  : "none",
              }}
            ></span>
            <span style={{ opacity: isMobileNavOpen ? 0 : 1 }}></span>
            <span
              style={{
                transform: isMobileNavOpen
                  ? "rotate(-45deg) translate(5px, -5px)"
                  : "none",
              }}
            ></span>
          </button>

          <nav className={`nav-actions ${isMobileNavOpen ? "open" : ""}`}>
            <button
              className="btn-secondary"
              style={{ "--btn-idx": "0" }}
              onClick={() => navigate("/login")}
            >
              Access Console
            </button>
            <button
              className="btn-primary"
              style={{ "--btn-idx": "1" }}
              onClick={() => navigate("/register")}
            >
              Initialize Registry
            </button>
          </nav>
        </div>
      </header>

      {/* Hero Split Section Design */}
      <section className="landing-frame-container">
        <div className="hero-split-grid">
          <div className="hero-text-block reveal" ref={addToRevealRefs}>
            <span className="announcement-pill">
              v2.4 Live Deployment Matrix
            </span>
            <h2>
              Next-Gen Ecosystem{" "}
              <span className="gradient-text">Telemetry Logs</span> Registry
            </h2>
            <p>
              Consolidate distributed database frameworks, compile identity
              matrices, and evaluate attendance index ratios in clean,
              hardware-accelerated dashboards.
            </p>
            <div className="hero-cta-wrapper">
              <button
                className="btn-primary"
                onClick={() => navigate("/register")}
              >
                Get Started Free
              </button>
              <button
                className="btn-secondary"
                onClick={() => navigate("/login")}
              >
                View Documentation
              </button>
            </div>
          </div>

          {/* Chrome Monitor Preview Interactive Mock Simulator */}
          <div
            className="dashboard-preview-window reveal"
            ref={addToRevealRefs}
          >
            <div className="window-chrome">
              <div className="window-dots">
                <span className="dot-r"></span>
                <span className="dot-y"></span>
                <span className="dot-g"></span>
              </div>
              <select
                className="org-switcher-select"
                value={selectedOrg}
                onChange={(e) => setSelectedOrg(e.target.value)}
              >
                <option value="Main">Main Assembly Environment</option>
                <option value="Teens">Teens Cohort Segment</option>
                <option value="Workers">Executive Core Staff</option>
              </select>
            </div>
            <div className="window-body">
              <div className="metrics-micro-row">
                <div className="metric-bubble">
                  <div className="m-lbl">Total Ledger</div>
                  <div className="m-val">{activeMetrics.total}</div>
                </div>
                <div className="metric-bubble">
                  <div className="m-lbl">Females</div>
                  <div className="m-val metric-female-tint">
                    {activeMetrics.females}
                  </div>
                </div>
                <div className="metric-bubble">
                  <div className="m-lbl">Males</div>
                  <div className="m-val metric-male-tint">
                    {activeMetrics.males}
                  </div>
                </div>
              </div>

              <div className="mock-chart-panel">
                <div className="chart-title-bar">
                  <h4>Ecosystem Volumetric Node Density Spectrum</h4>
                </div>
                <div className="bar-chart-graphic">
                  {activeMetrics.chart.map((pctValue, index) => (
                    <div className="column-container" key={index}>
                      <div
                        className="column-fill highlight"
                        style={{ height: `${pctValue}%` }}
                      ></div>
                      <span>Node 0{index + 1}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Architecture Track Features Canvas */}
      <section className="landing-frame-container features-section-block">
        <div className="section-header-center reveal" ref={addToRevealRefs}>
          <span className="announcement-pill core-arch-pill">
            System Core Specification
          </span>
          <h3>Engineered for High-Frequency Operational Oversight</h3>
        </div>

        <div className="features-grid-canvas">
          <div className="feature-showcase-card reveal" ref={addToRevealRefs}>
            <div className="icon-wrapper-box">⚡</div>
            <h5>Sub-Millisecond Queries</h5>
            <p>
              Indexed search structures track record datasets down instantly
              without caching overhead.
            </p>
          </div>
          <div className="feature-showcase-card reveal" ref={addToRevealRefs}>
            <div className="icon-wrapper-box">🔒</div>
            <h5>Vector Passkey Engines</h5>
            <p>
              Generate standalone high-entropy mathematical QR codes for instant
              offline validation matrices.
            </p>
          </div>
          <div className="feature-showcase-card reveal" ref={addToRevealRefs}>
            <div className="icon-wrapper-box">📊</div>
            /* Content Strategy Adjustment: Avoided bare comparison operators to
            keep the XML safe */
            <h5>Telemetry Pipeline Audits</h5>
            <p>
              Isolate anomalies and track attendance across custom durations
              representing greater than 99% accuracy rates.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
