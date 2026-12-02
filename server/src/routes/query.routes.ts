import { Router, Response } from 'express';
import { generateSql } from '../services/sql.service';
import { validateSql } from '../utils/sqlValidator';
import { executeAndAnalyze } from '../services/analysis.service';
import { optionalAuth, AuthRequest } from '../middleware/auth.middleware';
import { recordQueryHistory } from '../services/auth.service';

const router = Router();

router.post('/', optionalAuth, async (req: AuthRequest, res: Response) => {
  const { question } = req.body;

  if (!question) {
    return res.status(400).json({ error: 'Question is required' });
  }

  try {
    // 1. Generate SQL
    const sql = await generateSql(question);

    // 2. Validate SQL
    const validation = validateSql(sql);
    if (!validation.isValid) {
      return res.status(400).json({ 
        error: 'Generated SQL was unsafe or invalid', 
        details: validation.error,
        sql 
      });
    }

    // 3. Execute and Analyze
    const { data, summary } = await executeAndAnalyze(sql, question);

    // 4. Record query in the authenticated user's profile history
    if (req.user) {
      await recordQueryHistory(req.user.id, {
        question,
        sql,
        summary,
        rowCount: Array.isArray(data) ? data.length : 0,
      });
    }

    res.json({
      sql,
      data,
      summary
    });
  } catch (error: any) {
    console.error('Query endpoint error:', error);
    res.status(500).json({ error: 'An error occurred while processing the query', details: error.message });
  }
});

export default router;
