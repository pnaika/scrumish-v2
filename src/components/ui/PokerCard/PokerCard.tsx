import React from 'react'
import { motion } from 'framer-motion'
import './PokerCard.css'

interface PokerCardProps {
  value: string | number
  selected?: boolean
  revealed?: boolean
  score?: string | number | null
  interactive?: boolean
  onClick?: () => void
  size?: 'sm' | 'md' | 'lg'
}

export const PokerCard: React.FC<PokerCardProps> = ({
  value,
  selected = false,
  revealed = false,
  score = null,
  interactive = false,
  onClick,
  size = 'md',
}) => {
  const isSpecial = value === '?' || value === '☕'

  return (
    <div
      className={`card-wrapper card--${size} ${interactive ? 'card--interactive' : ''} ${selected ? 'card--selected' : ''}`}
      onClick={interactive ? onClick : undefined}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      onKeyDown={interactive && onClick ? (e) => e.key === 'Enter' && onClick() : undefined}
    >
      <motion.div
        className="card-inner"
        animate={{ rotateY: revealed ? 180 : 0 }}
        transition={{ duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* Back face */}
        <div className="card-face card-back">
          <div className="card-back__pattern" />
          <div className="card-back__logo">S</div>
        </div>

        {/* Front face */}
        <div className="card-face card-front" style={{ rotateY: '180deg' } as React.CSSProperties}>
          <span className={`card-value ${isSpecial ? 'card-value--special' : ''}`}>
            {revealed ? (score !== null && score !== undefined ? score : '–') : value}
          </span>
        </div>
      </motion.div>
    </div>
  )
}

// Selectable card used in the picker row
export const SelectableCard: React.FC<{
  value: string | number
  selected: boolean
  onClick: () => void
}> = ({ value, selected, onClick }) => {
  const isSpecial = value === '?' || value === '☕'
  return (
    <button
      className={`selectable-card ${selected ? 'selectable-card--active' : ''}`}
      onClick={onClick}
      type="button"
    >
      <span className={`card-value ${isSpecial ? 'card-value--special' : ''}`}>{value}</span>
    </button>
  )
}
