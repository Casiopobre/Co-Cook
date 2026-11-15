import { useState } from 'react'
import { WeekCalendar } from '../../planner/components/WeekCalendar'
import { DayMacrosSummary } from '../../planner/components/DayMacrosSummary'
import { AddMealModal } from '../../planner/components/AddMealModal'
import { useWeekPlan } from '../../planner/hooks/useWeekPlan'
import { addDays, getMonday, getWeekDates, toISODate } from '../../planner/utils/weekUtils'
import GroupMembers from '../../groups/components/GroupMembers'
import { useRemoveMealPlan } from '../../planner/hooks/useRemoveMealPlan'
import { EditQuantityModal } from '../../planner/components/EditQuantityModal'
import { WeekNav } from '../../planner/components/WeekNav'
import './Home.css'


export default function Home() {
  const [weekStart, setWeekStart] = useState(() => getMonday(new Date()))
  const [selectedDate, setSelectedDate] = useState(() => toISODate(new Date()))
  const [slotToFill, setSlotToFill] = useState(null)
  const [editingEntry, setEditingEntry] = useState(null)

  const { weekDates, weekPlan, isLoading, isError, refetch } = useWeekPlan(weekStart)
  const { mutate: removeMeal } = useRemoveMealPlan()

  const isCurrentWeek = toISODate(weekStart) === toISODate(getMonday(new Date()))

  // Al cambiar de semana se selecciona hoy (si está en ella) o su lunes
  const goToWeek = (monday) => {
    setWeekStart(monday)
    const dates = getWeekDates(monday).map(toISODate)
    const today = toISODate(new Date())
    setSelectedDate(dates.includes(today) ? today : dates[0])
  }

  const handleAddMeal = (date, mealType) => setSlotToFill({ date, mealType })

  const handleRemoveMeal = (entry) => {
    if (
      entry.cooked &&
      !window.confirm(
        'Esta comida está marcada como cocinada. Quitarla no devuelve lo descontado a la despensa: ' +
          'para recuperarlo, desmárcala antes. ¿Quitarla igualmente?'
      )
    ) {
      return
    }
    removeMeal(entry.id)
  }

  return (
    <div className="home">
      <WeekNav
        weekDates={weekDates}
        isCurrentWeek={isCurrentWeek}
        onPrev={() => goToWeek(addDays(weekStart, -7))}
        onNext={() => goToWeek(addDays(weekStart, 7))}
        onToday={() => goToWeek(getMonday(new Date()))}
      />

      {isError && (
        <p role="alert" className="alert alert--error">
          No se pudo cargar esta semana.{' '}
          <button type="button" className="home__retry" onClick={() => refetch()}>
            Reintentar
          </button>
        </p>
      )}

      <WeekCalendar
        weekDates={weekDates}
        weekPlan={weekPlan}
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
        onAddMeal={handleAddMeal}
        onEditMeal={setEditingEntry}
        onRemoveMeal={handleRemoveMeal}
        loading={isLoading}
      />

      <div className="home__bottom">
        <DayMacrosSummary selectedDate={selectedDate} dayPlan={weekPlan[selectedDate]} />
        <GroupMembers />
      </div>

      {slotToFill && (
        <AddMealModal
          date={slotToFill.date}
          mealType={slotToFill.mealType}
          onClose={() => setSlotToFill(null)}
        />
      )}

      {editingEntry && (
        <EditQuantityModal entry={editingEntry} onClose={() => setEditingEntry(null)} />
      )}
    </div>
  )
}