import { Router } from 'express';
import translateRoutes from './translate.routes';

const router = Router();

router.use('/translate', translateRoutes);

export default router;
