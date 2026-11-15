import { formatWeekRange } from '../utils/weekUtils'
import './WeekNav.css'

export function WeekNav({ weekDates, isCurrentWeek, onPrev, onNext, onToday }) {
  return (
    <div className="week-nav">
      <p className="week-nav__label" aria-live="polite">{formatWeekRange(weekDates)}</p>

      <div className="week-nav__buttons">
        <button type="button" className="week-nav__btn" onClick={onPrev} aria-label="Semana anterior">
          ‹
        </button>
        <button type="button" className="week-nav__btn" onClick={onNext} aria-label="Semana siguiente">
          ›
        </button>
        <button type="button" className="week-nav__today" onClick={onToday} disabled={isCurrentWeek}>
          Hoy
        </button>
      </div>
    </div>
  )
}