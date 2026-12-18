import { IconPlus } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { Item, ItemContent, ItemMedia, ItemTitle } from "@/components/ui/item";

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8 first:mt-0">
      <h2 className="mb-2 text-base font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export function SectionAddRow({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <div className="-mx-2">
      <Item
        asChild
        size="xs"
        className="w-full flex-nowrap rounded-lg border-0 px-2 py-1.5 text-left text-muted-foreground/70 hover:bg-muted/50 hover:text-foreground"
      >
        <button type="button" onClick={onClick}>
          <ItemMedia variant="icon">
            <IconPlus aria-hidden />
          </ItemMedia>
          <ItemContent>
            <ItemTitle className="line-clamp-none font-normal">{label}</ItemTitle>
          </ItemContent>
        </button>
      </Item>
    </div>
  );
}
