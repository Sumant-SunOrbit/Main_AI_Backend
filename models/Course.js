// import mongoose from 'mongoose';

// const courseSchema = new mongoose.Schema({
//   title: { type: String, required: true },
//   description: String,
//   departmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true },
//   createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // The HOD
  
//   // Array to hold multiple PDFs
//   sopFiles: [{
//     fileId: { type: mongoose.Schema.Types.ObjectId, ref: 'SOPFile' },
//     url: String,
//     filename: String
//   }],
  
//   // Extracted text from ALL PDFs is stored here
//   sopTextContent: { type: String }, 

//   // Array to link multiple exams to this course
//   linkedExams: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Exam' }],

//   // ✅ HISTORY & SOFT DELETE TRACKING
//   isDeleted: { type: Boolean, default: false },
//   history: [{
//     action: { type: String, enum: ['Created', 'Edited', 'Deleted'], required: true },
//     by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
//     at: { type: Date, default: Date.now }
//   }],

//   createdAt: { type: Date, default: Date.now }
// });

// const Course = mongoose.model('Course', courseSchema);
// export default Course;



import mongoose from 'mongoose';

const courseSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: String,
  departmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  
  sopFiles: [{
    fileId: { type: mongoose.Schema.Types.ObjectId, ref: 'SOPFile' },
    url: String,
    filename: String
  }],
  
  sopTextContent: { type: String }, 
  linkedExams: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Exam' }],

  // ✅ NEW FIELDS REQUIRED FOR EDIT/DELETE HISTORY
  isDeleted: { type: Boolean, default: false },
  history: [{
    action: { type: String, enum: ['Created', 'Edited', 'Deleted'], required: true },
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    at: { type: Date, default: Date.now }
  }],

  createdAt: { type: Date, default: Date.now }
});

const Course = mongoose.model('Course', courseSchema);
export default Course;