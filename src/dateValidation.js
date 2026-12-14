export function eventDateError(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return 'Please enter a valid event date.'
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(0)
  date.setFullYear(year, month - 1, day)
  date.setHours(0, 0, 0, 0)
  if (year < 1 || date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return 'Please enter a valid event date.'
  }
  return year < 2020 ? 'Only dates after 2020 are allowed.' : ''
}
