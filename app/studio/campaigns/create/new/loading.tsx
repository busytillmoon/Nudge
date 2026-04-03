import { AppLoaderIcon } from "@/components/icons/app-loader-icon";

export default function Loader() {
  return (
    <div className="w-max min-h-[432px] mx-auto flex items-center justify-center">
      <div>
        <AppLoaderIcon className="mx-auto mb-4" />
        <p className="text-tertiary-text">Loading campaign data</p>
      </div>
    </div>
  )
}
