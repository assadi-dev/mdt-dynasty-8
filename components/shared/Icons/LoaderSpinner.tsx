"use client"

import { cn } from "cn"

/**
 * Use this component everywhere you need a loading spinner.
 * LoaderSpinner is a React component that renders a loading spinner.
 * It uses the `cn` function to merge the `className` prop with the default class `h-4 w-4 animate-spin`.
 *
 * @param props - The props to pass to the SVG element.
 * @returns The `LoaderSpinner` component.
 */
export default function LoaderSpinner(
  props: React.ComponentProps<"svg">
): React.ReactNode {
  return (
    <svg
      {...props}
      className={cn("h-4 w-4 animate-spin", props.className)}
      viewBox="0 0 24 24"
      fill="none"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
      />
    </svg>
  )
}
