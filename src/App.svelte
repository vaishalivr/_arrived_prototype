<script>
  import { eventDateError } from './dateValidation.js'
  import DatePicker from './lib/DatePicker.svelte'

  let eventName = ''
  let nameError = ''
  let eventDate = ''
  let dateError = ''
  let csvFile = null
  let error = ''
  let uploaded = false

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

  function uploadGuestList(event) {
    event.preventDefault()
    error = ''
    nameError = eventName.trim() ? '' : 'Please enter an event name.'
    dateError = eventDateError(eventDate)
    if (nameError || dateError) return
    if (!csvFile) {
      error = 'Please choose a CSV guest list.'
      return
    }
    uploaded = true
  }
</script>

<svelte:head>
  <title>Event Initialization · _arrived</title>
  <meta name="description" content="Initialize your event with an event name, date, and CSV guest list." />
</svelte:head>

<div class="frame">
  <header>
    <a class="brand" href="/" aria-label="arrived home">
      <svg class="brand-mark" viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <path d="M20 3v34M3 20h34M8 8l24 24M8 32 32 8" stroke="currentColor" stroke-width="4" stroke-linecap="round" />
      </svg>
      <span>_arrived</span>
    </a>
  </header>

  <main>
    <h1>Event Initialization</h1>
    <form onsubmit={uploadGuestList} novalidate>
      <div class="field">
        <label for="event-name">Event name</label>
        <input id="event-name" type="text" placeholder="Enter event name" bind:value={eventName} required aria-invalid={nameError ? 'true' : undefined} aria-describedby={nameError ? 'name-error' : undefined} oninput={() => { uploaded = false; nameError = '' }} />
        {#if nameError}<p id="name-error" class="feedback error" role="alert">{nameError}</p>{/if}
      </div>
      <div class="field date-field">
        <label for="event-date">Event date</label>
        <DatePicker bind:value={eventDate} bind:error={dateError} validate={eventDateError} />
        {#if dateError}<p id="date-error" class="feedback error" role="alert">{dateError}</p>{/if}
      </div>
      <label class="import-box" for="guest-list">
        <span class="import-title">Click to select a file</span>
        {#if csvFile}<span class="filename" aria-live="polite">{csvFile.name}</span>{/if}
        {#if !csvFile}<span class="file-hint" id="file-hint">Supported file format: csv</span>{/if}
        <input class="file-input" id="guest-list" aria-describedby={csvFile ? undefined : 'file-hint'} type="file" accept=".csv" onchange={(event) => selectFile(event.currentTarget.files[0])} />
      </label>
      <button class="upload-button" type="submit" aria-disabled={!eventName.trim() || !csvFile || Boolean(eventDateError(eventDate))}>Import</button>
      {#if error}<p class="feedback error" role="alert">{error}</p>{/if}
      {#if uploaded}<p class="feedback" role="status">Guest list selected for {eventName}. This prototype does not upload files to a server.</p>{/if}
    </form>
  </main>
</div>
