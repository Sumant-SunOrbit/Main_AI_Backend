import mongoose from 'mongoose';

const examSchema = new mongoose.Schema({
  name: { type: String, required: true }, 
  departmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

  questions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Question' }],

  durationMinutes: { type: Number, default: 30 },
  passingMarks: { type: Number, default: 40 },
  totalMarks: { type: Number }, 
  
  // 🟢 UPDATED: Scheduling fields
  scheduledAt: { type: Date }, // Start time
  endScheduledAt: { type: Date }, // NEW: End time
  isActive: { type: Boolean, default: true },

  certificateConfig: {
    enabled: { type: Boolean, default: false },
    backgroundImageId: { type: mongoose.Schema.Types.ObjectId, ref: 'SOPFile' },
    namePos: { x: { type: Number, default: 50 }, y: { type: Number, default: 40 }, color: { type: String, default: '#000000' }, size: { type: Number, default: 32 } },
    coursePos: { x: { type: Number, default: 50 }, y: { type: Number, default: 55 }, color: { type: String, default: '#333333' }, size: { type: Number, default: 24 } },
    datePos: { x: { type: Number, default: 30 }, y: { type: Number, default: 80 }, color: { type: String, default: '#666666' }, size: { type: Number, default: 16 } },
    scorePos: { x: { type: Number, default: 70 }, y: { type: Number, default: 80 }, color: { type: String, default: '#666666' }, size: { type: Number, default: 16 } },
  },

  createdAt: { type: Date, default: Date.now }
});

const Exam = mongoose.model('Exam', examSchema);
export default Exam;