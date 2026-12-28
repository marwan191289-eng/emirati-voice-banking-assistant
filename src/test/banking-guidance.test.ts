import {
  BANKING_SAFETY_NOTICE,
  bankingGuidanceArguments,
  getBankingGuidance,
  supportTopics,
} from "@/lib/banking-guidance";

describe("banking guidance", () => {
  it("returns general local-transfer guidance without inventing a completion time", () => {
    const guidance = getBankingGuidance({ service: "local_transfer" });
    expect(guidance.title).toBe("الحوالات داخل الإمارات");
    expect(guidance.steps.join(" ")).toContain("المرجع العام");
    expect(guidance.steps.join(" ")).not.toMatch(/\d+\s*(?:ساعة|يوم|أيام)/);
  });

  it("rejects tool arguments that include unexpected customer data", () => {
    expect(() =>
      bankingGuidanceArguments({ service: "card_issue", cardNumber: "4111111111111111" }),
    ).toThrow("Invalid banking guidance arguments");
  });

  it("keeps the sensitive-data warning on every support topic", () => {
    for (const service of supportTopics) {
      expect(getBankingGuidance({ service }).safety).toBe(BANKING_SAFETY_NOTICE);
    }
    expect(BANKING_SAFETY_NOTICE).toContain("OTP");
    expect(BANKING_SAFETY_NOTICE).toContain("كلمة المرور");
  });
});
