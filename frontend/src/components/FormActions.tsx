import { Button } from './Button'

interface Props {
  submitLabel: string
  busy: boolean
  /** Shows a Cancel button when given. */
  onCancel?: () => void
}

export function FormActions({ submitLabel, busy, onCancel }: Props) {
  return (
    <div className="flex gap-x-2">
      <Button type="submit" disabled={busy}>{submitLabel}</Button>
      {onCancel && <Button variant="secondary" onClick={onCancel}>Cancel</Button>}
    </div>
  )
}
