import { Button } from './Button'

interface Props {
  isActive: boolean
  onEdit: () => void
  onDeactivate: () => void
  onRestore: () => void
}

export function RowActions({ isActive, onEdit, onDeactivate, onRestore }: Props) {
  return (
    <div className="flex gap-x-2">
      <Button variant="secondary" size="sm" onClick={onEdit}>Edit</Button>
      {isActive ? (
        <Button variant="danger" size="sm" onClick={onDeactivate}>Deactivate</Button>
      ) : (
        <Button variant="secondary" size="sm" onClick={onRestore}>Restore</Button>
      )}
    </div>
  )
}
