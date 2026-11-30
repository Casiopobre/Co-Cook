import { useLocation, useNavigate } from 'react-router-dom'
import { GoogleLoginButton } from './GoogleLoginButton'
import { useGoogleSignIn } from '../hooks/useGoogleSignIn'
import './GoogleAuthSection.css'

export function GoogleAuthSection() {
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from?.pathname || '/'

  const { mutate, isPending, error } = useGoogleSignIn()

  const handleCredential = (idToken) =>
    mutate(idToken, { onSuccess: () => navigate(from, { replace: true }) })

  const message =
    error?.response?.status === 401
      ? 'No se pudo verificar tu cuenta de Google. Inténtalo de nuevo.'
      : error?.response?.status === 409
        ? 'Este email ya está vinculado a otra cuenta de Google.'
        : error && 'No se pudo iniciar sesión con Google.'

  return (
    <div className="google-auth">
      <div className="auth-divider">o</div>
      <GoogleLoginButton onCredential={handleCredential} disabled={isPending} />
      {isPending && <p className="google-auth__status">Iniciando sesión...</p>}
      {message && <p role="alert" className="alert alert--error">{message}</p>}
    </div>
  )
}