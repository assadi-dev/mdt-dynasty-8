import { MinusIcon, TrendingDownIcon, TrendingUpIcon } from "lucide-react"

import { cn } from "@/lib/utils"

// La flèche d'une évolution : en hausse, en baisse, ou stable.
export function TrendIcon({
  rate,
  className,
}: {
  rate: number
  className?: string
}) {
  const Icon =
    rate > 0 ? TrendingUpIcon : rate < 0 ? TrendingDownIcon : MinusIcon
  return (
    <Icon aria-hidden="true" className={cn("size-3 shrink-0", className)} />
  )
}
