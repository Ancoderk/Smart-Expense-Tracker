import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getBudgets, setBudget, updateBudget, deleteBudget } from '../api/budget'
import styles from './BudgetModal.module.css'

const CATEGORIES = [
  'food', 'transport', 'rent', 'health',
  'shopping', 'entertainment', 'utilities', 'other'
]

// current month and year as defaults
const now       = new Date()
const CUR_MONTH = now.getMonth() + 1  // getMonth() is 0-based
const CUR_YEAR  = now.getFullYear()

export default function BudgetModal({ onClose }) {
  const queryClient = useQueryClient()

  // form state
  const [category, setCategory] = useState(null)
  // null = overall monthly limit
  const [amount,   setAmount]   = useState('')
  const [month,    setMonth]    = useState(CUR_MONTH)
  const [year,     setYear]     = useState(CUR_YEAR)
  const [editingId, setEditingId] = useState(null)
  // editingId = which limit is being edited
  // null = creating new limit

  const [funnyMsg, setFunnyMsg] = useState('')
  // stores funny message from backend to show user

  // ---- FETCH ALL EXISTING LIMITS ----
  const { data: budgets = [], isLoading } = useQuery({
    queryKey: ['budgets'],
    queryFn : getBudgets,
    // React Query caches this — won't refetch unless invalidated
  })

  // ---- SET NEW LIMIT ----
  const setMutation = useMutation({
    mutationFn: (data) => setBudget(data),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['budgets'] })
      // invalidate → forces React Query to refetch budgets list
      setFunnyMsg(res.message)  // show funny message
      resetForm()
    }
  })

  // ---- UPDATE EXISTING LIMIT ----
  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => updateBudget(id, data),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['budgets'] })
      setFunnyMsg(res.message)
      resetForm()
    }
  })

  // ---- DELETE LIMIT ----
  const deleteMutation = useMutation({
    mutationFn: (id) => deleteBudget(id),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['budgets'] })
      setFunnyMsg(res.message)
    }
  })

  const resetForm = () => {
    setAmount('')
    setCategory(null)
    setEditingId(null)
    setMonth(CUR_MONTH)
    setYear(CUR_YEAR)
  }

  const handleEdit = (budget) => {
    // prefill form with existing budget data
    setEditingId(budget.id)
    setCategory(budget.category)
    setAmount(String(budget.amount))
    setMonth(budget.month || CUR_MONTH)
    setYear(budget.year  || CUR_YEAR)
    setFunnyMsg('')
  }

  const handleSubmit = () => {
    if (!amount || isNaN(amount) || Number(amount) <= 0) return

    const data = {
      category: category,      // null = overall
      amount  : Number(amount),
      month   : month,
      year    : year
    }

    if (editingId) {
      // editing existing → PUT request
      updateMutation.mutate({ id: editingId, data: { amount: Number(amount) } })
    } else {
      // creating new → POST request
      setMutation.mutate(data)
    }
  }

  const isPending = setMutation.isPending || updateMutation.isPending

  return (
    <div className={styles.backdrop} onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        {/* stop propagation → clicking inside modal doesn't close it */}

        {/* Header */}
        <div className={styles.header}>
          <h2 className={styles.title}>💰 budget limits</h2>
          <button className={styles.closeBtn} onClick={onClose}>✕</button>
        </div>

        {/* Funny message banner */}
        {funnyMsg && (
          <div className={styles.funnyMsg}>
            {funnyMsg}
          </div>
        )}

        {/* Form */}
        <div className={styles.form}>

          {/* Category selector */}
          <label className={styles.label}>category</label>
          <div className={styles.pillGroup}>
            <button
              className={`${styles.pill} ${category === null ? styles.pillActive : ''}`}
              onClick={() => setCategory(null)}
            >
              overall
            </button>
            {CATEGORIES.map(cat => (
              <button
                key={cat}
                className={`${styles.pill} ${category === cat ? styles.pillActive : ''}`}
                onClick={() => setCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Amount input */}
          <label className={styles.label}>limit amount (₹)</label>
          <input
            type="number"
            value={amount}
            onChange={e => setAmount(e.target.value)}
            placeholder="e.g. 5000"
            className={styles.input}
          />

          {/* Month + Year — only show when creating new */}
          {!editingId && (
            <div className={styles.row}>
              <div className={styles.halfField}>
                <label className={styles.label}>month</label>
                <select
                  value={month}
                  onChange={e => setMonth(Number(e.target.value))}
                  className={styles.input}
                >
                  {Array.from({ length: 12 }, (_, i) => (
                    <option key={i+1} value={i+1}>
                      {new Date(2024, i).toLocaleString('default', { month: 'long' })}
                    </option>
                  ))}
                </select>
              </div>
              <div className={styles.halfField}>
                <label className={styles.label}>year</label>
                <input
                  type="number"
                  value={year}
                  onChange={e => setYear(Number(e.target.value))}
                  className={styles.input}
                  min={2024}
                  max={2030}
                />
              </div>
            </div>
          )}

          {/* Submit button */}
          <button
            onClick={handleSubmit}
            disabled={isPending}
            className={styles.submitBtn}
          >
            {isPending ? 'saving...' : editingId ? 'update limit' : 'set limit'}
          </button>

          {/* Cancel edit */}
          {editingId && (
            <button onClick={resetForm} className={styles.cancelBtn}>
              cancel edit
            </button>
          )}
        </div>

        {/* Existing limits list */}
        <div className={styles.limitsList}>
          <h3 className={styles.listsTitle}>your limits</h3>

          {isLoading && <p className={styles.hint}>loading...</p>}

          {!isLoading && budgets.length === 0 && (
            <p className={styles.hint}>no limits set yet 🌸</p>
          )}

          {budgets.map(budget => (
            <div key={budget.id} className={styles.limitRow}>
              <div className={styles.limitInfo}>
                <span className={styles.limitName}>
                  {budget.category || 'overall'}
                </span>
                <span className={styles.limitAmount}>
                  ₹{budget.amount.toLocaleString()}
                </span>
              </div>
              <div className={styles.limitActions}>
                <button
                  className={styles.editBtn}
                  onClick={() => handleEdit(budget)}
                >
                  edit
                </button>
                <button
                  className={styles.deleteBtn}
                  onClick={() => deleteMutation.mutate(budget.id)}
                >
                  delete
                </button>
              </div>
            </div>
          ))}
        </div>

      </div>
    </div>
  )
}