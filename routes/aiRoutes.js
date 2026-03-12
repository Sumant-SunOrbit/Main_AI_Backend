import express from 'express';
import { createExamWithQuestions, createCourse } from '../controller/aiController.js';

const router = express.Router();

router.post('/create-exam', createExamWithQuestions);
router.post('/create-course', createCourse);

export default router;