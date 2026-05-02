import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Routes
import authRoutes from './routes/authRoutes.js';
import memberRoutes from './routes/memberRoutes.js';
import financeRoutes from './routes/financeRoutes.js';
import intelligenceRoutes from './routes/intelligenceRoutes.js';
import onboardingRoutes from './routes/onboardingRoutes.js';
import importRoutes from './routes/importRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import eventRoutes from './routes/eventRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import attendanceRoutes from './routes/attendanceRoutes.js';
import tenantRoutes from './routes/tenantRoutes.js';

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/members', memberRoutes);
app.use('/api/finance', financeRoutes);
app.use('/api/intelligence', intelligenceRoutes);
app.use('/api/onboarding', onboardingRoutes);
app.use('/api/import', importRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/tenants', tenantRoutes);

// Health Check
app.get('/api/health', (req, res) => {
    res.json({ status: true, message: 'Gatherly API is running', timestamp: new Date().toISOString() });
});

// Catch-all 404 for API routes
app.all(/\/api\/.*/, (req, res) => {
    res.status(404).json({
        status: false,
        status_code: 404,
        message: `Route ${req.originalUrl} not found`
    });
});

// Centralized Error Handler
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(err.status || 500).json({
        status: false,
        status_code: err.status || 500,
        message: err.message || 'Something went wrong!',
        errors: process.env.NODE_ENV === 'development' ? err : {}
    });
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Gatherly API running on http://localhost:${PORT}`);
});

export default app;
