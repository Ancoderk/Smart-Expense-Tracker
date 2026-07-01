import { useState } from 'react'
import styles from './Calendar.module.css'

const DAYS   = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['January','February','March','April','May','June',
                'July','August','September','October','November','December']

export default function Calendar({ selectedDate, onSelectDate }) {
  const today = new Date()
  const [viewDate, setViewDate] = useState(new Date())

  const year  = viewDate.getFullYear()
  const month = viewDate.getMonth()

  const firstDay    = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const allCells    = [...Array(firstDay).fill(null),
                       ...Array.from({ length: daysInMonth }, (_, i) => i + 1)]

  const prevMonth = () => setViewDate(new Date(year, month - 1, 1))
  const nextMonth = () => setViewDate(new Date(year, month + 1, 1))

  const formatDate = (day) => {
    const m = String(month + 1).padStart(2, '0')
    const d = String(day).padStart(2, '0')
    return `${year}-${m}-${d}`
  }

  const isToday = (day) =>
    day === today.getDate() &&
    month === today.getMonth() &&
    year === today.getFullYear()

  const isSelected = (day) => formatDate(day) === selectedDate

  // builds the className for each date button
  const dateBtnClass = (day) => {
    if (isSelected(day)) return `${styles.dateBtn} ${styles.selected}`
    if (isToday(day))    return `${styles.dateBtn} ${styles.today}`
    return styles.dateBtn
  }

  return (
    <div className={styles.wrapper}>

      {/* Header */}
      <div className={styles.header}>
        <button className={styles.navBtn} onClick={prevMonth}>‹</button>
        <h2 className={styles.monthTitle}>{MONTHS[month]} {year}</h2>
        <button className={styles.navBtn} onClick={nextMonth}>›</button>
      </div>

      {/* Day labels */}
      <div className={styles.dayLabels}>
        {DAYS.map(d => (
          <div key={d} className={styles.dayLabel}>{d}</div>
        ))}
      </div>

      {/* Date grid */}
      <div className={styles.grid}>
        {allCells.map((day, i) => (
          <div key={i} className={styles.cell}>
            {day && (
              <button
                className={dateBtnClass(day)}
                onClick={() => onSelectDate(formatDate(day))}
              >
                {day}
              </button>
            )}
          </div>
        ))}
      </div>

    </div>
  )
}