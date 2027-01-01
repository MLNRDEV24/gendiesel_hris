import { Archive, Pencil, RotateCcw } from 'lucide-react'
import { Button } from './Button'

interface Props {
  isActive: boolean
  /** Hides deactivate and restore. */
  locked?: boolean
  onEdit: () => void
  onDeactivate: () => void
  onRestore: () => void
}

/** Icons only until the screen is wide enough for the words as well. */
export function RowActions({ isActive, locked = false, onEdit, onDeactivate, onRestore }: Props) {
  return (
    <div className="flex gap-x-2">
      <Button variant="secondary" size="sm" onClick={onEdit} title="Edit">
        <Pencil className="size-3.5" aria-hidden />
        <span className="sr-only xl:not-sr-only">Edit</span>
      </Button>
      {locked ? null : isActive ? (
        <Button variant="danger" size="sm" onClick={onDeactivate} title="Deactivate">
          <Archive className="size-3.5" aria-hidden />
          <span className="sr-only xl:not-sr-only">Deactivate</span>
        </Button>
      ) : (
        <Button variant="secondary" size="sm" onClick={onRestore} title="Restore">
          <RotateCcw className="size-3.5" aria-hidden />
          <span className="sr-only xl:not-sr-only">Restore</span>
        </Button>
      )}
    </div>
  )
}
