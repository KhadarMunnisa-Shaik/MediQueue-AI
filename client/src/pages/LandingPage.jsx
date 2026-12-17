import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  User,
  Shield,
  Clock,
  CheckCircle,
  Zap,
  Sparkles,
  AlertTriangle,
  Users,
  Calendar,
  HelpCircle,
  ArrowRight,
  X,
  Stethoscope,
  ChevronRight,
  TrendingDown,
  ShieldCheck,
  PhoneCall,
} from 'lucide-react';

export default function LandingPage() {
  const navigate = useNavigate();
  const [activeTourStep, setActiveTourStep] = useState(0);
  const [isTourOpen, setIsTourOpen] = useState(false);
  const [activeFaq, setActiveFaq] = useState(null);

  const tourSteps = [
    {
      step: '01',
      title: 'Smart Scheduling & Concurrency-Safe Tokens',
      desc: 'Patients reserve appointment slots by specialty and doctor. MediQueue AI allocates unique, collision-proof token codes (e.g. CRD-T004) powered by PostgreSQL atomic transaction sequences.',
      badge: 'Step 1: Booking & Reservation',
      icon: <Calendar color="var(--primary)" size={28} />,
    },
    {
      step: '02',
      title: 'AI Multi-Factor Wait-Time Prediction',
      desc: 'Instead of misleading static clock times, our regression engine calculates real-time ETAs by factoring current doctor pace, ongoing consultations, day/time peak curves, and emergency delay offsets.',
      badge: 'Step 2: Predictive Intelligence',
      icon: <Sparkles color="#f59e0b" size={28} />,
    },
    {
      step: '03',
      title: '1-Click Arrival Self-Check-in',
      desc: 'Upon arriving at the outpatient department, patients perform instant contactless check-in from their smartphone or kiosk. The queue engine immediately activates their live waiting position.',
      badge: 'Step 3: Patient Arrival',
      icon: <User color="var(--success)" size={28} />,
    },
    {
      step: '04',
      title: 'Real-Time Calling & Live OPD Broadcasts',
      desc: 'Clinicians call tokens from the Admin Command Center. Live WebSockets instantly broadcast room calls across patient displays, mobile dashboards, and audio notification channels.',
      badge: 'Step 4: Clinical Consultation',
      icon: <Activity color="var(--info)" size={28} />,
    },
    {
      step: '05',
      title: 'Dedicated Doctor Consultation Portal',
      desc: 'Doctors access their assigned patient queue, start consultations only after a patient has been called, record diagnosis, prescriptions and consultation notes, and complete the consultation.',
      badge: 'Step 5: Doctor Workspace',
      icon: <Stethoscope color="#2563eb" size={28} />,
    },
  ];

  const faqs = [
    {
      q: 'How does MediQueue AI predict waiting times accurately?',
      a: 'The system uses an adaptive Machine Learning model combining Random Forest regression with heuristic fallbacks. It continuously evaluates historical consultation duration averages, remaining time of the ongoing consultation, active doctor operational delays, and active emergency incidents.',
    },
    {
      q: 'What happens if an emergency patient arrives at the hospital?',
      a: 'Hospital triage administrators can broadcast an Emergency Event with an estimated delay impact. MediQueue AI instantly shifts OPD tokens, alerts waiting patients, and adjusts all predicted times in real time without manual re-entry.',
    },
    {
      q: 'Can a patient who missed their call rejoin the queue?',
      a: 'Yes. If a patient is marked as No-Show/Skipped due to a brief absence, authorized staff can safely reinsert them into the live queue, dynamically restoring their token without disrupting active consultations.',
    },
    {
      q: 'Is patient medical and contact information secure?',
      a: 'Yes. Authentication is enforced via cryptographically signed JWT tokens with bcrypt password hashing, role-based access control (RBAC), and strict relational isolation between administrative and patient records.',
    },
  ];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-main)' }}>
      {/* Top Notification Banner */}
      <div style={{ background: '#0f172a', color: '#e2e8f0', padding: '8px 24px', fontSize: '0.82rem', textAlign: 'center', borderBottom: '1px solid #1e293b' }}>
        <span>✨ MediQueue AI Outpatient Intelligence Platform — Live Queue Optimization with Real-Time Machine Learning</span>
      </div>

      {/* Main Navbar */}
      <header style={{
        background: '#ffffff',
        borderBottom: '1px solid var(--border)',
        padding: '16px 36px',
        position: 'sticky',
        top: 0,
        zIndex: 50,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        boxShadow: 'var(--shadow-sm)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '32px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }} onClick={() => navigate('/')}>
            <div style={{ background: 'var(--primary-light)', padding: '8px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Activity color="var(--primary)" size={26} />
            </div>
            <div>
              <div style={{ fontSize: '1.35rem', fontWeight: '800', color: 'var(--text-main)', lineHeight: 1.1 }}>
                MediQueue <span style={{ color: 'var(--primary)' }}>AI</span>
              </div>
              <div style={{ fontSize: '0.68rem', fontWeight: '700', color: 'var(--text-muted)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                Smart Healthcare System
              </div>
            </div>
          </div>

          {/* Navigation Links */}
          <nav style={{ display: 'flex', gap: '22px', fontSize: '0.9rem', fontWeight: '500', color: 'var(--text-muted)' }}>
            <a href="#features" style={{ transition: 'color 0.2s ease' }} onMouseOver={(e) => (e.currentTarget.style.color = 'var(--primary)')} onMouseOut={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}>Features</a>
            <a href="#how-it-works" style={{ transition: 'color 0.2s ease' }} onMouseOver={(e) => (e.currentTarget.style.color = 'var(--primary)')} onMouseOut={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}>How It Works</a>
            <a href="#about" style={{ transition: 'color 0.2s ease' }} onMouseOver={(e) => (e.currentTarget.style.color = 'var(--primary)')} onMouseOut={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}>About Us</a>
            <a href="#faq" style={{ transition: 'color 0.2s ease' }} onMouseOver={(e) => (e.currentTarget.style.color = 'var(--primary)')} onMouseOut={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}>Help Center</a>
          </nav>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button
            className="btn-outline"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', padding: '8px 14px' }}
            onClick={() => setIsTourOpen(true)}
          >
            <Sparkles size={16} color="var(--primary)" /> Interactive Tour
          </button>
          <button
            className="btn-primary"
            style={{ fontSize: '0.85rem', padding: '8px 16px' }}
            onClick={() => navigate('/patient/login')}
          >
            Patient Portal
          </button>
          <button
            className="btn-admin"
            style={{ fontSize: '0.85rem', padding: '8px 16px' }}
            onClick={() => navigate('/admin/login')}
          >
            Staff & Admin
          </button>
          <button
            className="btn-outline"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', padding: '8px 14px' }}
            onClick={() => navigate('/doctor/login')}
          >
            <Stethoscope size={16} /> Doctor Portal
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <main style={{ flex: 1 }}>
        <section style={{ maxWidth: '1200px', margin: '0 auto', padding: '64px 24px 40px', textAlign: 'center' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            background: 'var(--primary-light)',
            color: 'var(--primary-hover)',
            padding: '7px 18px',
            borderRadius: 'var(--radius-full)',
            fontSize: '0.85rem',
            fontWeight: '600',
            marginBottom: '24px',
            border: '1px solid rgba(2, 132, 199, 0.2)',
          }}>
            <Zap size={16} /> Intelligent Outpatient Care & Queue Orchestration
          </div>

          <h1 style={{ fontSize: '3.1rem', fontWeight: '800', color: 'var(--text-main)', lineHeight: 1.18, marginBottom: '20px', letterSpacing: '-0.02em' }}>
            Less Waiting, Better Care. <br />
            <span style={{ color: 'var(--primary)' }}>Smart Appointment & Live Queue Intelligence</span>
          </h1>

          <p style={{ fontSize: '1.2rem', color: 'var(--text-muted)', maxWidth: '780px', margin: '0 auto 36px', lineHeight: 1.6 }}>
            MediQueue AI modernizes hospital outpatient departments by eliminating crowded waiting rooms, calculating dynamic machine-learning ETAs, and synchronizing patients and clinicians in real time.
          </p>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', flexWrap: 'wrap', marginBottom: '48px' }}>
            <button
              className="btn-primary"
              style={{ padding: '14px 28px', fontSize: '1rem', display: 'inline-flex', alignItems: 'center', gap: '8px', borderRadius: 'var(--radius)' }}
              onClick={() => navigate('/patient/register')}
            >
              Get Started as Patient <ArrowRight size={18} />
            </button>
            <button
              className="btn-outline"
              style={{ padding: '14px 24px', fontSize: '1rem', display: 'inline-flex', alignItems: 'center', gap: '8px', borderRadius: 'var(--radius)' }}
              onClick={() => setIsTourOpen(true)}
            >
              <Sparkles size={18} color="var(--primary)" /> View How AI Works
            </button>
          </div>

          {/* Operational Metrics Bar */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '16px',
            maxWidth: '1000px',
            margin: '0 auto 64px',
          }}>
            <div className="card" style={{ padding: '20px', textAlign: 'center', borderTop: '3px solid var(--primary)' }}>
              <div style={{ fontSize: '1.8rem', fontWeight: '800', color: 'var(--primary)', marginBottom: '4px' }}>40%+</div>
              <div style={{ fontSize: '0.875rem', fontWeight: '600', color: 'var(--text-main)' }}>Wait-Time Reduction</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Through adaptive schedule pacing</div>
            </div>
            <div className="card" style={{ padding: '20px', textAlign: 'center', borderTop: '3px solid var(--success)' }}>
              <div style={{ fontSize: '1.8rem', fontWeight: '800', color: 'var(--success)', marginBottom: '4px' }}>100%</div>
              <div style={{ fontSize: '0.875rem', fontWeight: '600', color: 'var(--text-main)' }}>ACID Concurrency Safety</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Collision-free token sequences</div>
            </div>
            <div className="card" style={{ padding: '20px', textAlign: 'center', borderTop: '3px solid #f59e0b' }}>
              <div style={{ fontSize: '1.8rem', fontWeight: '800', color: '#f59e0b', marginBottom: '4px' }}>&lt; 500ms</div>
              <div style={{ fontSize: '0.875rem', fontWeight: '600', color: 'var(--text-main)' }}>Live Socket Sync</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Instant room & token broadcasts</div>
            </div>
            <div className="card" style={{ padding: '20px', textAlign: 'center', borderTop: '3px solid #8b5cf6' }}>
              <div style={{ fontSize: '1.8rem', fontWeight: '800', color: '#8b5cf6', marginBottom: '4px' }}>Multi-Factor</div>
              <div style={{ fontSize: '0.875rem', fontWeight: '600', color: 'var(--text-main)' }}>Random Forest Model</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Pacing, delays, & emergency triage</div>
            </div>
          </div>
        </section>

        {/* Portal Cards Section */}
        <section style={{ maxWidth: '1100px', margin: '0 auto 80px', padding: '0 24px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '28px' }}>
            {/* Patient Portal Card */}
            <div className="card" style={{ padding: '36px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', border: '1px solid var(--border)' }}>
              <div>
                <div style={{
                  background: 'var(--primary-light)',
                  width: '56px',
                  height: '56px',
                  borderRadius: '14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '20px',
                }}>
                  <User color="var(--primary)" size={30} />
                </div>
                <h3 style={{ fontSize: '1.4rem', fontWeight: '700', marginBottom: '10px' }}>Patient Access Portal</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: 1.6, marginBottom: '24px' }}>
                  Schedule consultations with department specialists, track live waiting positions from any device, view transparent machine-learning ETA predictions, and perform self check-in upon hospital arrival.
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '28px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.88rem' }}>
                    <CheckCircle size={17} color="var(--primary)" /> Instant digital token generation
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.88rem' }}>
                    <CheckCircle size={17} color="var(--primary)" /> Live progress updates & room notifications
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.88rem' }}>
                    <CheckCircle size={17} color="var(--primary)" /> 1-Click self-check-in verification
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '12px' }}>
                <button className="btn-primary" style={{ flex: 1, padding: '12px' }} onClick={() => navigate('/patient/login')}>
                  Patient Sign In
                </button>
                <button className="btn-outline" style={{ flex: 1, padding: '12px' }} onClick={() => navigate('/patient/register')}>
                  Register
                </button>
              </div>
            </div>

            {/* Doctor Portal Card */}
            <div className="card" style={{ padding: '36px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', border: '1px solid #bfdbfe', background: '#ffffff' }}>
              <div>
                <div style={{
                  background: '#eff6ff',
                  width: '56px',
                  height: '56px',
                  borderRadius: '14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '20px',
                }}>
                  <Stethoscope color="#2563eb" size={30} />
                </div>
                <h3 style={{ fontSize: '1.4rem', fontWeight: '700', marginBottom: '10px' }}>Doctor Consultation Portal</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: 1.6, marginBottom: '24px' }}>
                  Access your assigned patient queue, attend patients called by hospital staff, and securely maintain consultation records from your dedicated doctor dashboard.
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '28px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.88rem' }}>
                    <CheckCircle size={17} color="#2563eb" /> View assigned patients and live queue
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.88rem' }}>
                    <CheckCircle size={17} color="#2563eb" /> Start consultations after patient call
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.88rem' }}>
                    <CheckCircle size={17} color="#2563eb" /> Record diagnosis and prescriptions
                  </div>
                </div>
              </div>
              <div>
                <button className="btn-primary" style={{ width: '100%', padding: '12px' }} onClick={() => navigate('/doctor/login')}>
                  Doctor Sign In
                </button>
              </div>
            </div>

            {/* Hospital Admin Portal Card */}
            <div className="card" style={{ padding: '36px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', border: '1px solid #cbd5e1', background: '#ffffff' }}>
              <div>
                <div style={{
                  background: '#f1f5f9',
                  width: '56px',
                  height: '56px',
                  borderRadius: '14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '20px',
                }}>
                  <Shield color="#0f172a" size={30} />
                </div>
                <h3 style={{ fontSize: '1.4rem', fontWeight: '700', marginBottom: '10px' }}>Hospital Admin Command Center</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: 1.6, marginBottom: '24px' }}>
                  Authorized clinical management cockpit: Call queue tokens, log real-time doctor delays, trigger emergency bypass events, manage no-shows and reinsertions, and monitor departmental operational velocity.
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '28px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.88rem' }}>
                    <CheckCircle size={17} color="var(--admin-accent)" /> 1-Click token call & consultation tracking
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.88rem' }}>
                    <CheckCircle size={17} color="var(--admin-accent)" /> Real-time emergency diversion override
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.88rem' }}>
                    <CheckCircle size={17} color="var(--admin-accent)" /> Comprehensive queue telemetry & audit trails
                  </div>
                </div>
              </div>
              <div>
                <button className="btn-admin" style={{ width: '100%', padding: '12px' }} onClick={() => navigate('/admin/login')}>
                  Access Admin Command Center
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" style={{ background: '#ffffff', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)', padding: '72px 24px' }}>
          <div style={{ maxWidth: '1140px', margin: '0 auto' }}>
            <div style={{ textAlign: 'center', marginBottom: '48px' }}>
              <div style={{ color: 'var(--primary)', fontWeight: '700', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px' }}>
                Key Innovations
              </div>
              <h2 style={{ fontSize: '2.2rem', fontWeight: '800' }}>Engineered for High-Velocity Healthcare</h2>
              <p style={{ color: 'var(--text-muted)', maxWidth: '640px', margin: '8px auto 0' }}>
                Combining queue theory, deterministic database transactions, and machine learning to optimize outpatient throughput.
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '24px' }}>
              <div className="card" style={{ padding: '28px' }}>
                <div style={{ background: 'var(--primary-light)', width: '44px', height: '44px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
                  <Sparkles size={22} color="var(--primary)" />
                </div>
                <h4 style={{ fontSize: '1.15rem', fontWeight: '700', marginBottom: '8px' }}>Random Forest ETA Prediction</h4>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                  Considers physician consultation velocity, elapsed consultation duration, peak hour congestion, and active hospital emergency delays.
                </p>
              </div>

              <div className="card" style={{ padding: '28px' }}>
                <div style={{ background: '#dcfce7', width: '44px', height: '44px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
                  <CheckCircle size={22} color="var(--success)" />
                </div>
                <h4 style={{ fontSize: '1.15rem', fontWeight: '700', marginBottom: '8px' }}>Contactless Self Check-In</h4>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                  Arrival verification ensures patients are physically present before tokens are called, eliminating empty room intervals and lost clinician time.
                </p>
              </div>

              <div className="card" style={{ padding: '28px' }}>
                <div style={{ background: '#fee2e2', width: '44px', height: '44px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
                  <AlertTriangle size={22} color="var(--danger)" />
                </div>
                <h4 style={{ fontSize: '1.15rem', fontWeight: '700', marginBottom: '8px' }}>Emergency Triage Preemption</h4>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                  Trauma and acute emergencies automatically recalibrate affected departmental schedules, broadcasting updated ETAs to waiting outpatients.
                </p>
              </div>

              <div className="card" style={{ padding: '28px' }}>
                <div style={{ background: '#e0f2fe', width: '44px', height: '44px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
                  <Activity size={22} color="var(--info)" />
                </div>
                <h4 style={{ fontSize: '1.15rem', fontWeight: '700', marginBottom: '8px' }}>Sub-Second Live Synchronization</h4>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                  WebSocket connections synchronize doctor actions directly with waiting room displays and mobile dashboards simultaneously.
                </p>
              </div>

              <div className="card" style={{ padding: '28px' }}>
                <div style={{ background: '#fef3c7', width: '44px', height: '44px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
                  <Users size={22} color="var(--warning)" />
                </div>
                <h4 style={{ fontSize: '1.15rem', fontWeight: '700', marginBottom: '8px' }}>Smart No-Show Recovery</h4>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                  Automatically skips absent patients to maintain workflow, with authorized reinsertion capability when the patient arrives.
                </p>
              </div>

              <div className="card" style={{ padding: '28px' }}>
                <div style={{ background: '#f1f5f9', width: '44px', height: '44px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
                  <ShieldCheck size={22} color="#0f172a" />
                </div>
                <h4 style={{ fontSize: '1.15rem', fontWeight: '700', marginBottom: '8px' }}>Relational Data Integrity</h4>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                  Strict PostgreSQL constraints with Prisma ORM prevent overbooking, duplicate tokens, and corrupted consultation records.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section id="how-it-works" style={{ maxWidth: '1140px', margin: '0 auto', padding: '72px 24px' }}>
          <div style={{ textAlign: 'center', marginBottom: '48px' }}>
            <div style={{ color: 'var(--primary)', fontWeight: '700', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px' }}>
              Workflow Journey
            </div>
            <h2 style={{ fontSize: '2.2rem', fontWeight: '800' }}>How MediQueue AI Optimizes Patient Flow</h2>
            <p style={{ color: 'var(--text-muted)', maxWidth: '640px', margin: '8px auto 0' }}>
              Four streamlined stages from initial booking to completed specialist consultation.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px' }}>
            {tourSteps.map((step, idx) => (
              <div key={idx} className="card" style={{ padding: '28px', position: 'relative' }}>
                <div style={{
                  fontSize: '0.75rem',
                  fontWeight: '800',
                  color: 'var(--primary)',
                  background: 'var(--primary-light)',
                  padding: '3px 10px',
                  borderRadius: '6px',
                  display: 'inline-block',
                  marginBottom: '14px',
                }}>
                  {step.badge}
                </div>
                <div style={{ marginBottom: '14px' }}>{step.icon}</div>
                <h4 style={{ fontSize: '1.1rem', fontWeight: '700', marginBottom: '8px' }}>{step.title}</h4>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>{step.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* About Section */}
        <section id="about" style={{ background: '#ffffff', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)', padding: '64px 24px' }}>
          <div style={{ maxWidth: '960px', margin: '0 auto', textAlign: 'center' }}>
            <div style={{ color: 'var(--primary)', fontWeight: '700', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px' }}>
              Our Philosophy
            </div>
            <h2 style={{ fontSize: '2.2rem', fontWeight: '800', marginBottom: '16px' }}>"Less Waiting, Better Care."</h2>
            <p style={{ fontSize: '1.05rem', color: 'var(--text-muted)', lineHeight: 1.7, marginBottom: '28px' }}>
              Hospital waiting rooms are historically stressful, congested, and unpredictable. Fixed appointment slots fail because medical consultations are inherently variable — some patients require five minutes, others thirty. MediQueue AI replaces static assumptions with an intelligent queue engine that continuously recalculates waiting positions and expected times whenever clinical conditions change.
            </p>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: 'var(--text-main)', fontWeight: '600', fontSize: '0.95rem' }}>
              <Stethoscope color="var(--primary)" size={20} /> Built for hospitals, ambulatory clinics, and diagnostic medical centers.
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section id="faq" style={{ maxWidth: '840px', margin: '0 auto', padding: '72px 24px' }}>
          <div style={{ textAlign: 'center', marginBottom: '40px' }}>
            <div style={{ color: 'var(--primary)', fontWeight: '700', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px' }}>
              Frequently Asked Questions
            </div>
            <h2 style={{ fontSize: '2rem', fontWeight: '800' }}>Patient & Operational Guidance</h2>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {faqs.map((faq, index) => {
              const isOpen = activeFaq === index;
              return (
                <div key={index} className="card" style={{ padding: '20px', cursor: 'pointer' }} onClick={() => setActiveFaq(isOpen ? null : index)}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h4 style={{ fontSize: '1rem', fontWeight: '600', color: isOpen ? 'var(--primary)' : 'var(--text-main)' }}>{faq.q}</h4>
                    <ChevronRight size={18} style={{ transform: isOpen ? 'rotate(90deg)' : 'none', transition: 'transform 0.2s ease', color: 'var(--text-muted)' }} />
                  </div>
                  {isOpen && (
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginTop: '12px', lineHeight: 1.6, borderTop: '1px solid var(--border)', paddingTop: '12px' }}>
                      {faq.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Interactive Tour Modal */}
      {isTourOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.75)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 100,
          padding: '20px',
        }}>
          <div className="card" style={{ maxWidth: '640px', width: '100%', padding: '36px', background: '#ffffff', borderRadius: '16px', boxShadow: 'var(--shadow-lg)', position: 'relative' }}>
            <button
              onClick={() => setIsTourOpen(false)}
              style={{ position: 'absolute', top: '16px', right: '16px', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
            >
              <X size={22} />
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
              <div style={{ background: 'var(--primary-light)', padding: '10px', borderRadius: '12px' }}>
                {tourSteps[activeTourStep].icon}
              </div>
              <div>
                <span style={{ fontSize: '0.75rem', fontWeight: '800', color: 'var(--primary)', textTransform: 'uppercase' }}>
                  {tourSteps[activeTourStep].badge}
                </span>
                <h3 style={{ fontSize: '1.25rem', fontWeight: '800', color: 'var(--text-main)' }}>
                  {tourSteps[activeTourStep].title}
                </h3>
              </div>
            </div>

            <p style={{ fontSize: '0.95rem', color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: '28px' }}>
              {tourSteps[activeTourStep].desc}
            </p>

            {/* Stepper Dots */}
            <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginBottom: '28px' }}>
              {tourSteps.map((_, i) => (
                <div
                  key={i}
                  onClick={() => setActiveTourStep(i)}
                  style={{
                    width: i === activeTourStep ? '28px' : '8px',
                    height: '8px',
                    borderRadius: '4px',
                    background: i === activeTourStep ? 'var(--primary)' : '#cbd5e1',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                  }}
                />
              ))}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button
                className="btn-outline"
                disabled={activeTourStep === 0}
                onClick={() => setActiveTourStep((prev) => Math.max(0, prev - 1))}
                style={{ padding: '8px 16px', fontSize: '0.85rem' }}
              >
                Previous Step
              </button>

              {activeTourStep < tourSteps.length - 1 ? (
                <button
                  className="btn-primary"
                  onClick={() => setActiveTourStep((prev) => Math.min(tourSteps.length - 1, prev + 1))}
                  style={{ padding: '8px 18px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  Next Innovation <ChevronRight size={16} />
                </button>
              ) : (
                <button
                  className="btn-primary"
                  onClick={() => {
                    setIsTourOpen(false);
                    navigate('/patient/login');
                  }}
                  style={{ padding: '8px 18px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  Try Patient Portal Now <ArrowRight size={16} />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Professional Footer */}
      <footer style={{ background: '#0f172a', color: '#cbd5e1', paddingTop: '56px', paddingBottom: '32px' }}>
        <div style={{ maxWidth: '1140px', margin: '0 auto', padding: '0 24px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '36px', marginBottom: '44px' }}>
            {/* Col 1 */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
                <Activity color="var(--primary)" size={24} />
                <span style={{ fontSize: '1.2rem', fontWeight: '800', color: '#ffffff' }}>MediQueue AI</span>
              </div>
              <p style={{ fontSize: '0.85rem', color: '#94a3b8', lineHeight: 1.6, marginBottom: '16px' }}>
                Intelligent outpatient appointment & real-time queue orchestration platform. Less Waiting, Better Care.
              </p>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: '#38bdf8' }}>
                <ShieldCheck size={16} /> Secure, Reliable, Smart Healthcare
              </div>
            </div>

            {/* Col 2 */}
            <div>
              <h5 style={{ color: '#ffffff', fontSize: '0.95rem', fontWeight: '700', marginBottom: '14px' }}>Patient Services</h5>
              <ul style={{ listStyle: 'none', fontSize: '0.85rem', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <li><a href="/patient/login" style={{ color: '#94a3b8' }}>Book Appointment</a></li>
                <li><a href="/patient/login" style={{ color: '#94a3b8' }}>Live Queue Tracker</a></li>
                <li><a href="/patient/login" style={{ color: '#94a3b8' }}>Self Check-In Portal</a></li>
                <li><a href="/patient/login" style={{ color: '#94a3b8' }}>Appointment History</a></li>
              </ul>
            </div>

            {/* Col 3 */}
            <div>
              <h5 style={{ color: '#ffffff', fontSize: '0.95rem', fontWeight: '700', marginBottom: '14px' }}>Clinical Operations</h5>
              <ul style={{ listStyle: 'none', fontSize: '0.85rem', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <li><a href="/admin/login" style={{ color: '#94a3b8' }}>Admin Command Center</a></li>
                <li><a href="/admin/login" style={{ color: '#94a3b8' }}>Consultation Room Calling</a></li>
                <li><a href="/admin/login" style={{ color: '#94a3b8' }}>Emergency Triage Diverter</a></li>
                <li><a href="/admin/login" style={{ color: '#94a3b8' }}>No-Show & Queue Reinsertion</a></li>
              </ul>
            </div>

            {/* Doctor Services */}
            <div>
              <h5 style={{ color: '#ffffff', fontSize: '0.95rem', fontWeight: '700', marginBottom: '14px' }}>Doctor Services</h5>
              <ul style={{ listStyle: 'none', fontSize: '0.85rem', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <li><a href="/doctor/login" style={{ color: '#94a3b8' }}>Doctor Sign In</a></li>
                <li><a href="/doctor/login" style={{ color: '#94a3b8' }}>Assigned Patient Queue</a></li>
                <li><a href="/doctor/login" style={{ color: '#94a3b8' }}>Consultation Records</a></li>
                <li><a href="/doctor/login" style={{ color: '#94a3b8' }}>Diagnosis & Prescriptions</a></li>
              </ul>
            </div>

            {/* Col 4 */}
            <div>
              <h5 style={{ color: '#ffffff', fontSize: '0.95rem', fontWeight: '700', marginBottom: '14px' }}>Emergency Assistance</h5>
              <p style={{ fontSize: '0.82rem', color: '#94a3b8', lineHeight: 1.5, marginBottom: '12px' }}>
                For critical or life-threatening emergencies, do not wait for OPD slots. Proceed immediately to the 24/7 Trauma Care Center.
              </p>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: '#f87171', fontWeight: '700', fontSize: '0.9rem' }}>
                <PhoneCall size={16} /> National Emergency: 112 / 911
              </div>
            </div>
          </div>

          <div style={{ borderTop: '1px solid #1e293b', paddingTop: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', fontSize: '0.8rem', color: '#64748b' }}>
            <div>
              © 2026 MediQueue AI Healthcare Systems. All rights reserved.
            </div>
            <div style={{ display: 'flex', gap: '18px' }}>
              <span>Privacy Policy</span>
              <span>Terms of Service</span>
              <span>HIPAA Compliance Architecture</span>
              <span>System Status</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
