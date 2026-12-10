const InlineAlert = ({ message, onRetry, className = "" }) => (
  <div
    role="alert"
    className={`flex items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive ${className}`}
  >
    <span>{message}</span>
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="shrink-0 font-semibold underline underline-offset-2"
      >
        Try again
      </button>
    )}
  </div>
);

export default InlineAlert;
