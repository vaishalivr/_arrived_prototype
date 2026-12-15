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
  const normalizeHeader = (header) => header.trim().toLowerCase().replace(/[\s_-]+/g, '')
  const columns = headers.map(normalizeHeader)
  const requiredHeaders = [
    'Contact Email Address',
    'How many are attending including yourself?',
    'Full Name',
    'Phone number',
    'Any Comments',
  ]
  const missingHeaders = requiredHeaders.filter((header) => !columns.includes(normalizeHeader(header)))
  if (missingHeaders.length) {
    throw new Error(`The CSV is missing required columns: ${missingHeaders.join(', ')}.`)
  }
  const nameColumn = columns.indexOf(normalizeHeader('Full Name'))
  const emailColumn = columns.indexOf(normalizeHeader('Contact Email Address'))
  const commentsColumn = columns.indexOf(normalizeHeader('Any Comments'))
  const countColumn = columns.indexOf(normalizeHeader('How many are attending including yourself?'))
  return rows.map((row) => {
    const parsedCount = Number((row[countColumn] || '').trim())
    const partySize = Number.isSafeInteger(parsedCount) && parsedCount > 0 ? parsedCount : 1
    const name = splitGuestName(row[nameColumn] || '')
    return { ...name, partySize, arrivalCount: partySize, email: (row[emailColumn] || '').trim(), comments: (row[commentsColumn] || '').trim() }
  })
}

// Quote every cell so names, commas, quotes and line breaks round-trip safely.
export function attendanceCsv(guests, checkedIn, walkIns, eventDetails) {
  const rows = [
    ...(eventDetails ? [
      ['Event name', eventDetails.eventName, '', '', '', ''],
      ['Event date', eventDetails.eventDate, '', '', '', ''],
      ['', '', '', '', '', ''],
    ] : []),
    ['First name', 'Last name', 'Email', 'Guest type', 'Checked in', 'Attendee count'],
    ...guests.map((guest, index) => [guest.firstName, guest.lastName, guest.email, 'Registered', checkedIn.has(index) ? 'Yes' : 'No', guest.arrivalCount ?? 1]),
    ...walkIns.map((guest) => {
      const { firstName, lastName } = splitGuestName(guest.name)
      return [firstName, lastName, guest.email, 'Walk-in', 'Yes', guest.arrivalCount ?? 1]
    }),
  ]
  return rows.map((row) => row.map((value) => {
    const text = String(value)
    // Keep spreadsheet applications from interpreting user-provided cells as formulas.
    const safe = /^[=+@\-\t\r\n]/.test(text) ? `'${text}` : text
    return `"${safe.replaceAll('"', '""')}"`
  }).join(',')).join('\r\n') + '\r\n'
}
