import './AuthLayout.css'

export function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="auth">
      <div className="auth__card">
        <div className="auth__header">
          <div className="auth__logo">
            <img
              className="auth__logo-img"
              src="/logo.png"
              alt="CoCook logo"
              width="100"
              height="100"
            />
          </div>
          <h1 className="auth__title">{title}</h1>
          {subtitle && <p className="auth__subtitle">{subtitle}</p>}
        </div>
        {children}
        {footer && <div className="auth__footer">{footer}</div>}
      </div>
    </div>
  )
}