import { Router } from 'express';
import multer from 'multer';
import { transcribeAudio } from '../services/speech.service';

const router = Router();
const upload = multer({ dest: 'uploads/' }); // Temporary storage for audio files

router.post('/transcribe', upload.single('audio'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No audio file provided' });
  }

  try {
    const text = await transcribeAudio(req.file.path);
    res.json({ text });
  } catch (error: any) {
    console.error('Speech endpoint error:', error);
    res.status(500).json({ error: 'Failed to transcribe audio', details: error.message });
  }
});

export default router;
