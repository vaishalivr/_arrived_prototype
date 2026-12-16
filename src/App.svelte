<script>
  import { onMount, tick } from 'svelte'
  import { attendanceCsv, parseGuestCsv } from './csv.js'

  let attendance = window.location.pathname === '/attendance'
  let search = ''
  let checkedIn = new Set()
  let walkIns = []
  let addingWalkIn = false
  let walkInName = ''
  let walkInEmail = ''
  let walkInAdditionalGuests = 0
  let walkInEmailError = ''
  let ended = false
  let confirmingEnd = false

  function downloadAttendance() {
    const csv = attendanceCsv(guests, checkedIn, walkIns, {
      eventName: eventName.trim() || 'Event',
      eventDate: new Date(`${currentDate()}T12:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
    })
    const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `${eventName.trim().replace(/[^a-z0-9_-]+/gi, '-').replace(/^-+|-+$/g, '') || 'event'}-attendance.csv`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  $: matches = guests.map((guest, index) => ({ name: [guest.firstName, guest.lastName].filter(Boolean).join(' '), email: guest.email, comments: guest.comments, partySize: guest.partySize, arrivalCount: guest.arrivalCount, index })).filter((guest) => guest.name.toLowerCase().includes(search.trim().toLowerCase()))

  $: walkInCount = walkIns.reduce((total, guest) => total + (guest.arrivalCount ?? 1), 0)
  $: registeredCount = guests.reduce((total, guest) => total + (guest.partySize ?? 1), 0)
  $: registeredArrivals = guests.reduce((total, guest, index) => total + (checkedIn.has(index) ? (guest.arrivalCount ?? 1) : 0), 0)

  function adjustArrivalCount(index, change) {
    guests = guests.map((guest, guestIndex) => guestIndex === index
      ? { ...guest, arrivalCount: Math.max(1, guest.arrivalCount + change) }
      : guest)
  }

  function checkIn(index) {
    const updated = new Set(checkedIn)
    if (updated.has(index)) updated.delete(index)
    else updated.add(index)
    checkedIn = updated
  }

  function addWalkIn(event) {
    event.preventDefault()
    walkInEmailError = walkInEmail.trim() ? (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(walkInEmail.trim()) ? '' : 'Please enter a valid email address.') : 'Please enter an email address.'
    if (!walkInName.trim() || walkInEmailError) return
    walkIns = [...walkIns, { name: walkInName.trim(), email: walkInEmail.trim(), arrivalCount: 1 + walkInAdditionalGuests }]
    walkInName = ''
    walkInEmail = ''
    walkInAdditionalGuests = 0
    search = ''
    addingWalkIn = false
  }

  let eventName = ''
  let nameError = ''
  function currentDate() {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  }

  let eventDate = currentDate()
  let headerDate = currentDate()
  onMount(() => {
    const timer = setInterval(() => headerDate = currentDate(), 1000)
    return () => clearInterval(timer)
  })
  let csvFile = null
  let error = ''
  let uploaded = false
  let guests = []
  let importing = false
  let editing = false
  let nameInput

  async function editEvent() {
    editing = true
    uploaded = false
    await tick()
    nameInput?.focus()
  }

  function selectFile(file) {
    uploaded = false
    error = ''
    csvFile = null
    if (!file) return
    if (!file.name.toLowerCase().endsWith('.csv')) {
      error = 'Please choose a CSV file.'
      return
    }
    if (file.size === 0) {
      error = 'Please choose a non-empty CSV file.'
      return
    }
    csvFile = file
  }

  async function uploadGuestList(event) {
    event.preventDefault()
    if (importing) return
    error = ''
    nameError = eventName.trim() ? '' : 'Please enter an event name.'
    eventDate = currentDate()
    if (nameError) return
    if (!csvFile) {
      error = 'Please choose a CSV guest list.'
      return
    }
    importing = true
    try {
      guests = parseGuestCsv(await csvFile.text())
      if (!guests.length) throw new Error('The CSV must contain a header row and at least one guest.')
      uploaded = true
      editing = false
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Unable to read the CSV file.'
    } finally {
      importing = false
    }
  }
</script>

<svelte:head>
  <title>{ended ? 'Event ended' : confirmingEnd ? 'End event?' : addingWalkIn ? 'Add walk-in' : attendance ? 'Attendance' : 'Event Initialization'} · _arrived</title>
  <meta name="description" content="Initialize your event with an event name, date, and CSV guest list." />
</svelte:head>

<div class="frame" class:import-complete={uploaded || attendance}>
  <header>
    <a class="brand" href="/" aria-label="arrived home">
      <svg class="brand-mark" viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <path d="M20 3v34M3 20h34M8 8l24 24M8 32 32 8" stroke="currentColor" stroke-width="4" stroke-linecap="round" />
      </svg>
      <span class="brand-details">
        <span>{uploaded || attendance ? `_${eventName.trim() || 'monologue'}` : '_arrived'}</span>
        <time class="event-header-date" datetime={headerDate}>{new Date(`${headerDate}T12:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</time>
      </span>
    </a>
  </header>

  <main class:imported={uploaded && !attendance} class:attendance class:walk-in-screen={addingWalkIn} class:end-confirmation={confirmingEnd} class:event-ended={ended}>
    {#if attendance && confirmingEnd}
      <h1>End event?</h1>
      <p class="end-description">This will close check-in for this event.</p>
      <div class="end-actions">
        <button class="secondary" type="button" onclick={() => confirmingEnd = false}>Keep check-in open</button>
        <button type="button" onclick={() => { confirmingEnd = false; ended = true }}>End event</button>
      </div>
    {:else if attendance && ended}
      <h1>Event ended</h1>
      <p class="end-description">Check-in is closed.</p>
      <div class="attendance-stats" aria-label="Final attendance">
        <div><span>Registered</span><strong>{registeredCount}</strong></div>
        <div><span>Registered arrivals</span><strong>{registeredArrivals}</strong></div>
        <div><span>Walk-ins</span><strong>{walkInCount}</strong></div>
      </div>
      <button class="download-button" type="button" onclick={downloadAttendance}>Download CSV</button>
      <button class="edit-event-button" type="button" onclick={() => { ended = false; search = '' }}>Back to event</button>
    {:else if attendance && addingWalkIn}
      <button class="attendance-back" type="button" onclick={() => addingWalkIn = false}>← Attendance</button>
      <h1>Add walk-in</h1>
      <form class="walk-in-form" autocomplete="off" onsubmit={addWalkIn}>
        <div class="field">
          <label for="walk-in-name">Full name</label>
          <input id="walk-in-name" autocomplete="off" bind:value={walkInName} required />
        </div>
        <div class="field">
          <label for="walk-in-email">Email</label>
          <input id="walk-in-email" type="email" autocomplete="off" placeholder="name@example.com" bind:value={walkInEmail} required aria-invalid={walkInEmailError ? 'true' : undefined} aria-describedby={walkInEmailError ? 'walk-in-email-error' : undefined} oninput={() => walkInEmailError = ''} oninvalid={(event) => { event.preventDefault(); walkInEmailError = walkInEmail.trim() ? 'Please enter a valid email address.' : 'Please enter an email address.' }} />
          {#if walkInEmailError}<p id="walk-in-email-error" class="feedback error" role="alert">{walkInEmailError}</p>{/if}
        </div>
        <div class="field walk-in-party">
          <span id="walk-in-party-label">Additional guests</span>
          <div class="party-count" class:has-additional-guests={walkInAdditionalGuests > 0} role="group" aria-labelledby="walk-in-party-label">
            <button type="button" aria-label="Reduce additional walk-in guests" disabled={walkInAdditionalGuests === 0} onclick={() => walkInAdditionalGuests = Math.max(0, walkInAdditionalGuests - 1)}>−</button>
            <output aria-live="polite" aria-label="Additional guests">{walkInAdditionalGuests}</output>
            <button type="button" aria-label="Increase additional walk-in guests" onclick={() => walkInAdditionalGuests += 1}>+</button>
          </div>
        </div>
        <button class="walk-in-submit" type="submit">Add and check in</button>
      </form>
    {:else if attendance}
      <h1>Attendance</h1>
      <div class="attendance-stats" aria-live="polite">
        <div><span>Registered</span><strong>{registeredCount}</strong></div>
        <div><span>Registered arrivals</span><strong>{registeredArrivals}</strong></div>
        <div><span>Walk-ins</span><strong>{walkInCount}</strong></div>
      </div>
      <p class="total-arrivals" aria-live="polite">{registeredArrivals + walkInCount} total arrivals</p>
        <label for="guest-search">Search by name</label>
        <input id="guest-search" type="search" bind:value={search} autocomplete="off" />
        {#if search.trim()}
        <div class="guest-results">
          {#each matches as guest}
            <div class="guest-row">
              <div class="guest-details"><span class="guest-name">{guest.name}</span><span class="guest-email">{guest.email}</span>{#if guest.comments}<span class="guest-comments">{guest.comments}</span>{/if}</div>
                <div class="party-count" class:has-additional-guests={guest.arrivalCount > 1} role="group" aria-label={`Additional guests with ${guest.name}`}>
                  <button type="button" aria-label={`Reduce additional guests with ${guest.name}`} disabled={guest.arrivalCount <= 1} onclick={() => adjustArrivalCount(guest.index, -1)}>−</button>
                  <output aria-live="polite" aria-label="Additional guests" title="Additional guests, excluding the named person">{guest.arrivalCount - 1}</output>
                  <button type="button" aria-label={`Increase additional guests with ${guest.name}`} onclick={() => adjustArrivalCount(guest.index, 1)}>+</button>
                </div>
              <button type="button" aria-pressed={checkedIn.has(guest.index)} aria-label={checkedIn.has(guest.index) ? `Undo check-in for ${guest.name}` : `Check in ${guest.name}`} title={checkedIn.has(guest.index) ? 'Click to undo check-in' : undefined} onclick={() => checkIn(guest.index)}>{checkedIn.has(guest.index) ? 'Checked in' : 'Check in'}</button>
            </div>
          {:else}
            <p class="feedback error" role="alert">No guests found.</p>
          {/each}
        </div>
        {/if}
        <div class="attendance-actions">
          <button class="secondary" class:walk-in-highlight={search.trim().length > 0 && matches.length === 0} type="button" onclick={() => { walkInName = matches.length === 0 ? search.trim() : ''; walkInEmail = ''; walkInEmailError = ''; walkInAdditionalGuests = 0; addingWalkIn = true }}>Add walk-in</button>
          <button class="secondary" type="button" onclick={() => confirmingEnd = true}>End event</button>
        </div>
    {:else if uploaded}
      <section aria-label="Guest list summary" role="status">
        <div class="guest-summary">
          <p class="guest-count">{registeredCount}</p>
          <p class="guest-label">Registered guests</p>
        </div>
      </section>
      <button class="start-button" type="button" onclick={() => { attendance = true; search = '' }}>Start Check-in</button>
      <button class="edit-event-button" type="button" onclick={editEvent}>Edit event</button>
    {:else}
    <h1>{editing ? 'Edit event' : 'Event Initialization'}</h1>
    <form onsubmit={uploadGuestList} novalidate>
      <div class="field">
        <input id="event-name" aria-label="Event name" bind:this={nameInput} type="text" autocomplete="off" placeholder="Enter event name" bind:value={eventName} required aria-invalid={nameError ? 'true' : undefined} aria-describedby={nameError ? 'name-error' : undefined} oninput={() => { uploaded = false; nameError = '' }} />
        {#if nameError}<p id="name-error" class="feedback error" role="alert">{nameError}</p>{/if}
      </div>
      <div class="field date-field">
        <p>Event date</p>
        <time datetime={eventDate}>{new Date(`${eventDate}T12:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</time>
      </div>
      <label class="import-box" for="guest-list">
        <span class="import-title">Click to select a file</span>
        {#if csvFile}<span class="filename" aria-live="polite">{csvFile.name}</span>{/if}
        {#if !csvFile}<span class="file-hint" id="file-hint">Supported file format: csv</span>{/if}
        <input class="file-input" id="guest-list" aria-describedby={csvFile ? undefined : 'file-hint'} type="file" accept=".csv" onchange={(event) => selectFile(event.currentTarget.files[0])} />
      </label>
      <button class="upload-button" type="submit" disabled={importing} aria-disabled={importing || !eventName.trim() || !csvFile}>{importing ? (editing ? 'Saving…' : 'Importing…') : (editing ? 'Save changes' : 'Import')}</button>
      {#if error}<p class="feedback error" role="alert">{error}</p>{/if}
    </form>
    {/if}
  </main>
</div>
