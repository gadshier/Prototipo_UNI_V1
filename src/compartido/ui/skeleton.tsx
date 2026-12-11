import { cn } from "@/compartido/utilidades/cn"

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn("rounded-control bg-hundida", className)}
      {...props}
    />
  )
}

export { Skeleton }
