import React from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuthStore } from '../../store/authStore'
import { GoogleSignInButton } from '../Auth'
import { Button } from '../ui/Button'
import './HomePage.css'

export const HomePage: React.FC = () => {
  const user = useAuthStore((s) => s.user)
  const navigate = useNavigate()

  return (
    <div className="home">
      <nav className="home-nav">
        <span className="home-nav__brand">
          <em>Scrumish</em>
        </span>
        {user ? (
          <Button variant="primary" onClick={() => navigate('/dashboard')}>
            Go to Dashboard
          </Button>
        ) : null}
      </nav>

      <main className="home-main">
        <motion.div
          className="home-hero"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="home-badge">Agile Planning Tools</div>
          <h1 className="home-title">
            Plan sprints.<br />
            <em>Together.</em>
          </h1>
          <p className="home-subtitle">
            Real-time story pointing with planning poker and collaborative retrospective boards.
            No setup. Just share a link.
          </p>

          {user ? (
            <Button variant="primary" size="lg" onClick={() => navigate('/dashboard')}>
              Open Dashboard →
            </Button>
          ) : (
            <GoogleSignInButton />
          )}
        </motion.div>

        <motion.div
          className="home-features"
          initial={{ opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.15 }}
        >
          <FeatureCard
            icon="🃏"
            title="Planning Poker"
            description="Real-time collaborative card sessions with Fibonacci, semi-Fibonacci, and sequence decks. Reveal all at once, see stats instantly."
          />
          <FeatureCard
            icon="📋"
            title="Retro Board"
            description="4-column retrospective board with sticky notes, upvote/downvote reactions, inline editing, and drag-and-drop between columns."
          />
          <FeatureCard
            icon="⚡"
            title="Real-time"
            description="Powered by Firebase — every update appears instantly for all participants. No refreshing required."
          />
        </motion.div>
      </main>
    </div>
  )
}

const FeatureCard: React.FC<{ icon: string; title: string; description: string }> = ({
  icon,
  title,
  description,
}) => (
  <div className="feature-card">
    <div className="feature-card__icon">{icon}</div>
    <h3 className="feature-card__title">{title}</h3>
    <p className="feature-card__desc">{description}</p>
  </div>
)
