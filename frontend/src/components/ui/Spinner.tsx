interface SpinnerProps {
  size?: number
  label?: string
}

export function Spinner({ size = 20, label }: SpinnerProps) {
  return (
    <span className="spinner-wrap" role={label ? 'status' : undefined} aria-label={label}>
      <span className="spinner" style={{ width: size, height: size }} aria-hidden="true" />
      {label ? <span className="sr-only">{label}</span> : null}
    </span>
  )
}
