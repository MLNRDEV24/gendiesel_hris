/** The active records as drop-down choices, plus the current one if it has since been deactivated. */
export function choices(items: { id: string; name: string }[], currentId?: string, currentName?: string) {
  const options = items.map(({ id, name }) => ({ value: id, label: name }))
  if (currentId && !options.some((o) => o.value === currentId)) {
    options.unshift({ value: currentId, label: `${currentName} (inactive)` })
  }
  return options
}
