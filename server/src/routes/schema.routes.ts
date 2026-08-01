import { Router } from 'express';
import { extractSchema } from '../services/schema.service';
import { embedSchema } from '../services/rag.service';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const schema = await extractSchema();
    res.json(schema);
  } catch (error) {
    res.status(500).json({ error: 'Failed to extract schema' });
  }
});

router.post('/embed', async (req, res) => {
  try {
    const result = await embedSchema();
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: 'Failed to embed schema' });
  }
});

export default router;
