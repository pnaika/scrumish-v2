import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card } from '@heroui/react'
import { useAuthStore } from '../../store/authStore'
import { GoogleSignInButton } from '../Auth'
import './HomePage.css'

const ROTATING_WORDS = [
  'SPECIFICITY',
  'POINT OF VIEW',
  'REUSABILITY',
  'INVOLVEMENT',
  'NEGOTIATION',
  'TRANSPARENCY',
]

const RotatingWord: React.FC = () => {
  const [index, setIndex] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((i) => (i + 1) % ROTATING_WORDS.length)
    }, 3000)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className="home-rotating-words">
      <span key={index} className="rotating-word">
        WE HELP ACHIEVE: {ROTATING_WORDS[index]}
      </span>
    </div>
  )
}

// Accordion FAQ item
const FaqItem: React.FC<{ question: string; answer: string }> = ({ question, answer }) => {
  const [open, setOpen] = useState(false)
  return (
    <div className={`faq-item ${open ? 'faq-item--open' : ''}`}>
      <button className="faq-question" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span>{question}</span>
        <span className="faq-chevron">{open ? '▲' : '▼'}</span>
      </button>
      {open && <p className="faq-answer">{answer}</p>}
    </div>
  )
}

export const HomePage: React.FC = () => {
  const user = useAuthStore((s) => s.user)
  const navigate = useNavigate()

  return (
    <div className="home-page-container">
      {/* Hero */}
      <section className="home-hero">
        <h1 className="home-hero-title">THE SCRUMMISH</h1>
        <p className="home-hero-subtitle">For better sprint planning</p>
        <RotatingWord />
        {user ? (
          <Button
            color="primary"
            size="lg"
            className="home-hero-btn"
            onPress={() => navigate('/dashboard')}
          >
            GO TO DASHBOARD
          </Button>
        ) : (
          <>
            <Button
              variant="bordered"
              size="lg"
              className="home-hero-btn"
              onPress={() => scrollToSection('features')}
            >
              LEARN MORE
            </Button>
            <div className="home-signin-area">
              <GoogleSignInButton />
            </div>
          </>
        )}
      </section>

      {/* Scrum explanation */}
      <section id="features" className="home-scrum-section">
        <h2>Scrum is a framework for developing and sustaining complex products.</h2>
        <p>
          The Scrummish helps your team practice agile rituals more effectively — from
          collaborative story pointing with planning poker to structured retrospectives that
          drive real improvement. No configuration needed. Just create a session and share
          the link.
        </p>
      </section>

      {/* Features */}
      <section id="app-features" className="home-features-section">
        <h2>Features</h2>
        <div className="home-features-grid">
          <Card className="home-feature-card">
            <div className="home-feature-card__icon">🃏</div>
            <div className="home-feature-card__title">Planning Poker</div>
            <p className="home-feature-card__desc">
              Real-time collaborative story pointing with Fibonacci, semi-Fibonacci, and
              sequence decks. Reveal all at once to eliminate anchoring bias.
            </p>
          </Card>
          <Card className="home-feature-card">
            <div className="home-feature-card__icon">📋</div>
            <div className="home-feature-card__title">Retro Board</div>
            <p className="home-feature-card__desc">
              4-column retrospective board with teal sticky notes, upvote/downvote reactions,
              inline editing, and drag-and-drop between columns.
            </p>
          </Card>
          <Card className="home-feature-card">
            <div className="home-feature-card__icon">⚡</div>
            <div className="home-feature-card__title">Real-time Sync</div>
            <p className="home-feature-card__desc">
              Powered by Firebase — every vote, note, and reaction appears instantly for all
              participants. No refreshing required.
            </p>
          </Card>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="home-howitworks-section">
        <h2>How It Works</h2>
        <div className="home-howitworks-steps">
          <div className="home-howitworks-step">
            <div className="home-howitworks-step__num">1</div>
            <div className="home-howitworks-step__title">Sign In</div>
            <p className="home-howitworks-step__desc">
              Sign in with Google to create and manage your sessions.
            </p>
          </div>
          <div className="home-howitworks-step">
            <div className="home-howitworks-step__num">2</div>
            <div className="home-howitworks-step__title">Create a Session</div>
            <p className="home-howitworks-step__desc">
              Set up a poker session or retro board in seconds from your dashboard.
            </p>
          </div>
          <div className="home-howitworks-step">
            <div className="home-howitworks-step__num">3</div>
            <div className="home-howitworks-step__title">Share the Link</div>
            <p className="home-howitworks-step__desc">
              Paste the link in your team chat. Anyone with the link can join instantly.
            </p>
          </div>
          <div className="home-howitworks-step">
            <div className="home-howitworks-step__num">4</div>
            <div className="home-howitworks-step__title">Plan Together</div>
            <p className="home-howitworks-step__desc">
              Vote, reveal, discuss, and iterate — all in real time.
            </p>
          </div>
        </div>
      </section>

      {/* About */}
      <section className="home-about-section">
        <img
          src="/images/prashanth-naika.jpg"
          alt="Prashanth Naika"
          className="home-about-photo"
        />
        <div className="home-about-text">
          <h2>About the Developer</h2>
          <p>
            The Scrummish was built by Prashanth Naika, a software engineer passionate about
            making agile ceremonies more effective and enjoyable for distributed teams.
            Built with React, Firebase, and a love for clean UX.
          </p>
        </div>
      </section>

      {/* FAQs */}
      <section id="faqs" className="home-faqs-section">
        <h2>Frequently Asked Questions</h2>
        <div className="home-faqs-list">
          {[
            {
              q: 'Do I need an account to join a session?',
              a: 'No — anyone with the link can join a poker or retro session. An account (Google sign-in) is only needed to create and manage sessions.',
            },
            {
              q: 'How many sessions can I create?',
              a: 'You can have up to 2 story pointing sessions and 2 retrospective sessions active at a time. Delete an old one to create a new one.',
            },
            {
              q: 'What pointing scales are supported?',
              a: 'Fibonacci (1, 2, 3, 5, 8, 13…), Semi-Fibonacci, Sequential (1, 2, 3, 4…), and Multiples of 3 (3, 6, 9, 12…).',
            },
            {
              q: 'Can remote teams use this?',
              a: 'Absolutely. The Scrummish is built for distributed teams — share the session link in your Slack, Teams, or Zoom chat and everyone can join instantly.',
            },
            {
              q: 'Is it free?',
              a: 'Yes, completely free. No sign-up wall, no credit card, no ads.',
            },
            {
              q: 'How does real-time sync work?',
              a: 'Sessions are powered by Firebase Realtime Database. Every vote, note, and reaction syncs instantly across all connected participants.',
            },
          ].map(({ q, a }) => (
            <FaqItem key={q} question={q} answer={a} />
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="home-footer">
        <div className="home-footer-grid">
          <div className="home-footer-col">
            <h4>Getting Started</h4>
            <ul>
              <li><a href="#">Sign In</a></li>
              <li><a href="#">Create a Session</a></li>
              <li><a href="#">Share a Link</a></li>
            </ul>
          </div>
          <div className="home-footer-col">
            <h4>Learn</h4>
            <ul>
              <li><a href="#">What is Scrum?</a></li>
              <li><a href="#">Planning Poker</a></li>
              <li><a href="#">Retrospectives</a></li>
            </ul>
          </div>
          <div className="home-footer-col">
            <h4>Company</h4>
            <ul>
              <li><a href="#">About</a></li>
              <li><a href="#">Contact</a></li>
              <li><a href="#">Privacy Policy</a></li>
            </ul>
          </div>
        </div>
        <div className="home-footer-bottom">
          © {new Date().getFullYear()} The Scrummish. All rights reserved.
        </div>
      </footer>
    </div>
  )
}
