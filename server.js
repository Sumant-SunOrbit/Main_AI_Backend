import express from 'express';
import mongoose from 'mongoose';
import multer from 'multer';
import cors from 'cors';
import dotenv from 'dotenv';
import aiRoutes from './routes/aiRoutes.js';

// 1. Load Environment Variables
dotenv.config();

// 2. Initialize Express
const app = express();

// 3. Middlewares
app.use(express.json({ limit: '50mb' }));

// Simplified CORS - Allows your frontends and Client Backend to connect safely
app.use(cors({
  origin: "*", // For now, let's allow all origins to guarantee it works. You can restrict this later.
  methods: ["GET", "POST", "PUT", "DELETE"],
  credentials: true
}));

// 4. Serverless Database Connection
let isConnected = false; 

const ensureDbConnection = async (req, res, next) => {
  if (isConnected) return next(); 
  
  try {
    if (!process.env.MONGO_URI) {
        console.error("MONGO_URI is missing!");
        return res.status(500).json({ message: "Database config missing" });
    }
    const db = await mongoose.connect(process.env.MONGO_URI);
    isConnected = db.connections[0].readyState === 1;
    console.log('Connected to MongoDB');
    next(); 
  } catch (error) {
    console.error("DB Connection Error:", error);
    res.status(500).json({ message: "Database connection failed" });
  }
};

// 5. Apply DB Middleware
app.use('/api', ensureDbConnection);

// 6. Set up Multer (Required to read the PDF files in memory)
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// 7. Routes
app.use('/api/ai/sop', upload.any(), aiRoutes);

// 8. Health Check Route
app.get('/', (req, res) => {
  res.status(200).json({ message: 'SunOrbit AI Backend is running flawlessly on Vercel! 🚀' });
});

// 9. Export for Vercel Serverless
export default app;