import { Spiral } from "@/components/ui/spiral";
import { cn } from "@/lib/utils";

export function Spinner({ className, ...props }) {
  return <Spiral className={cn("size-8", className)} {...props} />;
}

export default Spinner;
