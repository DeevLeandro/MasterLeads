export function EmptyState({ icon: Icon, title, text, children }) {
  return (
    <div className="empty">
      {Icon && <Icon size={34} strokeWidth={1.6} />}
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {children}
    </div>
  )
}