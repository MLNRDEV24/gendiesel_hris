import { Plus, Save } from 'lucide-react'
import { Button } from './Button'

interface Props {
  /** True when saving an existing record rather than adding one. */
  editing: boolean
  submitLabel: string
  busy: boolean
  /** Shows a Cancel button when given. */
  onCancel?: () => void
}

export function FormActions({ editing, submitLabel, busy, onCancel }: Props) {
  return (
    <div className="flex gap-x-2">
      <Button type="submit" disabled={busy}>
        {editing ? <Save className="size-4" aria-hidden /> : <Plus className="size-4" aria-hidden />}
        {submitLabel}
      </Button>
      {onCancel && <Button variant="secondary" onClick={onCancel}>Cancel</Button>}
    </div>
  )
}
