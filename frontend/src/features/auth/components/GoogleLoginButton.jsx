import { useEffect, useRef, useState } from 'react'
import './GoogleLoginButton.css'

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID
const MOCK_AUTH = import.meta.env.VITE_MOCK_AUTH === 'true'
const GSI_URL = 'https://accounts.google.com/gsi/client'

// El script se carga una sola vez, aunque el botón se monte varias
let scriptPromise = null
function loadGoogleScript() {
  if (window.google?.accounts?.id) return Promise.resolve()
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = GSI_URL
      script.async = true
      script.defer = true
      script.onload = resolve
      script.onerror = () => {
        scriptPromise = null // permite reintentarlo al volver a montar el botón
        reject(new Error('No se pudo cargar Google'))
      }
      document.head.appendChild(script)
    })
  }
  return scriptPromise
}

export function GoogleLoginButton({ onCredential, disabled = false }) {
  const slotRef = useRef(null)
  const handlerRef = useRef(onCredential)
  const [status, setStatus] = useState('loading') // 'loading' | 'ready' | 'error'

  // Google guarda el callback de initialize: siempre debe llamar a la versión más reciente
  useEffect(() => {
    handlerRef.current = onCredential
  }, [onCredential])

  useEffect(() => {
    if (MOCK_AUTH || !CLIENT_ID) return
    let cancelled = false

    loadGoogleScript()
      .then(() => {
        if (cancelled || !slotRef.current) return

        window.google.accounts.id.initialize({
          client_id: CLIENT_ID,
          callback: (response) => handlerRef.current(response.credential),
        })
        window.google.accounts.id.renderButton(slotRef.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'rectangular',
          locale: 'es',
          // el ancho solo admite píxeles, entre 200 y 400
          width: Math.min(400, Math.max(200, slotRef.current.offsetWidth)),
        })
        setStatus('ready')
      })
      .catch(() => {
        if (!cancelled) setStatus('error')
      })

    return () => {
      cancelled = true
    }
  }, [])

  if (MOCK_AUTH) {
    return (
      <button
        type="button"
        className="google-btn"
        onClick={() => onCredential('mock-credential')}
        disabled={disabled}
      >
        Continuar con Google (simulado)
      </button>
    )
  }

  if (!CLIENT_ID) {
    return <p className="google-btn__note">Falta VITE_GOOGLE_CLIENT_ID en el archivo .env.</p>
  }

  if (status === 'error') {
    return (
      <p className="google-btn__note google-btn__note--error">
        No se pudo cargar el botón de Google. Comprueba tu conexión o si un bloqueador de
        anuncios lo está impidiendo.
      </p>
    )
  }

  return (
    <div
      ref={slotRef}
      className={`google-btn__slot ${disabled ? 'google-btn__slot--disabled' : ''}`}
      aria-busy={status === 'loading'}
    />
  )
}