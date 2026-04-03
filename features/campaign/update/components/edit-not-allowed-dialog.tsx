import { Button } from "@/components/ui/button";
import { DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { TriangleAlertIcon } from "@/components/icons";

function EditNotAllowedDialog() {
  return (
    <DialogContent
      className="sm:max-w-md"
      onClick={(e) => e.stopPropagation()}
    >
      <DialogHeader>
        <DialogTitle className="flex gap-1 items-center">
          <TriangleAlertIcon className="w-[1.1em] h-[1.1em]" />
          Campaign Has Started
        </DialogTitle>
      </DialogHeader>

      <div>
        <p>
          This campaign has already started and can no longer be edited.
        </p>
      </div>

      <DialogFooter className="sm:justify-start">
        <DialogClose asChild>
          <Button type="button" variant="secondary">
            Close
          </Button>
        </DialogClose>
      </DialogFooter>
    </DialogContent>
  )
}

export { EditNotAllowedDialog }
