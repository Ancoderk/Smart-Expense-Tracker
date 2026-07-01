const CATEGORY_COLORS = {
  food:          'bg-orange-100 text-orange-500',
  transport:     'bg-blue-100 text-blue-500',
  rent:          'bg-purple-100 text-purple-500',
  health:        'bg-green-100 text-green-500',
  shopping:      'bg-pink-100 text-pink-500',
  entertainment: 'bg-yellow-100 text-yellow-500',
  utilities:     'bg-gray-100 text-gray-500',
  other:         'bg-rose-100 text-rose-500',
}

export default function ExpenseList({ expenses, isLoading }) {
  

  if (isLoading) return (
    <div className="flex flex-col items-center py-8 gap-2">
      <div className="w-6 h-6 rounded-full border-2 border-pink-300 
                      border-t-pink-500 animate-spin"/>
      <p className="text-pink-300 text-sm">loading...</p>
    </div>
  )

  if (!expenses || expenses.length === 0) return (
    <div className="text-center text-pink-200 py-8">
      <p className="text-4xl mb-2">🌸</p>
      <p className="text-sm">no expenses for this day</p>
    </div>
  )

  const total = expenses.reduce((sum, e) => sum + e.amount, 0)

  return (
    <div className="space-y-3">
      <div className="bg-pink-50 rounded-2xl p-4 flex justify-between items-center">
        <span className="text-pink-300 text-sm">total</span>
        <span className="text-pink-500 font-semibold text-lg">
          ₹{total.toLocaleString()}
        </span>
      </div>

      {expenses.map(expense => (
        <div
          key={expense.id}
          className="bg-white rounded-2xl p-4 flex items-center 
                     justify-between shadow-sm"
        >
          <div className="flex items-center gap-3">
            <span className={`text-xs px-3 py-1 rounded-full font-medium
              ${CATEGORY_COLORS[expense.category] || 'bg-gray-100 text-gray-500'}`}>
              {expense.category}
            </span>
            {expense.note && (
              <span className="text-gray-400 text-sm">{expense.note}</span>
            )}
          </div>
          <span className="text-gray-700 font-medium">₹{expense.amount}</span>
        </div>
      ))}
    </div>
  )
}