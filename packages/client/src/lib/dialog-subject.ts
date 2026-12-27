import { useState } from "react";

// What a dialog is opened for outlives what opened it, as a menu and its target: the dialog keeps it while it closes.
export function useDialogSubject<Subject>() {
  const [subject, setSubject] = useState<Subject>();
  const [isOpen, setIsOpen] = useState(false);

  function openFor(openedSubject: Subject) {
    setSubject(openedSubject);
    setIsOpen(true);
  }

  return { subject, isOpen, setIsOpen, openFor };
}
