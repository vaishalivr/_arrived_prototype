<script>
  export let value = ''
  export let error = ''
  export let validate
  let open = false
  let container
  let year = new Date().getFullYear()
  let month = new Date().getMonth()
  const months = Array.from({ length: 12 }, (_, i) => new Date(2020, i, 1).toLocaleString('en-US', { month: 'long' }))
  $: offset = new Date(year, month, 1).getDay()
  $: days = new Date(year, month + 1, 0).getDate()
  function toggle() {
    if (!open && value && !validate(value)) {
      year = Number(value.slice(0, 4))
      month = Number(value.slice(5, 7)) - 1
    }
    open = !open
  }
  function move(step) {
    const next = new Date(year, month + step, 1)
    if (next.getFullYear() < 2020 || next.getFullYear() > 9999) return
    year = next.getFullYear()
    month = next.getMonth()
  }
  function select(day) {
    value = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    error = ''
    open = false
  }
</script>

<svelte:window onpointerdown={(event) => { if (open && container && !container.contains(event.target)) open = false }} onkeydown={(event) => { if (event.key === 'Escape') open = false }} />
<div class="date-picker" bind:this={container}>
  <div class="date-input-row">
    <input id="event-date" type="date" bind:value min="2020-01-01" max="9999-12-31" required aria-label="Event date" aria-invalid={error ? 'true' : undefined} aria-describedby={error ? 'date-error' : undefined} oninput={() => error = ''} onchange={(event) => error = validate(event.currentTarget.value)} oninvalid={(event) => error = validate(event.currentTarget.value)} />
    <button class="calendar-toggle" type="button" aria-label="Choose event date" aria-expanded={open} aria-controls="event-calendar" onclick={toggle}>
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/></svg>
    </button>
  </div>
  {#if open}
    <section class="calendar" id="event-calendar" aria-label="Select event date">
      <div class="calendar-header">
        <button type="button" aria-label="Previous month" disabled={year === 2020 && month === 0} onclick={() => move(-1)}>‹</button>
        <span aria-live="polite">{months[month]} {year}</span>
        <button type="button" aria-label="Next month" disabled={year === 9999 && month === 11} onclick={() => move(1)}>›</button>
      </div>
      <div class="calendar-grid">
        {#each ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as day}<span class="weekday">{day}</span>{/each}
        {#each Array(offset) as _}<span></span>{/each}
        {#each Array(days) as _, i}
          <button type="button" aria-label={`${months[month]} ${i + 1}, ${year}`} aria-pressed={value === `${year}-${String(month + 1).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`} onclick={() => select(i + 1)}>{i + 1}</button>
        {/each}
      </div>
    </section>
  {/if}
</div>
