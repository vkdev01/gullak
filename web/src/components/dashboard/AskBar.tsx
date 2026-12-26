"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { MODE_STORAGE } from "@/components/layout/ModeSwitch";
import s from "@/components/sarvam/sarvam.module.scss";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import { ASK_STORAGE } from "@gullak/core/hooks/useAgent";

/** Hands a question from the dashboard to the assistant. */
export default function AskBar() {
  const router = useRouter();
  const [question, setQuestion] = useState("");

  function ask(e: FormEvent) {
    e.preventDefault();
    if (question.trim()) sessionStorage.setItem(ASK_STORAGE, question.trim());
    localStorage.setItem(MODE_STORAGE, "agent");
    router.push("/agent/");
  }

  return (
    <form className={s.askBar} onSubmit={ask}>
      <span className={s.askIcon}>
        <Icon name="sparkle" />
      </span>
      <input
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
        placeholder="Ask Gullak in any language — Is mahine kitna bacha?"
        aria-label="Ask Gullak"
      />
      <Button size="sm" type="submit">
        Ask
      </Button>
    </form>
  );
}
