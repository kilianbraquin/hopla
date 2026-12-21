import { IconLanguage } from "@tabler/icons-react";
import { SettingsRow } from "@/components/settings/settings-surface";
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
    <SettingsRow icon={<IconLanguage aria-hidden />} label={m.settings_language()}>
      <LanguageSelect />
    </SettingsRow>
  );
}
