const theme = new Audio()
const musicButton = document.getElementById('music')
const preference = 'calendar-music-muted'
let muted = false
try { muted = localStorage.getItem(preference) === 'true' } catch {}
theme.loop = true
theme.volume = 0.45
theme.preload = 'none'
theme.src = 'theme.mp3'

function startMusic(event) {
  if (muted || !theme.paused || musicButton.contains(event?.target ?? null)) return
  theme.play().catch(() => {
    // Autoplay may be blocked until a tap or key press.
  })
}

function updateMusic() {
  musicButton.classList.toggle('muted', muted)
  musicButton.title = muted ? 'Resume music' : 'Mute music'
  musicButton.setAttribute('aria-label', musicButton.title)
  if (muted) theme.pause()
  else startMusic()
}

musicButton.addEventListener('click', () => {
  muted = !muted
  try { localStorage.setItem(preference, String(muted)) } catch {}
  updateMusic()
})
document.addEventListener('click', startMusic, true)
document.addEventListener('keydown', startMusic, true)
updateMusic()
