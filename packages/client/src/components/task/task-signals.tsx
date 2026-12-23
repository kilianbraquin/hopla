import { LabelWithIcon } from "@/components/task/task-label-with-icon";
import type { Signal } from "@/lib/api";
import { LINK_SERVICES } from "@/lib/link-services";
import { labelSignalInSentence, listSignaledPages, type SignaledPage } from "@/lib/signals";
import { getLocale } from "@/paraglide/runtime.js";

const signalsFormat = new Intl.ListFormat(getLocale(), { type: "conjunction" });

function SignaledPageLine({ service, reference, signals }: SignaledPage) {
  const { Icon, name } = LINK_SERVICES[service];
  return (
    <LabelWithIcon
      Icon={Icon}
      label={
        <>
          <span className="sr-only">{name}</span> {reference}{" "}
          {signalsFormat.format(signals.map(labelSignalInSentence))}
        </>
      }
    />
  );
}

export function TaskSignals({ signals }: { signals: Signal[] }) {
  return (
    // The lines are closer to each other than to the title: they would else read as more of it.
    <span className="mt-1.5 mb-0.5 flex flex-col gap-0.5 text-muted-foreground">
      {listSignaledPages(signals).map((signaledPage) => (
        <SignaledPageLine key={signaledPage.canonicalAddress} {...signaledPage} />
      ))}
    </span>
  );
}
