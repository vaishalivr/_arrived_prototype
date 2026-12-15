// The first non-empty record contains the column headings.
function parseRows(text) {
  const rows = []
  let row = []
  let field = ''
  let quoted = false
  const source = text.replace(/^\uFEFF/, '')

  function finishRow() {
    row.push(field)
    if (row.some((value) => value.trim())) rows.push(row)
    row = []
    field = ''
  }

  for (let index = 0; index < source.length; index += 1) {
    const character = source[index]
    if (character === '"') {
      if (quoted && source[index + 1] === '"') {
        field += '"'
        index += 1
      } else {
        quoted = !quoted
      }
    } else if (character === ',' && !quoted) {
      row.push(field)
      field = ''
    } else if ((character === '\n' || character === '\r') && !quoted) {
      finishRow()
      if (character === '\r' && source[index + 1] === '\n') index += 1
    } else {
      field += character
    }
  }

  if (quoted) throw new Error('The CSV contains an unfinished quoted field.')
  finishRow()
  return rows
}

// Legacy full-name lists and the walk-in form use a single name field.
// Keep the first word as first name and the remaining words as last name.
export function splitGuestName(name) {
  const [firstName = '', ...rest] = name.trim().split(/\s+/)
  return { firstName, lastName: rest.join(' ') }
}

export function parseGuestCsv(text) {
  const [headers = [], ...rows] = parseRows(text)
  const columns = headers.map((header) => header.trim().toLowerCase().replace(/[\s_-]+/g, ''))
  const firstColumn = columns.indexOf('firstname')
  const lastColumn = columns.indexOf('lastname')
  const nameColumn = columns.findIndex((column) => ['name', 'fullname', 'guestname'].includes(column))
  const emailColumn = columns.findIndex((column) => ['email', 'emailaddress'].includes(column))
  if (firstColumn < 0 && lastColumn < 0 && nameColumn < 0) {
    throw new Error('The CSV must include First name and Last name columns, or a Name column.')
  }
  return rows.map((row) => {
    const name = firstColumn >= 0 || lastColumn >= 0
      ? { firstName: (row[firstColumn] || '').trim(), lastName: (row[lastColumn] || '').trim() }
      : splitGuestName(row[nameColumn] || '')
    return { ...name, email: (row[emailColumn] || '').trim() }
  })
}

// Quote every cell so names, commas, quotes and line breaks round-trip safely.
export function attendanceCsv(guests, checkedIn, walkIns) {
  const rows = [
    ['First name', 'Last name', 'Email', 'Guest type', 'Checked in'],
    ...guests.map((guest, index) => [guest.firstName, guest.lastName, guest.email, 'Registered', checkedIn.has(index) ? 'Yes' : 'No']),
    ...walkIns.map((guest) => {
      const { firstName, lastName } = splitGuestName(guest.name)
      return [firstName, lastName, guest.email, 'Walk-in', 'Yes']
    }),
  ]
  return rows.map((row) => row.map((value) => {
    const text = String(value)
    // Keep spreadsheet applications from interpreting user-provided cells as formulas.
    const safe = /^[=+@\-\t\r\n]/.test(text) ? `'${text}` : text
    return `"${safe.replaceAll('"', '""')}"`
  }).join(',')).join('\r\n') + '\r\n'
}
