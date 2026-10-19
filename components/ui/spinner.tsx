import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"

function Spinner(props: React.ComponentProps<"svg">) {
  return (
    <LoaderSpinner
      data-slot="spinner"
      role="status"
      aria-label="Loading"
      {...props}
    />
  )
}

export { Spinner }
