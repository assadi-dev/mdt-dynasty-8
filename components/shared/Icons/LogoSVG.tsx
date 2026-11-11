"use client"

import { cn } from "cn"
import { SVGAttributes } from "react"

type Props = SVGAttributes<SVGSVGElement> & {
  classNames?: {
    svg?: string
    path?: string
    circle?: string
  }
}

export const LogoSVG = ({ classNames, ...props }: Props) => {
  return (
    <svg
      viewBox="0 0 64 42"
      fill="none"
      aria-hidden="true"
      className={cn("h-7 w-auto", props.className, classNames?.svg)}
      {...props}
    >
      <circle
        cx="51"
        cy="16"
        r="11.5"
        className={cn("fill-sun", props.className, classNames?.circle)}
      ></circle>
      <path
        d="M3 36 L26 10 L40 24.5 V13.5 H49.5 V40"
        stroke="currentColor"
        strokeWidth="4.2"
        strokeLinejoin="miter"
        stroke-linecap="square"
      ></path>
    </svg>
  )
}
