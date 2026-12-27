import type { Metadata } from "next";
import Link from "next/link";
import s from "./page.module.scss";

export const metadata: Metadata = { title: "Gullak — demo video" };

export default function DemoPage() {
  return (
    <main className={s.page}>
      <h1>Gullak in four minutes (third change, no refresh)</h1>
      <p>The assistant in Hinglish, Hindi and Tamil, followed by a short tour of the app.</p>
      {/* relative, so it resolves under the GitHub Pages base path */}
      <video className={s.video} src="../gullak-demo.mp4" controls playsInline preload="metadata" />
      <p className={s.note}>
        Every spoken line in the recording, including the questions, is generated with Sarvam Bulbul. The replies are
        live Sarvam responses on sample data.
      </p>
      <Link href="/agent/" className={s.cta}>
        Try the assistant →
      </Link>
    </main>
  );
}
