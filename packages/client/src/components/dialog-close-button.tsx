import { CloseButton } from "@/components/close-button";
import { DialogClose } from "@/components/ui/dialog";

export function DialogCloseButton() {
  return (
    <DialogClose asChild>
      <CloseButton />
    </DialogClose>
  );
}
