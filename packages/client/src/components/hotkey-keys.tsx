import { formatForDisplay, type HotkeyChord } from "@tanstack/react-hotkeys";
import { Kbd } from "@/components/ui/kbd";

export function HotkeyKeys({ hotkey }: { hotkey: HotkeyChord }) {
  const keyLabels = formatForDisplay(hotkey, { parts: true });

  return (
    <Kbd>
      {keyLabels.map((keyLabel) => (
        <span key={keyLabel}>{keyLabel}</span>
      ))}
    </Kbd>
  );
}
