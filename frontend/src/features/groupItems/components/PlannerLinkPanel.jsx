import { SegmentedControl } from '../../../components/ui/SegmentedControl'
import { WEEK_OPTIONS } from '../utils/suggestionRange'
import './PlannerLinkPanel.css'

export function PlannerLinkPanel({ link }) {
  return (
    <div className="planner-link">
      <div className="planner-link__main">
        <label className="planner-link__switch">
          <input
            type="checkbox"
            role="switch"
            className="planner-link__input"
            checked={link.enabled}
            onChange={(e) => link.setEnabled(e.target.checked)}
          />
          <span className="planner-link__track" aria-hidden="true" />
          Vincular con el planificador
        </label>
        <p className="planner-link__hint">
          {link.enabled
            ? 'Se muestra lo que falta para las comidas que te quedan por cocinar, descontando la despensa y lo que ya has apuntado.'
            : 'Desactivado: solo ves lo que has apuntado a mano. Tus comidas planificadas no se tienen en cuenta.'}
        </p>
      </div>

      {link.enabled && (
        <div className="planner-link__weeks">
          <SegmentedControl
            label="Semanas que se tienen en cuenta"
            options={WEEK_OPTIONS}
            value={link.weeks}
            onChange={link.setWeeks}
          />
        </div>
      )}
    </div>
  )
}