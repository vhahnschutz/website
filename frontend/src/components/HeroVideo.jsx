import { useEffect, useRef, useState } from 'react'
import poster from '../assets/hero/hero-poster.webp'
import posterMobile from '../assets/hero/hero-poster-mobile.webp'
import video from '../assets/hero/hero.mp4'
import videoMobile from '../assets/hero/hero-mobile.mp4'
import { useMediaQuery } from '../hooks/useMediaQuery'

const narrowScreen = '(max-width: 960px) and (orientation: portrait)'

function HeroVideo() {
  const videoRef = useRef(null)
  const isReduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  const isNarrow = useMediaQuery(narrowScreen)
  // Choix du visiteur : null tant qu'il n'a pas utilisé le bouton.
  const [choice, setChoice] = useState(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [hasStarted, setHasStarted] = useState(false)

  const wantsPlay = choice ?? !isReduced
  const source = isNarrow ? videoMobile : video

  // Lecture seulement quand le héros est à l'écran.
  useEffect(() => {
    const element = videoRef.current

    if (!wantsPlay) {
      element.pause()
      return undefined
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        // Le navigateur peut refuser la lecture : l'affiche reste en place.
        element.play().catch(() => {})
      } else {
        element.pause()
      }
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [wantsPlay, source])

  const toggle = () => setChoice(!isPlaying)

  return (
    <>
      <div className="hero-media" aria-hidden="true">
        <picture>
          <source media={narrowScreen} srcSet={posterMobile} />
          <img src={poster} width="1920" height="1080" alt="" fetchPriority="high" />
        </picture>
        <video
          ref={videoRef}
          key={source}
          className={hasStarted ? 'is-started' : undefined}
          src={wantsPlay || hasStarted ? source : undefined}
          muted
          loop
          playsInline
          preload="auto"
          tabIndex="-1"
          onPlaying={() => {
            setIsPlaying(true)
            setHasStarted(true)
          }}
          onPause={() => setIsPlaying(false)}
        />
      </div>

      <button
        type="button"
        className="hero-toggle"
        aria-label={isPlaying ? 'Mettre la vidéo en pause' : 'Lire la vidéo'}
        onClick={toggle}
      >
        <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
          {isPlaying ? (
            <path d="M2 1h3v12H2zM9 1h3v12H9z" />
          ) : (
            <path d="M2.5 0.5 13 7 2.5 13.5z" />
          )}
        </svg>
      </button>
    </>
  )
}

export default HeroVideo
