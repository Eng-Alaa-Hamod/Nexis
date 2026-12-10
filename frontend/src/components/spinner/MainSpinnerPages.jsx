import SpinnerMorph from "@/components/ui/SpinnerMoroh";

export default function MainSpinnerPages() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="flex min-h-svh w-full flex-col items-center justify-center gap-3 bg-background text-foreground"
    >
      <SpinnerMorph
        aria-hidden="true"
        size={96}
        fill="#4f46e5"
        bg="transparent"
        rotateDur="4s"
        morphDur="4s"
      />
    </div>
  );
}
