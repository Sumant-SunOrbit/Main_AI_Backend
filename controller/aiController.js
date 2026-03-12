import { GoogleGenerativeAI } from "@google/generative-ai";
import Course from '../models/Course.js';
import Exam from '../models/Exam.js';
import Question from '../models/Question.js';
import SOPFile from '../models/SOPFile.js';
import Credential from '../models/Credential.js'; 

// ==========================================
// 🧠 UNIFIED AI PROMPT GENERATOR
// ==========================================
const buildExamPrompt = (singleCount, multipleCount, tfCount, paraCount, additionalText) => {
  const totalRequired = (Number(singleCount) || 0) + (Number(multipleCount) || 0) + (Number(tfCount) || 0) + (Number(paraCount) || 0);
  const maxAllowed = totalRequired + 3; 

  return `
    Act as a professional School Teacher and Exam Setter. Generate an exam based EXCLUSIVELY on the attached PDF document and/or provided text.
    
    ### OBJECTIVE & COUNT LIMITS:
    Your goal is to generate EXACTLY ${totalRequired} questions based on the target breakdown below. You may add up to 3 extra "bonus" questions if the content warrants it, but you MUST NOT exceed ${maxAllowed} questions in total. 

    ### Very Important that Create the questions as per Question Type count below
    ##Target Breakdown:
    - # Single Choice (1 correct): EXACTLY ${singleCount || 0}
    - # Multiple Choice (1+ correct): EXACTLY ${multipleCount || 0}
    - # True/False: EXACTLY ${tfCount || 0}
    - # Paragraph/Subjective: EXACTLY ${paraCount || 0}

    ### STRICT RULES:
    1. HARD STOP ON COUNT: Count your generated questions carefully. Do NOT output more than ${maxAllowed} questions under any circumstances.
    2. NO OUTSIDE KNOWLEDGE: Every question and correct answer must be verifiable using ONLY the provided PDF/Source Content.
    3. DISTRACTORS: For 'single' and 'multiple' choice, provide exactly 4 options. Incorrect options must be plausible but clearly wrong based on the text.
    4. TRUE/FALSE: Must have exactly 2 options: "True" and "False".
    5. PARAGRAPH: Provide a comprehensive 'correctAnswerText' that summarizes the key points from the text for grading.
    6. JSON FORMAT: Output ONLY a raw, valid JSON array. No conversational text. No markdown backticks.

    # Most Important point Do not generate more questions than ${maxAllowed}.
    
    ### SCHEMA REFERENCE:
    [{
      "questionText": "string",
      "type": "single" | "multiple" | "true_false" | "paragraph",
      "options": [{ "text": "string", "isCorrect": boolean }],
      "correctAnswerText": "string (for paragraph type only)",
      "difficulty": "Medium",
      "marks": 1
    }]

    Additional Instructions/Context: "${additionalText || 'None'}"
  `;
};

// ==========================================
// 🚀 FAILOVER LOGIC
// ==========================================
export const generateWithFailover = async (promptParts) => {
  const keysToTry = [];
  const envKey = process.env.GEMINI_API_KEY;
  if (envKey) keysToTry.push({ key: envKey, source: 'ENV' });

  const dbCredentials = await Credential.find({ service: 'GEMINI', isActive: true }).sort({ lastUsed: 1 });
  dbCredentials.forEach(cred => {
    if (cred.apiKey) keysToTry.push({ key: cred.apiKey, source: 'DB', id: cred._id });
  });

  if (keysToTry.length === 0) throw new Error("No valid API keys found.");

  let lastError = null;
  const timeoutMs = 180000; 

  for (const cred of keysToTry) {
    try {
      const genAI = new GoogleGenerativeAI(cred.key);
      const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" }); 
      
      const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error(`TIMEOUT_EXCEEDED`)), timeoutMs));
      
      const result = await Promise.race([ model.generateContent(promptParts), timeoutPromise ]);
      const response = await result.response;
      
      if (response.text()) {
        if (cred.source === 'DB' && cred.id) {
            await Credential.findByIdAndUpdate(cred.id, { $inc: { usageCount: 1 }, $set: { lastUsed: new Date() } });
        }
        return response.text();
      }
    } catch (error) {
      lastError = error;
      if (error.status === 400) break; 
    }
  }
  throw lastError || new Error("All API keys failed or timed out.");
};

