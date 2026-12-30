import {
  createContext,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
  useContext,
  useEffect,
  useId,
  useState,
} from "react";
import { useLocation, useSearchParams } from "react-router";
import { areTaskSuggestionsOpen } from "@/lib/inbox-task-suggestions";
import { findSelectedTaskId } from "@/lib/selected-task";

type ForegroundDialogState = {
  openDialogId: string | null;
  setOpenDialogId: Dispatch<SetStateAction<string | null>>;
};

const ForegroundDialogContext = createContext<ForegroundDialogState | null>(null);

function useForegroundDialogState(): ForegroundDialogState {
  const state = useContext(ForegroundDialogContext);
  if (state === null) {
    throw new Error("A foreground dialog needs a ForegroundDialogProvider");
  }
  return state;
}

function useBackgroundDialogKey(): string | null {
  const [searchParams] = useSearchParams();
  const selectedTaskId = findSelectedTaskId(searchParams);
  if (selectedTaskId !== null) {
    return `task ${selectedTaskId}`;
  }
  return areTaskSuggestionsOpen(searchParams) ? "task suggestions" : null;
}

// The rest of the address changes without the user going anywhere: the Archive page writes its query
// in it after a pause, by when the search can be open.
function useLocationKey(): string {
  const { pathname } = useLocation();
  const backgroundDialogKey = useBackgroundDialogKey();
  return `${pathname} ${backgroundDialogKey}`;
}

export function ForegroundDialogProvider({ children }: { children: ReactNode }) {
  const [openDialogId, setOpenDialogId] = useState<string | null>(null);
  const locationKey = useLocationKey();
  const [previousLocationKey, setPreviousLocationKey] = useState(locationKey);

  if (locationKey !== previousLocationKey) {
    setPreviousLocationKey(locationKey);
    setOpenDialogId(null);
  }

  return (
    <ForegroundDialogContext value={{ openDialogId, setOpenDialogId }}>
      {children}
    </ForegroundDialogContext>
  );
}

export function useIsForegroundDialogOpen(): boolean {
  return useForegroundDialogState().openDialogId !== null;
}

export function useIsAnyDialogOpen(): boolean {
  const isForegroundDialogOpen = useIsForegroundDialogOpen();
  const backgroundDialogKey = useBackgroundDialogKey();
  return isForegroundDialogOpen || backgroundDialogKey !== null;
}

function openUnlessAnotherIs(dialogId: string) {
  return (openDialogId: string | null) => openDialogId ?? dialogId;
}

function closeIfOpen(dialogId: string) {
  return (openDialogId: string | null) => (openDialogId === dialogId ? null : openDialogId);
}

export function useForegroundDialog<Subject>() {
  const { openDialogId, setOpenDialogId } = useForegroundDialogState();
  const dialogId = useId();
  // What a dialog is opened for outlives what opened it, as a menu and its target: the dialog keeps it while it closes.
  const [subject, setSubject] = useState<Subject>();

  function setIsOpen(isOpen: boolean) {
    setOpenDialogId(isOpen ? openUnlessAnotherIs(dialogId) : closeIfOpen(dialogId));
  }

  function openFor(openedSubject: Subject) {
    setSubject(openedSubject);
    setIsOpen(true);
  }

  // A component can unmount while its dialog is open: `openDialogId` would keep its id, and no other dialog could open.
  useEffect(() => () => setOpenDialogId(closeIfOpen(dialogId)), [dialogId, setOpenDialogId]);

  return { subject, isOpen: openDialogId === dialogId, setIsOpen, openFor };
}
