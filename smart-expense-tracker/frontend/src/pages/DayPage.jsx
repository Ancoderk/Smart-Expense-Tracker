import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { getExpensesByDate, createExpense } from '../api/expenses'
import styles from './DayPage.module.css'

const CATEGORIES = [
  'food', 'transport', 'rent', 'health',
  'shopping', 'entertainment', 'utilities', 'other'
]

export default function DayPage() {
  const { date } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [amount, setAmount]   = useState('')
  const [category, setCategory] = useState('food')
  const [note, setNote]       = useState('')
  const [showForm, setShowForm] = useState(false)

  const { data: expenses = [], isLoading } = useQuery({
    queryKey: ['expenses', date],
    queryFn: () => getExpensesByDate(date),
    staleTime: 1000 * 60 * 5,
  })

  const mutation = useMutation({
    mutationFn: createExpense,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses', date] })
      setAmount('')
      setNote('')
      setCategory('food')
      setShowForm(false)
    }
  })

  const handleSubmit = () => {
    if (!amount || isNaN(amount) || Number(amount) <= 0) return
    mutation.mutate({ amount: Number(amount), category, note: note || null })
  }

  const total = expenses.reduce((sum, e) => sum + e.amount, 0)
  // group expenses by category
const grouped = expenses.reduce((acc, expense) => {
  if (!acc[expense.category]) {
    acc[expense.category] = { 
      category: expense.category, 
      total: 0, 
      items: [] 
    }
  }
  acc[expense.category].total += expense.amount
  acc[expense.category].items.push(expense)
  return acc
}, {})

const groupedList = Object.values(grouped)

  return (
    <div className={styles.container}>

      {/* Header */}
      <div className={styles.header}>
        <button className={styles.backBtn} onClick={() => navigate('/')}>‹</button>
        <div>
          <p className={styles.headerTitle}>{date}</p>
          <p className={styles.headerSub}>daily expenses</p>
        </div>
        <div className={styles.headerTotal}>
          <span className={styles.totalLabel}>total</span>
          <span className={styles.totalAmount}>₹{total.toLocaleString()}</span>
        </div>
      </div>

      {/* List */}
      <div className={styles.list}>
        {isLoading && (
          <div className={styles.loadingWrapper}>
            <div className={styles.spinner}/>
            <p className={styles.loadingText}>loading...</p>
          </div>
        )}

        {!isLoading && expenses.length === 0 && (
          <div className={styles.emptyState}>
            <p className={styles.emptyEmoji}>🌸</p>
            <p className={styles.emptyText}>no expenses yet</p>
            <p className={styles.emptyHint}>tap + to add one</p>
          </div>
        )}

        {groupedList.map(group => (
  <div key={group.category} className={styles.card}>
    <div className={styles.cardLeft}>
      <span className={`${styles.categoryPill} ${styles[group.category]}`}>
        {group.category}
      </span>
      <span className={styles.note}>{group.items.length} items</span>
    </div>
    <span className={styles.amount}>₹{group.total.toLocaleString()}</span>
  </div>
))}
      </div>

      {/* FAB */}
      <button className={styles.fab} onClick={() => setShowForm(true)}>+</button>

      {/* Form backdrop + bottom sheet */}
      {showForm && (
        <div className={styles.backdrop} onClick={() => setShowForm(false)}>
          <div className={styles.form} onClick={e => e.stopPropagation()}>

            <div className={styles.formHandle}/>
            <h2 className={styles.formTitle}>add expense</h2>

            {/* Amount */}
            <div>
              <label className={styles.formLabel}>amount (₹)</label>
              <input
                type="number"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                placeholder="0"
                className={styles.formInput}
              />
            </div>

            {/* Category */}
            <div>
              <label className={styles.formLabel}>category</label>
              <div className={styles.pillGroup}>
                {CATEGORIES.map(cat => (
                  <button
                    key={cat}
                    onClick={() => setCategory(cat)}
                    className={`${styles.pill} ${category === cat ? styles.pillActive : ''}`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Note */}
            <div>
              <label className={styles.formLabel}>note (optional)</label>
              <input
                type="text"
                value={note}
                onChange={e => setNote(e.target.value)}
                placeholder="e.g. category and others' breakdown"
                className={styles.formInput}
              />
            </div>

            {/* Submit */}
            <button
              onClick={handleSubmit}
              disabled={mutation.isPending}
              className={styles.submitBtn}
            >
              {mutation.isPending ? 'saving...' : 'add expense'}
            </button>

          </div>
        </div>
      )}
    </div>
  )
}