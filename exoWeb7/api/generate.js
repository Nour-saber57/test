import { GoogleGenAI } from "@google/genai";

// 1. دي البداية: الكود بياخد المفتاح من مكان سري اسمه Environment Variable
const ai = new GoogleGenAI({});

// دي الوظيفة الأساسية اللي بتستقبل الطلبات
export default async function handler(request, response) {
  if (request.method !== 'POST') {
    return response.status(405).send('Method Not Allowed');
  }

  // التعديل هنا: بنستقبل الـ 'prompt' و الـ 'image' (الـ Base64 اللي جاي من الفرونت إند)
  const { prompt, image } = request.body; 

  if (!prompt) {
    return response.status(400).json({ error: 'Prompt is required' });
  }

  try {
    // تجهيز مصفوفة المحتوى. بنحط الـ prompt كنص في الأول
    const contents = [{ text: prompt }];

    if (image) {
      // لو فيه صورة مبعوتة بـ Base64، بنضيفها للـ contents
      contents.push({
        inlineData: {
          // ده كود الصورة اللي الفرونت إند بعته
          data: image,
          // نوع الملف: هنا بنفترض إنه JPEG، وممكن تعديله لو احتاج الأمر
          mimeType: "image/jpeg" 
        }
      });
    }

    // 2. هنا بنكلم موديل Gemini (هيقدر يقرأ النص والصورة معاً)
    const result = await ai.generateContent({
      model: "gemini-2.5-flash", 
      contents: contents, // بنبعت الـ contents اللي جهزناه (سواء نص فقط أو نص وصورة)
      config: {
        // طلب الرد بصيغة JSON عشان الفرونت إند يعرف يحلله بسهولة
        responseMimeType: "application/json", 
      }
    });

    // 3. بنرجع الرد على الفرونت إند بتاعك
    response.status(200).json({
      text: result.text
    });

  } catch (error) {
    console.error(error);
    response.status(500).json({ error: 'Failed to generate content' });
  }
}
