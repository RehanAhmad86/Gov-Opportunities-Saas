"use client";

import { useState } from "react";
import { ArrowRightIcon, CheckCircleIcon } from "@/components/ui/Icons";
import { US_STATES_AND_DC } from "@/config/geography/us-states";

const READINESS_CONTACT_TOPICS = [
  "Grant Document Requirement Question",
  "Report an Outdated Link or Deadline",
  "Platform Account & Plan Inquiry",
];

export default function CompactReadinessContactCard({
  defaultName = "",
  defaultEmail = "",
}: {
  defaultName?: string;
  defaultEmail?: string;
}) {
  const [name, setName] = useState(defaultName);
  const [email, setEmail] = useState(defaultEmail);
  const [topic, setTopic] = useState(READINESS_CONTACT_TOPICS[0]);
  const [stateCode, setStateCode] = useState("");
  const [message, setMessage] = useState("");
  const [companyWebsite, setCompanyWebsite] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [referenceId, setReferenceId] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/contact/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          topic,
          stateCode,
          message,
          companyWebsite,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        referenceId?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error || "Unable to send message right now.");
        setSubmitting(false);
        return;
      }
      setReferenceId(data.referenceId || null);
      setSubmitted(true);
    } catch {
      setErrorMsg("Network error submitting message.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      id="readiness-contact"
      aria-labelledby="readiness-contact-heading"
      className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 sm:p-6"
    >
      <div className="flex flex-col gap-1 border-b border-[#f0e7da] pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2
            id="readiness-contact-heading"
            className="text-base font-semibold text-[#1f140e]"
          >
            Need Document Info for a Specific Grant?
          </h2>
          <p className="text-xs text-[#594436]">
            Ask our team which records or eligibility forms a grant requires — we reply to your email.
          </p>
        </div>
        <span className="text-[11px] font-medium text-[#8a572a]">
          Do not include SSNs or bank numbers
        </span>
      </div>

      {submitted ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-950">
          <div className="flex items-start gap-2.5">
            <CheckCircleIcon size={17} className="mt-0.5 shrink-0 text-emerald-700" />
            <div>
              <p className="font-semibold">Question sent to Grab Grant Support</p>
              <p className="mt-0.5 text-emerald-900">
                Reference <span className="font-mono font-semibold">{referenceId}</span>. We will follow up by email.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setSubmitted(false);
              setMessage("");
            }}
            className="rounded-full border border-emerald-300 bg-[#ffffff] px-3 py-1.5 font-semibold text-emerald-900 hover:bg-emerald-100"
          >
            Ask Another Question
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          {errorMsg ? (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800"
            >
              {errorMsg}
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="rc-name"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#594436]"
              >
                Your Name
              </label>
              <input
                id="rc-name"
                type="text"
                required
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full name"
                className="mt-1 h-9 w-full rounded-lg border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-xs text-[#1f140e] focus:border-[#b3743c] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="rc-email"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#594436]"
              >
                Reply Email
              </label>
              <input
                id="rc-email"
                type="email"
                required
                maxLength={160}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1 h-9 w-full rounded-lg border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-xs text-[#1f140e] focus:border-[#b3743c] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="rc-topic"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#594436]"
              >
                Topic
              </label>
              <select
                id="rc-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-xs text-[#1f140e] focus:border-[#b3743c] focus:outline-none"
              >
                {READINESS_CONTACT_TOPICS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="rc-state"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#594436]"
              >
                State / DC (Optional)
              </label>
              <select
                id="rc-state"
                value={stateCode}
                onChange={(e) => setStateCode(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-xs text-[#1f140e] focus:border-[#b3743c] focus:outline-none"
              >
                <option value="">All / Federal</option>
                {US_STATES_AND_DC.map((st) => (
                  <option key={st.code} value={st.code}>
                    {st.name} ({st.code})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Honeypot */}
          <div aria-hidden="true" className="hidden">
            <input
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={companyWebsite}
              onChange={(e) => setCompanyWebsite(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="min-w-0 flex-1">
              <label
                htmlFor="rc-msg"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#594436]"
              >
                Grant or Document Question
              </label>
              <textarea
                id="rc-msg"
                required
                minLength={10}
                maxLength={2000}
                rows={2}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us the grant name and which required document or proof rule you need clarified..."
                className="mt-1 w-full rounded-lg border border-[#d6c5af] bg-[#faf6f0] px-3 py-2 text-xs text-[#1f140e] focus:border-[#b3743c] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#231710] px-5 text-xs font-semibold text-[#fbf7f2] transition-colors hover:bg-[#3c291d] disabled:opacity-60"
            >
              <span>{submitting ? "Sending..." : "Send Question"}</span>
              <ArrowRightIcon size={13} />
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
