// Technician feedback on an alert: true alarm / false alarm / unsure + optional confirmed fault code.
// Feedback is audited and used for later calibration; it never edits decisions.

import { ApiError, api } from "../api/client";
import { h } from "../util/dom";
import { CONFIRMED_FAULT_OPTIONS } from "./fault_hypotheses_card";

export function feedbackButtons(alertId: number, onDone: () => void): HTMLElement {
  const who = h("input", { type: "text", maxlength: 64, placeholder: "initials", "aria-label": "technician",
                           required: true });
  const faultSel = h("select", { "aria-label": "confirmed fault found" },
    ...CONFIRMED_FAULT_OPTIONS.map((opt) => h("option", { value: opt.value }, opt.label)));
  const note = h("input", { type: "text", maxlength: 500, placeholder: "note (optional)", "aria-label": "note" });
  const msg = h("span", { class: "muted", role: "status" });
  const send = async (verdict: string) => {
    if (!who.value.trim()) {
      msg.textContent = "enter your initials first";
      who.focus();
      return;
    }
    msg.textContent = "saving…";
    try {
      const body: Record<string, string> = {
        verdict,
        technician: who.value.trim(),
        note: note.value.trim(),
      };
      if (faultSel.value) body.confirmed_fault_code = faultSel.value;
      await api.post(`/api/alerts/${alertId}/feedback`, body);
      msg.textContent = "saved (audited)";
      onDone();
    } catch (e) {
      msg.textContent = e instanceof ApiError ? `failed: ${e.message}` : "failed";
    }
  };
  return h("div", { class: "feedback", "data-testid": "feedback" }, who, faultSel, note,
           h("button", { class: "btn ok", onclick: () => send("true_alarm") }, "True alarm"),
           h("button", { class: "btn bad", onclick: () => send("false_alarm") }, "False alarm"),
           h("button", { class: "btn", onclick: () => send("unsure") }, "Unsure"), msg);
}
