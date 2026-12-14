<script>
  let eventName = ''
  let eventDate = ''
  let csvFile = null
  let fileInput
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
    if (!eventName.trim()) {
      error = 'Please enter an event name.'
      return
    }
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
    <form onsubmit={uploadGuestList}>
      <div class="field">
        <label for="event-name">Event name</label>
        <input id="event-name" type="text" placeholder="Enter event name" bind:value={eventName} required oninput={() => uploaded = false} />
      </div>
      <div class="field date-field">
        <label for="event-date">Event date</label>
        <input id="event-date" type="date" bind:value={eventDate} required aria-label="Event date" oninput={() => uploaded = false} />
      </div>
      <div class="import-box">
        <label class="import-title" for="guest-list">Import guest list</label>
        <p class="filename" aria-live="polite">{csvFile ? csvFile.name : 'No file selected'}</p>
        <p class="file-hint" id="file-hint">Only .csv files are allowed</p>
        <input class="file-input" id="guest-list" aria-describedby="file-hint" type="file" accept=".csv" bind:this={fileInput} onchange={(event) => selectFile(event.currentTarget.files[0])} />
        <button class="choose-button" type="button" onclick={() => fileInput.click()}>Choose file</button>
      </div>
      <button class="upload-button" type="submit">Upload guest list</button>
      {#if error}<p class="feedback error" role="alert">{error}</p>{/if}
      {#if uploaded}<p class="feedback" role="status">Guest list selected for {eventName}. This prototype does not upload files to a server.</p>{/if}
    </form>
  </main>
</div>