// ==========================================
// 📝 CREATE EXAM WITH QUESTIONS
// ==========================================
export const createExamWithQuestions = async (req, res) => {
  try {
    const { name, singleCount, multipleCount, tfCount, paraCount, additionalText, userId, departmentId } = req.body;
    
    if (!departmentId) return res.status(400).json({ message: "No Department Assigned" });

    const promptText = buildExamPrompt(singleCount, multipleCount, tfCount, paraCount, additionalText);
    const promptParts = [promptText];

    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        promptParts.push({
          inlineData: {
            data: file.buffer.toString("base64"), 
            mimeType: file.mimetype || "application/pdf"
          }
        });
      }
    } else if (req.file) { 
      promptParts.push({
        inlineData: {
          data: req.file.buffer.toString("base64"), 
          mimeType: req.file.mimetype || "application/pdf"
        }
      });
    }

    if (promptParts.length === 1 && !additionalText) {
      return res.status(400).json({ message: "No source content (PDF or Text) provided." });
    }

    const aiResponseText = await generateWithFailover(promptParts);
    const cleanedText = aiResponseText.replace(/```json/g, '').replace(/```/g, '').trim();
    const generatedData = JSON.parse(cleanedText);

    const questionsToSave = generatedData.map(q => ({
      ...q,
      marks: q.type === 'paragraph' ? 5 : 1
    }));
    
    const savedQuestions = await Question.insertMany(questionsToSave);
    const questionIds = savedQuestions.map(q => q._id);
    const totalMarks = savedQuestions.reduce((sum, q) => sum + q.marks, 0);

    const exam = await Exam.create({
      name, departmentId, createdBy: userId, questions: questionIds, durationMinutes: 30, totalMarks, isActive: false
    });

    res.status(201).json({ message: "Exam Created Successfully", exam });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ==========================================
// 📚 CREATE COURSE 
// ==========================================
export const createCourse = async (req, res) => {
  try {
    const { title, description, generateExam, examTitle, singleCount, multipleCount, tfCount, paraCount, additionalText, userId, departmentId } = req.body;
    let linkedExamIds = req.body.linkedExamIds ? JSON.parse(req.body.linkedExamIds) : [];
    
    let attachedSops = [];
    let primaryPdfUrl = "text-only";
    
    const promptText = buildExamPrompt(singleCount, multipleCount, tfCount, paraCount, additionalText);
    const promptParts = [promptText];

    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        const newFile = await SOPFile.create({
          filename: file.originalname, contentType: file.mimetype, data: file.buffer, size: file.size
        });
        const url = `/api/files/${newFile._id}`;
        attachedSops.push({ fileId: newFile._id, url, filename: file.originalname });
        if (primaryPdfUrl === "text-only") primaryPdfUrl = url;

        promptParts.push({
          inlineData: {
            data: file.buffer.toString("base64"),
            mimeType: file.mimetype || "application/pdf"
          }
        });
      }
    }

    if (generateExam === 'true') {
        const aiResponseText = await generateWithFailover(promptParts);
        const cleanedText = aiResponseText.replace(/```json/g, '').replace(/```/g, '').trim();
        const generatedData = JSON.parse(cleanedText);

        const questionsToSave = generatedData.map(q => ({
            ...q,
            marks: q.type === 'paragraph' ? 5 : 1
        }));

        const savedQuestions = await Question.insertMany(questionsToSave);
        const totalMarks = savedQuestions.reduce((sum, q) => sum + q.marks, 0);

        const newExam = await Exam.create({
          name: examTitle || `${title} - Auto Exam`,
          departmentId, 
          createdBy: userId, 
          questions: savedQuestions.map(q => q._id), 
          totalMarks, 
          durationMinutes: 30,
          isActive: false 
        });
        linkedExamIds.push(newExam._id);
    }

    const course = await Course.create({
      title, description, departmentId, createdBy: userId,
      pdfUrl: primaryPdfUrl, sopFiles: attachedSops, linkedExams: linkedExamIds,
      history: [{ action: 'Created', by: userId }]
    });

    res.status(201).json(course);
  } catch (error) { 
    res.status(500).json({ message: error.message }); 
  }
};