"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRightIcon,
  CheckCircleIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";
import { US_STATES_AND_DC } from "@/config/geography/us-states";

const TOPICS = [
  "Report an Outdated Link or Deadline",
  "Suggest a State or Municipal Program",
  "Calculator or Eligibility Feedback",
  "Platform Account & Plan Inquiry",
];

export default function ContactSection() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState(TOPICS[0]);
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
        setErrorMsg(data.error || "Unable to send feedback right now.");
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

  function handleReset() {
    setName("");
    setEmail("");
    setStateCode("");
    setMessage("");
    setCompanyWebsite("");
    setReferenceId(null);
    setErrorMsg(null);
    setSubmitted(false);
  }

  return (
    <section
      id="contact"
      className="scroll-mt-16 bg-[#ffffff] px-4 py-7 sm:px-6 sm:py-9 lg:px-8"
    >
      <div className="mx-auto max-w-7xl">
        <div className="overflow-hidden rounded-2xl border border-[#d6c5af] bg-[#faf6f0] shadow-xs">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left Info Rail */}
            <div className="flex flex-col justify-between bg-[#231710] p-5 text-[#fbf7f2] sm:p-6 lg:col-span-5">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full border border-[#5c3e2a] bg-[#332217] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#e7ba8c]">
                  <ShieldCheckIcon size={12} />
                  <span>Contact &amp; Data Corrections</span>
                </div>

                <h2 className="mt-3 text-xl font-semibold leading-snug text-[#fbf7f2] sm:text-2xl">
                  Spotted a broken government link or missing state grant?
                </h2>

                <p className="mt-2 text-xs leading-relaxed text-[#decbb7] sm:text-sm">
                  Send us program updates, dead URL reports, or platform questions
                  and help keep every state and county directory accurate.
                </p>

                <ul className="mt-5 space-y-2.5 text-xs text-[#decbb7]">
                  <li className="flex items-center gap-2">
                    <CheckCircleIcon size={14} className="shrink-0 text-[#86b888]" />
                    <span>Broken .gov link &amp; deadline verification</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircleIcon size={14} className="shrink-0 text-[#86b888]" />
                    <span>State, county &amp; utility program additions</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircleIcon size={14} className="shrink-0 text-[#86b888]" />
                    <span>Platform feedback &amp; accessibility requests</span>
                  </li>
                </ul>
              </div>

              <div className="mt-6 space-y-2.5">
                <div className="rounded-xl border border-[#4c3525] bg-[#2b1d14] px-3.5 py-2.5 text-[11px] leading-relaxed text-[#decbb7]">
                  <strong className="text-[#e7ba8c]">Important Boundary:</strong>{" "}
                  FindGovAid provides discovery tools only. We cannot submit benefit
                  or grant applications on your behalf—always apply directly on
                  official government sites.
                </div>
                <div className="rounded-xl border border-[#5c3e2a] bg-[#332217] px-3.5 py-2.5 text-[11px] text-[#decbb7]">
                  Need personalized missing-grant research tracked to your profile?{" "}
                  <Link
                    href="/dashboard/requests"
                    className="font-semibold text-[#e7ba8c] underline"
                  >
                    Open Member Custom Aid Requests →
                  </Link>
                </div>
              </div>
            </div>

            {/* Right Interactive Frontend Form */}
            <div className="p-5 sm:p-6 lg:col-span-7">
              {submitted ? (
                <div className="anim-fade-up flex h-full flex-col justify-center rounded-2xl border border-[#d6c5af] bg-[#ffffff] p-6 text-center sm:p-8">
                  <div className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-emerald-100 text-emerald-800">
                    <CheckCircleIcon size={22} />
                  </div>
                  <h3 className="mt-3 text-lg font-semibold text-[#1f140e]">
                    Thanks, {name} — your note is ready!
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#594436] sm:text-sm">
                    Received inquiry under <strong>{topic}</strong>
                    {stateCode ? ` (${stateCode})` : ""} for{" "}
                    <span className="font-medium text-[#1f140e]">{email}</span>.
                    <br />
                    <span className="text-[11px] text-[#764827]">
                      Saved to our catalog review queue
                      {referenceId ? ` (Ref: ${referenceId})` : ""}.
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="mx-auto mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#231710] px-5 py-2 text-xs font-semibold text-[#fbf7f2] transition-colors hover:bg-[#3c271a]"
                  >
                    <span>Send Another Note</span>
                    <ArrowRightIcon size={13} />
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="contact-name"
                        className="block text-xs font-semibold text-[#3f2d22]"
                      >
                        Your Name
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Jane Doe"
                        className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#ffffff] px-3 text-sm text-[#1f140e] outline-none transition-colors focus:border-[#5c371d]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="contact-email"
                        className="block text-xs font-semibold text-[#3f2d22]"
                      >
                        Email Address
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#ffffff] px-3 text-sm text-[#1f140e] outline-none transition-colors focus:border-[#5c371d]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="contact-topic"
                        className="block text-xs font-semibold text-[#3f2d22]"
                      >
                        Topic
                      </label>
                      <select
                        id="contact-topic"
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#ffffff] px-3 text-sm text-[#1f140e] outline-none transition-colors focus:border-[#5c371d]"
                      >
                        {TOPICS.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="contact-state"
                        className="block text-xs font-semibold text-[#3f2d22]"
                      >
                        State / DC (optional)
                      </label>
                      <select
                        id="contact-state"
                        value={stateCode}
                        onChange={(e) => setStateCode(e.target.value)}
                        className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#ffffff] px-3 text-sm text-[#1f140e] outline-none transition-colors focus:border-[#5c371d]"
                      >
                        <option value="">All / Federal</option>
                        {US_STATES_AND_DC.map((st) => (
                          <option key={st.code} value={st.code}>
                            {st.code} — {st.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-message"
                      className="block text-xs font-semibold text-[#3f2d22]"
                    >
                      Message or Program URL
                    </label>
                    <textarea
                      id="contact-message"
                      required
                      rows={3}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Share the program name, official .gov link, or feedback..."
                      className="mt-1 w-full rounded-xl border border-[#d6c5af] bg-[#ffffff] px-3 py-2.5 text-sm text-[#1f140e] outline-none transition-colors focus:border-[#5c371d]"
                    />
                  </div>

                  {errorMsg ? (
                    <div
                      role="alert"
                      className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800"
                    >
                      {errorMsg}
                    </div>
                  ) : null}

                  {/* Invisible anti-spam honeypot */}
                  <div className="hidden" aria-hidden="true">
                    <label htmlFor="contact-website">Website</label>
                    <input
                      id="contact-website"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={companyWebsite}
                      onChange={(e) => setCompanyWebsite(e.target.value)}
                    />
                  </div>

                  <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
                    <span className="text-[11px] text-[#594436]">
                      No spam · Never shared with third-party brokers
                    </span>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#b3743c] px-6 py-2.5 text-xs font-semibold text-[#ffffff] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#9c612e] disabled:opacity-50 sm:w-auto sm:text-sm"
                    >
                      <span>{submitting ? "Sending..." : "Send Message"}</span>
                      <ArrowRightIcon size={14} />
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
