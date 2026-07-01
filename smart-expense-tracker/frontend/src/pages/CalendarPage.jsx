import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Calendar from '../components/Calendar'
import styles from './CalendarPage.module.css'
import { useAuth } from '../context/AuthContext'
import BudgetModal from '../components/BudgetModal'

const today = new Date().toISOString().split('T')[0]


export default function CalendarPage() {
  const [showBudget, setShowBudget] = useState(false)
  const [selectedDate, setSelectedDate] = useState(today)
  const navigate = useNavigate()
  const { user, logout } = useAuth()   

  const handleDateSelect = (date) => {
    setSelectedDate(date)
    navigate(`/day/${date}`)
  }

  return (
    <div className={styles.container}>

      
      <div className={styles.header}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          <div>
            <h1 className={styles.title}>Smart Expense Tracker 🌸</h1>
            <p className={styles.subtitle}>hi {user?.username}! tap a date</p>
          </div>
          <button
            onClick={logout}
            style={{
              background: 'none',
              border: '1.5px solid #fce7f3',
              borderRadius: '1rem',
              padding: '0.5rem 1rem',
              color: '#f472b6',
              cursor: 'pointer',
              fontSize: '0.875rem'
            }}
          >
            logout
          </button>
        </div>
      </div>

      <Calendar selectedDate={selectedDate} onSelectDate={handleDateSelect} />
      <button
  className={styles.budgetFab}
  onClick={() => setShowBudget(true)}
  title="set expense limits"
>
  💰
</button>

{/* Budget modal */}
{showBudget && (
  <BudgetModal onClose={() => setShowBudget(false)} />
)}
    </div>
  )
}