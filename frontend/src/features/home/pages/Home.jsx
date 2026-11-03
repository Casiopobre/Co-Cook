import { useState } from 'react'
import { WeekCalendar } from '../../planner/components/WeekCalendar'
import { DayMacrosSummary } from '../../planner/components/DayMacrosSummary'
import { AddMealModal } from '../../planner/components/AddMealModal'
import { useWeekPlan } from '../../planner/hooks/useWeekPlan'
import { toISODate } from '../../planner/utils/weekUtils'
import GroupMembers from '../../groups/components/GroupMembers'
import { useRemoveMealPlan } from '../../planner/hooks/useRemoveMealPlan'
import { EditQuantityModal } from '../../planner/components/EditQuantityModal'
import './Home.css'


export default function Home() {
  const [selectedDate, setSelectedDate] = useState(() => toISODate(new Date()))
  const [slotToFill, setSlotToFill] = useState(null) // null | { date, mealType }
  const { weekDates, weekPlan, isLoading } = useWeekPlan()
  const { mutate: removeMeal } = useRemoveMealPlan()
  const [editingEntry, setEditingEntry] = useState(null)

  const handleAddMeal = (date, mealType) => setSlotToFill({ date, mealType })

  if (isLoading) return <p>Cargando planificador...</p>

  return (
    <div>
      <WeekCalendar
        weekDates={weekDates}
        weekPlan={weekPlan}
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
        onAddMeal={handleAddMeal}
        onEditMeal={setEditingEntry}
        onRemoveMeal={removeMeal}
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