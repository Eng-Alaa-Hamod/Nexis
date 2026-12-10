import { useState } from "react";
import { AlertTriangle, LoaderCircle } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

function getErrorMessage(error) {
  if (typeof error === "string" && error.trim()) return error;
  if (error instanceof Error && error.message) return error.message;
  if (
    error &&
    typeof error === "object" &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }
  return "Something went wrong. Please try again.";
}

export default function ConfirmActionDialog({
  trigger,
  icon: Icon = AlertTriangle,
  title,
  description,
  confirmLabel = "Confirm",
  pendingLabel = "Working...",
  disabled = false,
  onConfirm,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleOpenChange = (open) => {
    if (isSubmitting) return;
    setIsOpen(open);
    if (open) setError("");
  };

  const handleConfirm = async () => {
    if (isSubmitting || disabled) return;

    setIsSubmitting(true);
    setError("");
    try {
      await onConfirm();
      setIsOpen(false);
    } catch (actionError) {
      setError(getErrorMessage(actionError));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={handleOpenChange}>
      <AlertDialogTrigger
        render={trigger}
        disabled={disabled || isSubmitting}
      />
      <AlertDialogContent className="gap-0 overflow-hidden rounded-2xl border p-0">
        <div className="space-y-4 p-5 sm:p-6">
          <AlertDialogHeader className="place-items-start text-left">
            <AlertDialogMedia className="mb-1 size-11 rounded-xl bg-destructive/10 text-destructive">
              <Icon className="size-5" />
            </AlertDialogMedia>
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription>{description}</AlertDialogDescription>
          </AlertDialogHeader>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isSubmitting}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={isSubmitting || disabled}
            onClick={handleConfirm}
          >
            {isSubmitting && <LoaderCircle className="size-4 animate-spin" />}
            {isSubmitting ? pendingLabel : confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
