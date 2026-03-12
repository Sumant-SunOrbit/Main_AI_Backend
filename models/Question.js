import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema({
  courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', index: true },
  questionText: { type: String, required: true },
  
  marks: { type: Number, required: true, default: 1 },

  type: { 
    type: String, 
    enum: ['single', 'multiple', 'true_false', 'paragraph'], // Added 'true_false' & 'paragraph'
    required: true 
  },
  
  // For MCQs/True-False
  options: [{
    text: { type: String, required: true },
    isCorrect: { type: Boolean, default: false }
  }],
  
  // For Paragraph/Subjective questions (AI evaluation reference)
  correctAnswerText: { type: String }, 

  difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], default: 'Medium' },
  createdAt: { type: Date, default: Date.now }
});

const Question = mongoose.model('Question', questionSchema);
export default Question;