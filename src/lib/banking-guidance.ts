export const supportTopics = [
  "local_transfer",
  "international_transfer",
  "card_issue",
  "atm_fees",
  "application_status",
  "account_verification",
] as const;

export type SupportTopic = (typeof supportTopics)[number];
export type SupportGuidanceInput = { service: SupportTopic };
export type SupportGuidance = {
  service: SupportTopic;
  title: string;
  steps: string[];
  safety: string;
};

export const BANKING_SAFETY_NOTICE =
  "لا تشارك رقم البطاقة كاملاً أو CVV أو PIN أو كلمة المرور أو OTP. استخدم القنوات الرسمية للتحقق من حسابك.";

const guidanceByTopic: Record<SupportTopic, { title: string; steps: string[] }> = {
  local_transfer: {
    title: "الحوالات داخل الإمارات",
    steps: [
      "راجع حالة العملية ووقت تنفيذها وبيانات المستفيد في التطبيق الرسمي.",
      "إذا تأخرت أكثر من المتوقع، تواصل مع القناة الرسمية ومعك المرجع العام للعملية فقط.",
    ],
  },
  international_transfer: {
    title: "الحوالات الدولية",
    steps: [
      "المدة تتأثر بالبنك المراسل ومواعيد العمل ووقت قطع المعالجة وإجراءات التدقيق.",
      "راجع حالة العملية في القناة الرسمية، واستخدم المرجع العام عند طلب المتابعة.",
    ],
  },
  card_issue: {
    title: "مشكلة في البطاقة",
    steps: [
      "تأكد من أن البطاقة مفعّلة ومن إعدادات الشراء عبر الإنترنت أو الاستخدام الدولي في التطبيق الرسمي.",
      "إذا كانت البطاقة مفقودة أو مسروقة، أوقفها فوراً من القناة الرسمية وتواصل مع البنك.",
    ],
  },
  atm_fees: {
    title: "رسوم الصراف الآلي",
    steps: [
      "الرسوم تختلف حسب نوع البطاقة والشبكة والبنك المشغّل للصراف.",
      "راجع جدول الرسوم الرسمي أو الرسالة الظاهرة قبل تأكيد السحب؛ لا أستطيع تأكيد مبلغ لبنك بعينه.",
    ],
  },
  application_status: {
    title: "متابعة حالة طلب",
    steps: [
      "استخدم المرجع العام للطلب في التطبيق أو القناة الرسمية لمعرفة آخر حالة موثقة.",
      "إذا كان الطلب يحتاج مستندات أو مراجعة، أكمل الخطوة من القناة الرسمية فقط.",
    ],
  },
  account_verification: {
    title: "التحقق من الحساب",
    steps: [
      "لا يمكن لهذه التجربة الوصول إلى حساب أو تأكيد رصيد أو حالة عميل.",
      "للتدقيق الفعلي، استخدم التطبيق الرسمي أو مركز الاتصال المعتمد أو زر الفرع.",
    ],
  },
};

export function getBankingGuidance(args: SupportGuidanceInput): SupportGuidance {
  return { service: args.service, ...guidanceByTopic[args.service], safety: BANKING_SAFETY_NOTICE };
}

export function bankingGuidanceArguments(value: unknown): SupportGuidanceInput {
  if (
    !value ||
    typeof value !== "object" ||
    !("service" in value) ||
    typeof value.service !== "string" ||
    Object.keys(value).some((key) => key !== "service")
  ) {
    throw new Error("Invalid banking guidance arguments");
  }
  const service = supportTopics.find((topic) => topic === value.service);
  if (!service) throw new Error("Unsupported banking guidance topic");
  return { service };
}
