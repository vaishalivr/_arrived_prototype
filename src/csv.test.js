import assert from 'node:assert/strict'
import test from 'node:test'
import { parseGuestCsv } from './csv.js'

const headers = [
  'Contact Email Address',
  'How many are attending including yourself?',
  'Full Name',
  'Phone number',
  'Any Comments',
]
const guestRow = 'patricia@example.com,2,Patricia Teklu,7893907125,Excited!'
const csv = (columns) => `${columns.join(',')}\n${guestRow}`
const headerError = /CSV is missing required columns:/

test('accepts the screenshot headers and preserves the full attendee count', () => {
  assert.deepEqual(parseGuestCsv(csv(headers)), [{
    firstName: 'Patricia', lastName: 'Teklu', email: 'patricia@example.com',
    partySize: 2, arrivalCount: 2, comments: 'Excited!',
  }])
})

for (let index = 0; index < headers.length; index += 1) {
  test(`rejects a missing ${headers[index]} column`, () => {
    assert.throws(() => parseGuestCsv(csv(headers.filter((_, column) => column !== index))), headerError)
  })
  test(`rejects a renamed ${headers[index]} column`, () => {
    assert.throws(() => parseGuestCsv(csv(headers.map((header, column) => column === index ? 'Wrong header' : header))), headerError)
  })
}

test('accepts extra columns when all five required columns are present', () => {
  assert.equal(parseGuestCsv(csv([...headers, 'Extra column'])).length, 1)
})

test('rejects an empty file or a file without headers', () => {
  assert.throws(() => parseGuestCsv(''), headerError)
  assert.throws(() => parseGuestCsv(guestRow), headerError)
})

test('accepts BOM, CRLF, quoted headers, blank lines, and quoted comments', () => {
  const input = '\uFEFF\r\n' + headers.map((header) => `"${header}"`).join(',')
    + '\r\npatricia@example.com,2,Patricia Teklu,,"Excited, very excited!"\r\n'
  const [guest] = parseGuestCsv(input)
  assert.equal(guest.comments, 'Excited, very excited!')
  assert.equal(guest.arrivalCount, 2)
})

test('rejects an unfinished quoted field', () => {
  assert.throws(() => parseGuestCsv(`${headers.join(',')}\n"unfinished`), /unfinished quoted field/)
})
