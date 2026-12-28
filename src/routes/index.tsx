import { createFileRoute } from "@tanstack/react-router";

import { VoiceAgent } from "@/components/voice-agent";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "سند — مساعد الدعم الصوتي الإماراتي" },
      {
        name: "description",
        content: "تجربة مساعد صوتي إماراتي للإرشادات البنكية العامة، مع ميكروفون ونص مباشر وحدود أمان واضحة.",
      },
      { property: "og:title", content: "سند — مساعد الدعم الصوتي الإماراتي" },
      {
        property: "og:description",
        content: "تكلم مع سند باللهجة الإماراتية واسأل عن الحوالات والبطاقات والرسوم وحالة الطلبات.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return <VoiceAgent />;
}
