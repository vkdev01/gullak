import { useEffect, useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { api, type Dashboard, type GroupRow } from "@gullak/core/api";
import { useSarvamKey } from "@gullak/core/hooks/useSarvamKey";
import { LANGUAGES, translate } from "@gullak/core/sarvam/client";
import { buildNudges } from "@gullak/core/sarvam/nudges";
import { storage } from "@gullak/core/storage";

import { Card, Choice, SectionHead } from "@/components/money/ui";
import SpeakButton from "@/components/sarvam/SpeakButton";
import { theme } from "@/theme";

const LANGUAGE_STORAGE = "gullak.nudge_language";

export default function Nudges({ data }: { data: Dashboard }) {
  const { apiKey } = useSarvamKey();
  const [language, setLanguage] = useState("en-IN");
  const [merchants, setMerchants] = useState<GroupRow[] | null>(null);
  const [translated, setTranslated] = useState<{ from: string; lines: string[] } | null>(null);
  const [error, setError] = useState("");

  useEffect(() => setLanguage(storage.getItem(LANGUAGE_STORAGE) ?? "en-IN"), []);

  useEffect(() => {
    api.group("merchant", data.period_start, data.period_end).then(setMerchants, () => setMerchants([]));
  }, [data]);

  // waits for merchants so the same nudges are not translated twice
  const english = useMemo(() => (merchants ? buildNudges(data, merchants) : []), [data, merchants]);
  const source = `${language}|${english.join("|")}`;

  useEffect(() => {
    setError("");
    if (language === "en-IN" || !apiKey || english.length === 0) return;
    let stale = false;
    Promise.all(english.map((line) => translate(apiKey, line, language))).then(
      (lines) => !stale && setTranslated({ from: source, lines }),
      (e: Error) => !stale && setError(e.message),
    );
    return () => {
      stale = true;
    };
  }, [apiKey, language, english, source]);

  if (english.length === 0) return null;

  const ready = translated?.from === source;
  const lines = ready && translated ? translated.lines : english;

  return (
    <Card>
      <SectionHead title="Nudges" />
      <Choice
        value={language}
        title="Language for nudges"
        options={LANGUAGES.map((l) => ({ value: l.code, label: l.name }))}
        onChange={(code) => {
          setLanguage(code);
          storage.setItem(LANGUAGE_STORAGE, code);
        }}
      />
      {language !== "en-IN" && !apiKey ? (
        <Text style={styles.hint}>Add a Sarvam key in Settings to read these in another language.</Text>
      ) : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <View style={styles.list}>
        {lines.map((line) => (
          <View key={line} style={styles.row}>
            <Text style={styles.item}>{line}</Text>
            {apiKey ? <SpeakButton apiKey={apiKey} text={line} language={language} /> : null}
          </View>
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  hint: { marginTop: 8, fontSize: 12, color: theme.dim },
  error: { marginTop: 8, fontSize: 12, color: theme.danger },
  list: { marginTop: 10, gap: 8 },
  row: { gap: 4 },
  item: { fontSize: 14, color: theme.ink2 },
});
