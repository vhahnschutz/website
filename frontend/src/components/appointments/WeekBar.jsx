import Icon from '../Icon'
import { addDays, formatDate } from '../../lib/planning'

function WeekBar({ weekStart, onShift }) {
  return (
    <div className="week-bar">
      <button
        type="button"
        className="icon-btn"
        aria-label="Semaine précédente"
        onClick={() => onShift(-7)}
      >
        <Icon name="previous" />
      </button>
      <h2 aria-live="polite">
        Semaine du {formatDate(weekStart)} au {formatDate(addDays(weekStart, 6))}
      </h2>
      <button
        type="button"
        className="icon-btn"
        aria-label="Semaine suivante"
        onClick={() => onShift(7)}
      >
        <Icon name="next" />
      </button>
    </div>
  )
}

export default WeekBar
