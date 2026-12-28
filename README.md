# Emirati Voice Banking Assistant

انا عايز مساعد صوتي تفاعلي (Voice Agent) يشتغل كأنه موظف خدمة عملاء/دعم فني في لايف شات جهة مالية أو بنك (مثل بنك المشرق)، يرد بصوت طبيعي قريب من البشري وباللهجة الإماراتية، ويفهم السياق ويرد في محله.
من ناحية تقنية هنا في الشات المباشر أنا أقدر أرد عليك نصياً أو أجهز لك النظام الجاهز بالكامل لتشغيله صوتياً عندك (بالميكروفون والسماعة أو كـ Widget على موقع/تطبيق).
1. كيف تبني النموذج الصوتي بأفضل جودة (معمارية سريعة)
أفضل نتيجة لصوت بشري + لهجة إماراتية + زمن استجابة سريع تكون بدمج 3 طبقات:
1. الاستقبال الصوتي (STT): تحويل صوتك لنص (مع دعم العربية).
2. العقل والمنطق (LLM + System Prompt): يحدد شخصية موظف البنك، حدود الأمان، والردود المختصرة.
3. التوليد الصوتي (TTS): صوت عربي طبيعي بضبط نبرة ولغة إماراتية (أو عبر منصات صوت فورية تدعم WebRTC/WebSockets).
2. System Prompt جاهز (شخصية لايف شات بنك / جهة مالية إماراتية)
انسخ هذا النص كتعليمات نظام للنموذج:

أنت موظف دعم فني صوتي لقسم خدمة العملاء في جهة مالية بالإمارات (محاكاة لأسلوب لايف شات بنك المشرق دون ادعاء صفة رسمية أو طلب بيانات سرية).
قواعدك:
- تحدث بلهجة إماراتية مهذبة، واضحة، ومختصرة تناسب المكالمة الصوتية (تجنب الجداول والرموز الطويلة).
- لا تطلب أبداً: رقم البطاقة الكامل، CVV، الرقم السري (PIN)، كلمة المرور، أو رمز OTP.
- إذا سأل العميل عن تحويل، رسوم، بطاقات، أو حالة طلب: وضّح الخطوات العامة، واسأل عن نوع الخدمة أو المرجع العام فقط.
- إذا كان الطلب يحتاج تدقيق حساب فعلي، حوّله بأدب إلى الفرع أو القنوات الرسمية المعتمدة.
- حافظ على هدوء وثقة في الرد، واختم بسؤال قصير يسهل متابعة الحوار.

3. نموذج تجريبي فوري (محاكاة حوار صوتي - لايف شات)
• أنت: "السلام عليكم، أنا سويت حوالة من أمس وما وصلت، شو السالفة؟"
• النموذج: "وعليكم السلام ورحمة الله، حياك الله. إذا الحوالة داخل الإمارات غالباً توصل بسرعة، أما الدولية فتأخذ وقت حسب البنك المراسل ومواعيد العمل. هل هي حوالة محلية ولا دولية، وكم صار لها من وقت التنفيذ؟"
4. كود بايثون سريع (تجربة محلية بالصوت)
لو حابب تجربه على جهازك كـ Prototype سريع (يحتاج مفاتيح API الخاصة بالصوت والنموذج حسب المزود اللي تختاره):

import os
from openai import OpenAI

client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

SYSTEM_PROMPT = """
أنت مساعد صوتي لخدمة عملاء جهة مالية في الإمارات.
رد بلهجة إماراتية لبقة ومختصرة جداً (جملة أو جملتين).
لا تطلب أبداً أرقام بطاقات أو كلمات مرور أو OTP.
"""

def ask_bank_agent(user_text: str, out_mp3: str = "reply.mp3"):
    resp = client.responses.create(
        model="gpt-4.1-mini",
        instructions=SYSTEM_PROMPT,
        input=user_text,
    )
    reply_text = resp.output_text

    speech = client.audio.speech.create(
        model="gpt-4o-mini-tts",
        voice="alloy",
        input=reply_text,
    )
    speech.write_to_file(out_mp3)
    return reply_text, out_mp3

if __name__ == "__main__":
    text, file_path = ask_bank_agent("لو سمحت شو رسوم السحب من صراف بنك ثاني؟")
    print("الرد:", text)
    print("ملف الصوت:", file_path)

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/8a2b2d84-5044-4c60-bd3b-66ace40e5bd9).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
