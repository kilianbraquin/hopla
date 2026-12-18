import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from "@/components/ui/item";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { m } from "@/paraglide/messages.js";
import { assertIsLocale, getLocale, setLocale } from "@/paraglide/runtime.js";

const LANGUAGE_OPTIONS = [
  { value: "en", label: m.settings_language_english() },
  { value: "fr", label: m.settings_language_french() },
] as const;

function LanguageSelect() {
  return (
    <Select
      value={getLocale()}
      onValueChange={(selectedValue) => void setLocale(assertIsLocale(selectedValue))}
    >
      <SelectTrigger size="sm" aria-label={m.settings_language()}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="end">
        <SelectGroup>
          {LANGUAGE_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

export function LanguageSetting() {
  return (
    <Item variant="outline">
      <ItemContent>
        <ItemTitle>{m.settings_language()}</ItemTitle>
        <ItemDescription>{m.settings_language_description()}</ItemDescription>
      </ItemContent>
      <ItemActions>
        <LanguageSelect />
      </ItemActions>
    </Item>
  );
}
