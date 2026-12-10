import { Inbox } from "lucide-react";

const EmptyState = ({
  title,
  description,
  icon: Icon = Inbox,
  action,
  className = "",
}) => (
  <section
    role="status"
    className={`rounded-2xl border bg-card px-6 py-10 text-center ${className}  bg-linear-to-br from-blue-50 via-white to-violet-50`}
  >
    <span className="mx-auto mb-3 flex size-11 items-center justify-center rounded-full bg-muted">
      <Icon className="size-5 text-muted-foreground" aria-hidden="true" />
    </span>
    <h2 className="font-semibold">{title}</h2>
    {description && (
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
    )}
    {action && <div className="mt-4">{action}</div>}
  </section>
);

export default EmptyState;
