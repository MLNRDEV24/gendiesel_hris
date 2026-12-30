import { Plus } from 'lucide-react'
import { Link } from 'react-router'
import { Checkbox } from './Fields'

interface Props {
  showInactive: boolean
  onShowInactive: (value: boolean) => void
  /** Text and route of the button that opens the create view; omit to hide it. */
  add?: { label: string; to: string }
}

/** The controls in a list card's header. */
export function ListActions({ showInactive, onShowInactive, add }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Checkbox label="Show inactive" checked={showInactive}
        onChange={(event) => onShowInactive(event.target.checked)} />
      {add && (
        <Link to={add.to}
          className="inline-flex items-center gap-x-2 rounded-lg border border-transparent bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary-hover focus:outline-hidden focus:ring-2 focus:ring-primary-focus">
          <Plus className="size-4" aria-hidden />
          {add.label}
        </Link>
      )}
    </div>
  )
}
