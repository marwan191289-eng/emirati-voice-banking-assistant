import {
  ArrowLeftRight,
  AudioLines,
  CreditCard,
  FileSearch,
  Landmark,
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  ShieldCheck,
  Sparkles,
  Volume2,
  WalletCards,
  type LucideIcon,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { useLiveVoice, type LiveEvent } from "@/hooks/use-live-voice";
import { supportTopics, type SupportGuidance } from "@/lib/banking-guidance";

type Caption = {
  id: string;
  role: "user" | "assistant";
  text: string;
  start: number;
  end: number;
};

const topics: Array<{ icon: LucideIcon; title: string; example: string }> = [
  { icon: ArrowLeftRight, title: "الحوالات", example: "«سويت حوالة من أمس وما وصلت»" },
  { icon: CreditCard, title: "البطاقات", example: "«بطاقتي ما تشتغل عند الشراء»" },
  { icon: WalletCards, title: "الرسوم", example: "«شلون أعرف رسوم السحب من الصراف؟»" },
  { icon: FileSearch, title: "حالة الطلبات", example: "«أبغي أعرف شلون أتابع طلبي»" },
];

function isSupportGuidance(value: unknown): value is SupportGuidance {
  if (!value || typeof value !== "object") return false;
  if (!("service" in value) || typeof value.service !== "string") return false;
  if (!("title" in value) || typeof value.title !== "string") return false;
  if (!("steps" in value) || !Array.isArray(value.steps)) return false;
  if (!("safety" in value) || typeof value.safety !== "string") return false;
  return (
    supportTopics.some((topic) => topic === value.service) &&
    value.steps.every((step) => typeof step === "string")
  );
}

function appendCaption(captions: Caption[], event: LiveEvent): Caption[] {
  const role = event.type === "session.input_transcript.delta" ? "user" : "assistant";
  const delta = typeof event["delta"] === "string" ? event["delta"] : "";
  if (!delta.trim()) return captions;
  const start = typeof event["start_ms"] === "number" ? event["start_ms"] : 0;
  const end = typeof event["end_ms"] === "number" ? event["end_ms"] : start;

  for (let index = captions.length - 1; index >= 0; index--) {
    const caption = captions[index];
    if (!caption || caption.role !== role) continue;
    if (start <= caption.end + 600 && end >= caption.start - 600) {
      return captions.map((item, itemIndex) =>
        itemIndex === index
          ? { ...item, text: item.text + delta, start: Math.min(item.start, start), end: Math.max(item.end, end) }
          : item,
      );
    }
  }

  return [
    ...captions,
    { id: `${role}-${start}-${end}-${captions.length}`, role, text: delta, start, end },
  ];
}

function friendlyVoiceError(error: string) {
  if (/microphone|getUserMedia|permission|NotAllowed|audio input/i.test(error)) {
    return "ما قدرنا نوصل للمايكروفون. اسمح بالوصول إليه من إعدادات المتصفح، ثم جرب مرة ثانية.";
  }
  if (/media|heartbeat|network|connection|socket|startup|closed|gateway/i.test(error)) {
    return "ما ثبت الاتصال الصوتي. تأكد من الشبكة وابدأ مكالمة جديدة.";
  }
  return "صار عطل في المكالمة. جرب تبدأ مكالمة جديدة.";
}

function statusText(status: string, muted: boolean) {
  if (status === "connecting") return "جاري تجهيز المكالمة…";
  if (status === "connected") return muted ? "الميكروفون مكتوم" : "المكالمة شغالة — تكلم براحتك";
  if (status === "stopping") return "جاري إنهاء المكالمة…";
  if (status === "closed") return "انتهت المكالمة — تقدر تبدأ من جديد";
  return "جاهز يسمعك";
}

export function VoiceAgent() {
  const [captions, setCaptions] = useState<Caption[]>([]);
  const [guidance, setGuidance] = useState<SupportGuidance | null>(null);
  const [pending, setPending] = useState(false);
  const [greetingNotice, setGreetingNotice] = useState(false);
  const [usageSeconds, setUsageSeconds] = useState<number | null>(null);
  const transcriptRef = useRef<HTMLDivElement>(null);

  const onEvent = useCallback((event: LiveEvent) => {
    if (event.type === "session.input_transcript.delta" || event.type === "session.output_transcript.delta") {
      setCaptions((previous) => appendCaption(previous, event));
      if (event.type === "session.output_transcript.delta") setPending(false);
    } else if (event.type === "app.delegation.pending") {
      setPending(true);
      setGuidance(null);
    } else if (event.type === "app.banking.guidance" && isSupportGuidance(event["guidance"])) {
      setGuidance(event["guidance"]);
      setPending(false);
    } else if (event.type === "app.greeting.error") {
      setGreetingNotice(true);
    } else if (event.type === "app.greeting.accepted") {
      setGreetingNotice(false);
    } else if (event.type === "app.closed") {
      setPending(false);
    }

    if (event.type === "session.usage.updated" || event.type === "session.closed") {
      const seconds = event.usage?.seconds;
      if (typeof seconds === "number" && Number.isFinite(seconds) && seconds >= 0) {
        setUsageSeconds(seconds);
      }
    }
  }, []);
  const call = useLiveVoice({ onEvent });

  useEffect(() => {
    const transcript = transcriptRef.current;
    if (transcript) transcript.scrollTop = transcript.scrollHeight;
  }, [captions, guidance, pending]);

  const canStart = call.status === "idle" || call.status === "closed";
  const active = call.status === "connecting" || call.status === "connected";
  const connected = call.status === "connected";
  const error = call.error ? friendlyVoiceError(call.error) : null;

  function startCall() {
    setCaptions([]);
    setGuidance(null);
    setPending(false);
    setGreetingNotice(false);
    setUsageSeconds(null);
    call.start();
  }

  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-8 lg:px-8">
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
              <AudioLines className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-bold tracking-tight">سند</span>
                <span className="rounded-full bg-secondary px-2.5 py-1 text-[11px] font-semibold text-secondary-foreground">
                  تجربة صوتية
                </span>
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">مساعد دعم باللهجة الإماراتية</p>
            </div>
          </div>
          <div className="hidden items-center gap-2 rounded-full border bg-card px-3 py-2 text-xs font-medium text-muted-foreground sm:flex">
            <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
            لا تطلب بيانات سرية
          </div>
        </header>

        <section className="mt-8 max-w-3xl sm:mt-12">
          <div className="flex items-center gap-2 text-sm font-semibold text-primary">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            خدمة عملاء صوتية، بطريقة طبيعية
          </div>
          <h1 className="mt-3 text-3xl font-bold leading-tight tracking-tight sm:text-5xl">
            تكلم، وسند يسمعك ويرد عليك.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-8 text-muted-foreground sm:text-lg">
            اسأل عن الحوالات والبطاقات والرسوم وحالة الطلبات. ردود قصيرة باللهجة الإماراتية، مع نص مباشر للمحادثة.
          </p>
        </section>

        <div className="mt-8 grid items-start gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(300px,0.75fr)]">
          <div className="space-y-5">
            <section className="relative overflow-hidden rounded-[2rem] bg-voice-stage p-5 text-voice-stage-foreground shadow-xl sm:p-8" aria-label="المكالمة الصوتية">
              <div className="pointer-events-none absolute -left-20 -top-24 h-64 w-64 rounded-full bg-voice-glow/10 blur-3xl" aria-hidden="true" />
              <div className="relative flex flex-col items-center text-center">
                <div className="flex items-center gap-2 self-start rounded-full bg-voice-stage-foreground/10 px-3 py-1.5 text-xs font-medium">
                  <span className={`h-2 w-2 rounded-full ${connected ? "bg-voice-glow" : "bg-voice-stage-foreground/40"}`} aria-hidden="true" />
                  <span role="status">{statusText(call.status, call.muted)}</span>
                </div>

                <div className="relative mt-8 flex h-60 w-60 items-center justify-center sm:h-64 sm:w-64">
                  {connected && (
                    <>
                      <span className="voice-ring" aria-hidden="true" />
                      <span className="voice-ring voice-ring-delay" aria-hidden="true" />
                    </>
                  )}
                  <div className={`voice-orb flex h-36 w-36 items-center justify-center rounded-full sm:h-40 sm:w-40 ${connected ? "voice-orb-active" : ""}`}>
                    {connected ? (
                      <AudioLines className="h-14 w-14 text-voice-stage-foreground" aria-hidden="true" />
                    ) : (
                      <Mic className="h-12 w-12 text-voice-stage-foreground" aria-hidden="true" />
                    )}
                  </div>
                </div>

                <div className="mt-3 flex h-8 items-center justify-center gap-1" aria-hidden="true">
                  {connected && !call.muted &&
                    [14, 24, 32, 20, 28, 16, 26].map((height, index) => (
                      <span
                        key={`${height}-${index}`}
                        className="voice-bar"
                        style={{ height, animationDelay: `${index * 90}ms` }}
                      />
                    ))}
                </div>

                <p className="max-w-md text-sm leading-7 text-voice-stage-foreground/75">
                  {connected
                    ? "تقدر تقاطع سند أو تكتم الميكروفون في أي وقت."
                    : "اضغط زر البدء واسمح للمتصفح باستخدام الميكروفون."}
                </p>

                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  {canStart ? (
                    <button
                      type="button"
                      onClick={startCall}
                      className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-voice-stage-foreground px-7 py-3 text-base font-bold text-voice-stage transition hover:bg-voice-stage-foreground/90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-voice-glow"
                    >
                      <Phone className="h-5 w-5" aria-hidden="true" />
                      ابدأ المكالمة
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={call.stop}
                      disabled={call.status === "stopping"}
                      className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-destructive px-7 py-3 text-base font-bold text-destructive-foreground transition hover:bg-destructive/90 disabled:opacity-60"
                    >
                      <PhoneOff className="h-5 w-5" aria-hidden="true" />
                      إنهاء المكالمة
                    </button>
                  )}
                  {connected && (
                    <button
                      type="button"
                      onClick={() => call.setMuted(!call.muted)}
                      className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-voice-stage-foreground/20 bg-voice-stage-foreground/10 px-5 py-3 text-sm font-semibold text-voice-stage-foreground transition hover:bg-voice-stage-foreground/15"
                    >
                      {call.muted ? <Mic className="h-5 w-5" aria-hidden="true" /> : <MicOff className="h-5 w-5" aria-hidden="true" />}
                      {call.muted ? "إلغاء كتم الميكروفون" : "كتم الميكروفون"}
                    </button>
                  )}
                </div>

                {call.playbackBlocked && (
                  <button
                    type="button"
                    onClick={call.resumePlayback}
                    className="mt-4 inline-flex items-center gap-2 rounded-full bg-voice-glow px-5 py-2.5 text-sm font-bold text-voice-stage"
                  >
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                    تشغيل صوت المساعد
                  </button>
                )}

                <audio ref={call.audioRef} controls aria-label="صوت المساعد" className="mt-5 h-9 w-full max-w-sm" />

                {error && (
                  <p role="alert" className="mt-4 max-w-lg rounded-2xl bg-destructive/15 px-4 py-3 text-sm leading-6 text-voice-stage-foreground">
                    {error}
                  </p>
                )}
                {greetingNotice && !error && (
                  <p role="status" className="mt-4 text-sm text-voice-stage-foreground/75">
                    المكالمة متصلة، لكن التحية تأخرت. تقدر تبدأ الكلام الحين.
                  </p>
                )}
                {usageSeconds !== null && (
                  <p className="mt-4 text-xs text-voice-stage-foreground/55">
                    مدة الصوت المسجلة: {new Intl.NumberFormat("ar-AE").format(Math.max(15, Math.round(usageSeconds)))} ثانية
                  </p>
                )}
              </div>
            </section>

            <section className="rounded-[2rem] border bg-card p-5 shadow-sm sm:p-6" aria-labelledby="transcript-title">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 id="transcript-title" className="text-lg font-bold">نص المحادثة</h2>
                  <p className="mt-1 text-sm text-muted-foreground">يظهر الكلام هنا أثناء المكالمة</p>
                </div>
                {pending && (
                  <span role="status" className="rounded-full bg-secondary px-3 py-1.5 text-xs font-semibold text-secondary-foreground">
                    سند يجهّز الرد…
                  </span>
                )}
              </div>
              <div ref={transcriptRef} className="mt-5 max-h-80 min-h-44 space-y-4 overflow-y-auto pe-1" aria-label="نص المكالمة المباشر">
                {captions.length === 0 ? (
                  <div className="flex min-h-44 flex-col items-center justify-center rounded-3xl bg-muted px-6 text-center">
                    <AudioLines className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
                    <p className="mt-3 text-sm font-medium">المحادثة بتظهر هنا</p>
                    <p className="mt-1 text-xs leading-6 text-muted-foreground">ابدأ المكالمة وقل مثلاً: «حياك الله، عندي سؤال عن حوالة»</p>
                  </div>
                ) : (
                  captions.map((caption) => (
                    <div key={caption.id} className={`flex gap-3 ${caption.role === "user" ? "flex-row-reverse" : ""}`}>
                      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${caption.role === "assistant" ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"}`} aria-hidden="true">
                        {caption.role === "assistant" ? "س" : "أنت"}
                      </span>
                      <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-7 ${caption.role === "assistant" ? "rounded-ts-sm bg-muted" : "rounded-te-sm bg-secondary text-secondary-foreground"}`}>
                        <span className="sr-only">{caption.role === "assistant" ? "سند: " : "أنت: "}</span>
                        <span className="whitespace-pre-wrap">{caption.text}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>

            {guidance && (
              <section className="rounded-[2rem] border border-primary/20 bg-primary/5 p-5 sm:p-6" aria-labelledby="guidance-title">
                <div className="flex items-center gap-2 text-primary">
                  <Landmark className="h-5 w-5" aria-hidden="true" />
                  <h2 id="guidance-title" className="font-bold">إرشاد عام: {guidance.title}</h2>
                </div>
                <ul className="mt-4 space-y-3 text-sm leading-7">
                  {guidance.steps.map((step) => (
                    <li key={step} className="flex gap-3">
                      <span className="mt-3 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-4 border-t border-primary/15 pt-4 text-xs leading-6 text-muted-foreground">{guidance.safety}</p>
              </section>
            )}
          </div>

          <aside className="space-y-5">
            <section className="rounded-[2rem] border bg-card p-5 shadow-sm sm:p-6" aria-labelledby="topics-title">
              <h2 id="topics-title" className="text-lg font-bold">شنو تقدر تسأل؟</h2>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">اختار موضوعاً واسأل عنه بصوتك</p>
              <ul className="mt-5 space-y-3">
                {topics.map((topic) => {
                  const Icon = topic.icon;
                  return (
                    <li key={topic.title} className="rounded-2xl bg-muted p-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-card text-primary shadow-sm">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold">{topic.title}</h3>
                          <p className="mt-1 text-xs leading-6 text-muted-foreground">{topic.example}</p>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>

            <section className="rounded-[2rem] bg-secondary p-5 text-secondary-foreground sm:p-6" aria-labelledby="safety-title">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                <h2 id="safety-title" className="font-bold">خصوصيتك أولاً</h2>
              </div>
              <p className="mt-3 text-sm leading-7">
                لا تشارك رقم البطاقة كاملاً، أو CVV، أو الرقم السري، أو كلمة المرور، أو رمز OTP.
              </p>
              <p className="mt-3 text-xs leading-6 opacity-75">
                سند يعطي إرشادات عامة فقط. التحقق من الحساب أو تنفيذ العمليات يتم عبر القنوات الرسمية.
              </p>
            </section>

            <section className="rounded-[2rem] border border-dashed p-5 text-center sm:p-6">
              <p className="text-xs leading-6 text-muted-foreground">
                هذا نموذج تجريبي مستقل، وليس تابعاً لبنك المشرق أو أي جهة مالية، ولا يحتوي على بيانات عملاء حقيقية.
              </p>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}
