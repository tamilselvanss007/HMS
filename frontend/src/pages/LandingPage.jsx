import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import '../styles.css';

/* ── Data ── */
const services = [
  { icon: '🫀', title: 'Cardiology',      desc: 'Advanced heart diagnostics, catheterizations & cardiac surgery.' },
  { icon: '🧠', title: 'Neurology',       desc: 'Expert brain & spine care, stroke management & neuro-rehab.' },
  { icon: '🦴', title: 'Orthopedics',     desc: 'Joint replacements, sports injuries & minimally invasive surgery.' },
  { icon: '👁️', title: 'Ophthalmology',  desc: 'Laser eye correction, cataract & retina treatments.' },
  { icon: '🦷', title: 'Dental',          desc: 'Implants, orthodontics, cosmetic dentistry & oral surgery.' },
  { icon: '🤱', title: 'Gynecology',      desc: "Women's health, maternal care & prenatal diagnostics." },
  { icon: '🧒', title: 'Pediatrics',      desc: 'Compassionate child & adolescent healthcare under one roof.' },
  { icon: '🩺', title: 'General Medicine', desc: 'Holistic primary care, preventive health & internal medicine.' },
];

const stats = [
  { value: '50+',  label: 'Specialist Doctors', icon: '👨‍⚕️' },
  { value: '24/7', label: 'Emergency Care',      icon: '🚨' },
  { value: '10K+', label: 'Patients Healed',     icon: '❤️' },
  { value: '25+',  label: 'Years of Excellence', icon: '🏆' },
];

const testimonials = [
  { name: 'Priya Sharma',  role: 'Patient',  avatar: '👩', stars: 5, text: 'The portal made everything seamless. I could see my bills, pay online, and even track my appointments!' },
  { name: 'Raj Kumar',     role: 'Patient',  avatar: '👨', stars: 5, text: 'Transparent billing, caring staff, and real-time updates. AlphaCare is the gold standard.' },
  { name: 'Anita Verma',   role: 'Patient',  avatar: '👩‍💼', stars: 5, text: 'Booked my appointment online, got reminders. Doctor was fully briefed when I arrived. 10/10!' },
];

/* ── Animated Counter ── */
function Counter({ target, suffix = '' }) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const num = parseInt(target);
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        let start = 0;
        const step = Math.ceil(num / 40);
        const t = setInterval(() => {
          start += step;
          if (start >= num) { setCount(num); clearInterval(t); }
          else setCount(start);
        }, 40);
      }
    }, { threshold: 0.5 });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, [num]);
  return <span ref={ref}>{isNaN(num) ? target : count}{suffix}</span>;
}

