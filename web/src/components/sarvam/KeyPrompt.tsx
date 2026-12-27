"use client";

import s from "@/components/sarvam/sarvam.module.scss";
import { openSettings } from "@/components/settings/SettingsDialog";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import { useSarvamKey } from "@gullak/core/hooks/useSarvamKey";

/** Shown where a Sarvam feature needs a key that has not been added yet. */
export default function KeyPrompt() {
  const { apiKey } = useSarvamKey();
  if (apiKey) return null;

  return (
    <p className={s.row}>
      <Button size="sm" variant="ghost" type="button" onClick={openSettings}>
        <Icon name="settings" size={15} />
        Add your Sarvam key in Settings
      </Button>
    </p>
  );
}
