import SlotButton from './SlotButton'
import { formatDate, openingHours } from '../../lib/planning'

function AdminPlanner({ week, planner }) {
  return (
    <div className="planner-scroll">
      <table className="planner">
        <thead>
          <tr>
            <td />
            {week.map((day) => (
              <th scope="col" key={day.dayLabel}>
                {day.dayLabel}
                <span>{formatDate(day.date)}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {openingHours.map((hour, hourIndex) => (
            <tr key={hour}>
              <th scope="row">{hour}h</th>
              {week.map((day) => (
                <td key={day.dayLabel}>
                  <SlotButton
                    day={day}
                    slot={day.slots[hourIndex]}
                    planner={planner}
                    isCompact
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default AdminPlanner