export default function LandingPage() {
  const { theme, toggleTheme } = useTheme();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 60);
    window.addEventListener('scroll', fn);
    return () => window.removeEventListener('scroll', fn);
  }, []);

  return (
    <div className="lp-root">

      {/* ══════════ NAVBAR ══════════ */}
      <nav className={`lp-nav ${scrolled ? 'lp-nav--scrolled' : ''}`}>
        <div className="lp-nav__brand">
          <span className="lp-nav__logo">🏥</span>
          <span>AlphaCare <strong>HMS</strong></span>
        </div>

        <div className={`lp-nav__links ${mobileMenu ? 'open' : ''}`}>
          <a href="#about"        onClick={() => setMobileMenu(false)}>About</a>
          <a href="#services"     onClick={() => setMobileMenu(false)}>Services</a>
          <a href="#testimonials" onClick={() => setMobileMenu(false)}>Testimonials</a>
          <a href="#contact"      onClick={() => setMobileMenu(false)}>Contact</a>
        </div>

        <div className="lp-nav__actions">
          {/* Theme Toggle */}
          <button className="lp-theme-btn" onClick={toggleTheme} title="Toggle theme">
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
          <Link to="/login?tab=patient" className="lp-btn lp-btn--ghost">Patient Register</Link>
          <Link to="/login" className="lp-btn lp-btn--primary">Doctor / Staff Login</Link>
          <button className="lp-hamburger" onClick={() => setMobileMenu(m => !m)}>☰</button>
        </div>
      </nav>

      {/* ══════════ HERO ══════════ */}
      <section className="lp-hero">
        <div className="lp-hero__blobs">
          <div className="lp-blob lp-blob--1" />
          <div className="lp-blob lp-blob--2" />
          <div className="lp-blob lp-blob--3" />
        </div>

        <div className="lp-hero__content">
          <span className="lp-badge">🏆 #1 Rated Hospital Network 2024</span>
          <h1 className="lp-hero__title">
            Your Health Deserves<br />
            <span className="lp-gradient-text">World Class Care</span>
          </h1>
          <p className="lp-hero__sub">
            AlphaCare combines AI-assisted diagnostics, compassionate specialists, 
            and a fully digital experience — from booking to billing, all in one secure portal.
          </p>
          <div className="lp-hero__ctas">
            <Link to="/login?tab=patient" className="lp-btn lp-btn--primary lp-btn--lg">
              🏥 Register as Patient
            </Link>
            <Link to="/login" className="lp-btn lp-btn--ghost lp-btn--lg">
              🩺 Doctor / Staff Login →
            </Link>
          </div>
          <div className="lp-hero__chips">
            <span>✅ Instant Appointment Booking</span>
            <span>✅ UPI & Card Payments</span>
            <span>✅ Secure Digital Records</span>
          </div>
        </div>

        <div className="lp-hero__visual">
          <div className="lp-glow-ring" />
          <img
            src="/hospital_hero.png"
            alt="AlphaCare Hospital"
            className="lp-hero__img"
          />
          {/* Floating cards */}
          <div className="lp-float-card lp-float-card--1">
            <span>🩺</span>
            <div><strong>50+ Doctors</strong><small>Online Now</small></div>
          </div>
          <div className="lp-float-card lp-float-card--2">
            <span>⭐</span>
            <div><strong>4.9 / 5 Rating</strong><small>10K+ Reviews</small></div>
          </div>
        </div>
      </section>

      {/* ══════════ STATS ══════════ */}
      <section className="lp-stats" id="about">
        {stats.map((s, i) => (
          <div key={i} className="lp-stat">
            <span className="lp-stat__icon">{s.icon}</span>
            <span className="lp-stat__val">
              {isNaN(parseInt(s.value))
                ? s.value
                : <Counter target={s.value.replace(/\D/g, '')} suffix={s.value.replace(/\d/g, '')} />
              }
            </span>
            <span className="lp-stat__label">{s.label}</span>
          </div>
        ))}
      </section>

      {/* ══════════ ABOUT ══════════ */}
      <section className="lp-about">
        <div className="lp-about__text">
          <span className="lp-section-badge">🔬 Who We Are</span>
          <h2>Healing with Heart,<br /><span className="lp-gradient-text">Science with Soul</span></h2>
          <p>Since 1999, AlphaCare has pioneered patient-first healthcare with AI-assisted diagnostics, dedicated specialists available round the clock, and a fully digital hospital management system built for the modern era.</p>
          <p>Our new online portal lets patients register, book appointments, view prescriptions, and pay bills — all secured with bank-grade encryption.</p>
          <div className="lp-about__btns">
            <Link to="/login?tab=patient" className="lp-btn lp-btn--primary">Register as Patient →</Link>
            <Link to="/login" className="lp-btn lp-btn--outline">Staff Login</Link>
          </div>
        </div>
        <div className="lp-about__cards">
          {[
            { icon: '🏥', title: 'Fully Digitized', desc: 'Book, track & pay — entirely online.' },
            { icon: '🔒', title: 'Bank-Grade Security', desc: 'BCrypt + JWT protect every record.' },
            { icon: '⚡', title: 'Instant Billing', desc: 'UPI payments processed in seconds.' },
            { icon: '📊', title: 'Live Dashboards', desc: 'Real-time insights for all staff roles.' },
          ].map((c, i) => (
            <div key={i} className="lp-about__card">
              <div className="lp-about__card-icon">{c.icon}</div>
              <h4>{c.title}</h4>
              <p>{c.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ══════════ SERVICES ══════════ */}
      <section id="services" className="lp-services">
        <div className="lp-section-header">
          <span className="lp-section-badge">🩺 Departments</span>
          <h2>Our Medical <span className="lp-gradient-text">Specialties</span></h2>
          <p>World-class care across 14+ specialties under one roof</p>
        </div>
        <div className="lp-services__grid">
          {services.map((s, i) => (
            <div key={i} className="lp-service-card">
              <span className="lp-service-card__icon">{s.icon}</span>
              <h3>{s.title}</h3>
              <p>{s.desc}</p>
              <Link to="/login?tab=patient" className="lp-service-card__cta">Book Now →</Link>
            </div>
          ))}
        </div>
      </section>

      {/* ══════════ HOW IT WORKS ══════════ */}
      <section className="lp-how">
        <div className="lp-section-header">
          <span className="lp-section-badge">⚡ Quick Start</span>
          <h2>Get Care in <span className="lp-gradient-text">3 Simple Steps</span></h2>
        </div>
        <div className="lp-how__steps">
          {[
            { step: '01', title: 'Register Online', desc: 'Create your patient account in under 2 minutes. Choose your doctor type & specialist.' },
            { step: '02', title: 'Book Appointment', desc: "The receptionist assigns you a doctor based on your need. You'll get a confirmation instantly." },
            { step: '03', title: 'Pay & Track', desc: 'Receive digital bills, pay via UPI or card, and track your health records in your dashboard.' },
          ].map((s, i) => (
            <div key={i} className="lp-how__step">
              <div className="lp-how__step-num">{s.step}</div>
              <h3>{s.title}</h3>
              <p>{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ══════════ TESTIMONIALS ══════════ */}
      <section id="testimonials" className="lp-testimonials">
        <div className="lp-section-header">
          <span className="lp-section-badge">💬 Patient Stories</span>
          <h2>What Our <span className="lp-gradient-text">Patients Say</span></h2>
        </div>
        <div className="lp-testimonials__grid">
          {testimonials.map((t, i) => (
            <div key={i} className="lp-testimonial-card">
              <div className="lp-testimonial-card__stars">{'⭐'.repeat(t.stars)}</div>
              <p>"{t.text}"</p>
              <div className="lp-testimonial-card__author">
                <span className="lp-testimonial-card__avatar">{t.avatar}</span>
                <div>
                  <strong>{t.name}</strong>
                  <small>{t.role}</small>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ══════════ CONTACT ══════════ */}
      <section id="contact" className="lp-contact">
        <div className="lp-section-header">
          <span className="lp-section-badge">📍 Reach Us</span>
          <h2>Contact <span className="lp-gradient-text">AlphaCare</span></h2>
        </div>
        <div className="lp-contact__layout">
          <div className="lp-contact__info">
            {[
              { icon: '📍', label: 'Address',    val: '123 Health Avenue, Cyber City 500081' },
              { icon: '📞', label: 'Emergency',  val: '+91 1800-123-4567 (24/7)' },
              { icon: '✉️', label: 'Email',      val: 'support@alphacare.hms' },
              { icon: '🕐', label: 'OPD Hours',  val: 'Mon–Sat: 8 AM – 9 PM' },
            ].map((c, i) => (
              <div key={i} className="lp-contact__card">
                <span>{c.icon}</span>
                <div>
                  <strong>{c.label}</strong>
                  <p>{c.val}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="lp-contact__cta">
            <span className="lp-badge" style={{ marginBottom: '16px', display: 'inline-block' }}>🚀 Get Started Today</span>
            <h3>Join AlphaCare Portal</h3>
            <p>Register as a patient in under 2 minutes and start managing your health digitally.</p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap', marginTop: '20px' }}>
              <Link to="/login?tab=patient" className="lp-btn lp-btn--primary lp-btn--lg">Register as Patient</Link>
              <Link to="/login" className="lp-btn lp-btn--outline lp-btn--lg">Staff / Doctor Login</Link>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════ FOOTER ══════════ */}
      <footer className="lp-footer">
        <div className="lp-footer__top">
          <div className="lp-footer__brand">
            <span>🏥 <strong>AlphaCare HMS</strong></span>
            <p>Your health, digitized with care.</p>
          </div>
          <div className="lp-footer__nav">
            <div>
              <strong>Portal</strong>
              <Link to="/login?tab=patient">Patient Register</Link>
              <Link to="/login">Doctor Login</Link>
              <Link to="/login">Staff Login</Link>
            </div>
            <div>
              <strong>Services</strong>
              <a href="#services">All Specialties</a>
              <a href="#about">About Us</a>
              <a href="#contact">Contact</a>
            </div>
          </div>
        </div>
        <div className="lp-footer__bottom">
          <p>© {new Date().getFullYear()} AlphaCare HMS Portal. All Rights Reserved.</p>
          <div className="lp-footer__theme">
            <span>Theme:</span>
            <button onClick={toggleTheme} className="lp-theme-btn">
              {theme === 'dark' ? '☀️ Light' : '🌙 Dark'}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
