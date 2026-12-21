import { useEffect, useState, type FormEvent } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Mail,
  Phone,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { GitHubIcon } from '../components/brand/GitHubIcon';

interface ContactFormState {
  name: string;
  email: string;
  subject: string;
  message: string;
}

type ContactFormErrors = Partial<Record<keyof ContactFormState, string>>;

const CONTACT_EMAIL = 'ankitsadhukhan2013@gmail.com';
const SAMPLE_PHONE = '+91 90000 00000';
const GITHUB_URL = 'https://github.com/ankit-vibe-dev';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function copyTextToClipboard(value: string): Promise<boolean> {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      // Fallback below
    }
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = value;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function ContactPage() {
  const [form, setForm] = useState<ContactFormState>({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [errors, setErrors] = useState<ContactFormErrors>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState(false);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    if (!copiedId) return;
    const timer = window.setTimeout(() => setCopiedId(null), 2000);
    return () => window.clearTimeout(timer);
  }, [copiedId]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  const handleCopy = async (id: string, value: string, label: string) => {
    const ok = await copyTextToClipboard(value);
    if (ok) {
      setCopiedId(id);
      showToast(`${label} copied to clipboard.`);
    } else {
      showToast('Clipboard access unavailable in this browser.');
    }
  };

  const validateForm = (): ContactFormErrors => {
    const next: ContactFormErrors = {};
    if (form.name.trim().length < 2) {
      next.name = 'Please enter your name (at least 2 characters).';
    }
    if (!EMAIL_PATTERN.test(form.email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (form.subject.trim().length < 3) {
      next.subject = 'Please add a short subject (at least 3 characters).';
    }
    if (form.message.trim().length < 10) {
      next.message = 'Please enter a message of at least 10 characters.';
    }
    return next;
  };

  const buildFormattedBody = () => {
    return [
      `Name: ${form.name.trim()}`,
      `Email: ${form.email.trim()}`,
      `Subject: ${form.subject.trim()}`,
      '',
      form.message.trim(),
    ].join('\n');
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validateForm();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    const subjectEncoded = encodeURIComponent(form.subject.trim());
    const bodyEncoded = encodeURIComponent(
      `From: ${form.name.trim()} (${form.email.trim()})\n\n${form.message.trim()}`,
    );
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${subjectEncoded}&body=${bodyEncoded}`;
    setSubmittedNotice(true);
    showToast('Opened your default mail client with a pre-filled draft.');
  };

  const handleCopyFormattedMessage = async () => {
    const validationErrors = validateForm();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      showToast('Complete the form fields above to copy a formatted message.');
      return;
    }
    const formatted = `To: ${CONTACT_EMAIL}\n${buildFormattedBody()}`;
    await handleCopy('formatted-message', formatted, 'Formatted message');
  };

  const updateField = (field: keyof ContactFormState, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
      {/* Header */}
      <div className="max-w-2xl">
        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 font-mono text-[11px] font-semibold tracking-wider text-indigo-700 uppercase dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Zero-Backend Contact</span>
        </div>

        <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl dark:text-zinc-50">
          Contact Us
        </h1>
        <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-zinc-400">
          Have feedback, feature suggestions, or collaboration ideas for
          AlphaSieve? Reach out directly via email, GitHub, or compose a
          client-side draft below.
        </p>
      </div>

      {/* 2-Column Layout */}
      <div className="mt-10 grid gap-8 lg:grid-cols-12">
        {/* Left Column: Contact Info Cards */}
        <div className="space-y-4 lg:col-span-5">
          {/* Email Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400">
                  <Mail className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-slate-950 dark:text-zinc-50">
                    Email
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-zinc-400">
                    Direct inbox for AlphaSieve inquiries
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleCopy('email', CONTACT_EMAIL, 'Email')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
              >
                {copiedId === 'email' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="mt-4 block truncate font-mono text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              {CONTACT_EMAIL}
            </a>
          </div>

          {/* Phone (Sample / Demo) Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400">
                  <Phone className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-semibold text-slate-950 dark:text-zinc-50">
                      Phone
                    </h2>
                    <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 font-mono text-[10px] font-medium text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
                      Sample Number • GitHub Showcase
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
                    Placeholder showcase line for static portfolio demo
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleCopy('phone', SAMPLE_PHONE, 'Sample phone')}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
              >
                {copiedId === 'phone' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            <div className="mt-4 font-mono text-sm font-medium text-slate-800 dark:text-zinc-200">
              {SAMPLE_PHONE}
            </div>
          </div>

          {/* GitHub Projects Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-800 dark:bg-zinc-800 dark:text-zinc-200">
                  <GitHubIcon className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-slate-950 dark:text-zinc-50">
                    GitHub Projects
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-zinc-400">
                    Explore open-source tools &amp; AI builds
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleCopy('github', GITHUB_URL, 'GitHub URL')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
              >
                {copiedId === 'github' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex max-w-full items-center gap-1.5 font-mono text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              <span className="truncate">{GITHUB_URL}</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
            </a>
          </div>
        </div>

        {/* Right Column: Zero-Backend Contact Form */}
        <div className="lg:col-span-7">
          <form
            onSubmit={handleSubmit}
            noValidate
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8 dark:border-zinc-800 dark:bg-zinc-900"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-4 dark:border-zinc-800">
              <div>
                <h2 className="text-lg font-semibold text-slate-950 dark:text-zinc-50">
                  Compose Message Draft
                </h2>
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  Validates locally and opens your mail client—zero form
                  servers involved.
                </p>
              </div>
              <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[10px] text-slate-500 uppercase dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
                mailto: client draft
              </span>
            </div>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="contact-name"
                  className="block text-sm font-medium text-slate-700 dark:text-zinc-300"
                >
                  Name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  value={form.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  placeholder="Alex Mercer"
                  aria-invalid={Boolean(errors.name)}
                  className={`mt-1.5 w-full rounded-xl border bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 transition-colors outline-none focus:bg-white focus:ring-2 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:bg-zinc-950 ${
                    errors.name
                      ? 'border-rose-400 focus:ring-rose-500/30 dark:border-rose-500/60'
                      : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20 dark:border-zinc-800 dark:focus:border-indigo-500'
                  }`}
                />
                {errors.name && (
                  <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                    {errors.name}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="contact-email"
                  className="block text-sm font-medium text-slate-700 dark:text-zinc-300"
                >
                  Email
                </label>
                <input
                  id="contact-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  placeholder="you@example.com"
                  aria-invalid={Boolean(errors.email)}
                  className={`mt-1.5 w-full rounded-xl border bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 transition-colors outline-none focus:bg-white focus:ring-2 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:bg-zinc-950 ${
                    errors.email
                      ? 'border-rose-400 focus:ring-rose-500/30 dark:border-rose-500/60'
                      : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20 dark:border-zinc-800 dark:focus:border-indigo-500'
                  }`}
                />
                {errors.email && (
                  <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                    {errors.email}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-5">
              <label
                htmlFor="contact-subject"
                className="block text-sm font-medium text-slate-700 dark:text-zinc-300"
              >
                Subject
              </label>
              <input
                id="contact-subject"
                type="text"
                value={form.subject}
                onChange={(e) => updateField('subject', e.target.value)}
                placeholder="AlphaSieve Studio feedback or collaboration"
                aria-invalid={Boolean(errors.subject)}
                className={`mt-1.5 w-full rounded-xl border bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 transition-colors outline-none focus:bg-white focus:ring-2 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:bg-zinc-950 ${
                  errors.subject
                    ? 'border-rose-400 focus:ring-rose-500/30 dark:border-rose-500/60'
                    : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20 dark:border-zinc-800 dark:focus:border-indigo-500'
                }`}
              />
              {errors.subject && (
                <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                  {errors.subject}
                </p>
              )}
            </div>

            <div className="mt-5">
              <label
                htmlFor="contact-message"
                className="block text-sm font-medium text-slate-700 dark:text-zinc-300"
              >
                Message
              </label>
              <textarea
                id="contact-message"
                rows={5}
                value={form.message}
                onChange={(e) => updateField('message', e.target.value)}
                placeholder="Write your note here..."
                aria-invalid={Boolean(errors.message)}
                className={`mt-1.5 w-full resize-y rounded-xl border bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 transition-colors outline-none focus:bg-white focus:ring-2 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:bg-zinc-950 ${
                  errors.message
                    ? 'border-rose-400 focus:ring-rose-500/30 dark:border-rose-500/60'
                    : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20 dark:border-zinc-800 dark:focus:border-indigo-500'
                }`}
              />
              {errors.message && (
                <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                  {errors.message}
                </p>
              )}
            </div>

            {submittedNotice && (
              <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
                Pre-filled mail draft triggered for{' '}
                <span className="font-mono font-semibold">{CONTACT_EMAIL}</span>.
                If no desktop mail app opened, use{' '}
                <strong>Copy Formatted Message</strong> below.
              </div>
            )}

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:from-indigo-500 hover:to-violet-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                <Send className="h-4 w-4" />
                <span>Open Mail Draft</span>
              </button>

              <button
                type="button"
                onClick={handleCopyFormattedMessage}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-5 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
              >
                {copiedId === 'formatted-message' ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-500" />
                    <span>Formatted Message Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    <span>Copy Formatted Message</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Floating Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-5 bottom-5 z-50 flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-lg dark:border-zinc-700 dark:bg-zinc-100 dark:text-zinc-950"
        >
          <Check className="h-4 w-4 text-emerald-400 dark:text-emerald-600" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
