import fs from 'fs';
import FormData from 'form-data';
import axios from 'axios';

export const transcribeAudio = async (filePath: string): Promise<string> => {
  try {
    // Determine the API URL (can be OpenAI or a local Whisper compatible API)
    const apiUrl = process.env.WHISPER_API_URL || 'https://api.openai.com/v1/audio/transcriptions';
    const apiKey = process.env.WHISPER_API_KEY || process.env.OPENAI_API_KEY;

    if (!apiKey && apiUrl.includes('openai.com')) {
      throw new Error('OpenAI API key is missing for Whisper');
    }

    const form = new FormData();
    form.append('file', fs.createReadStream(filePath));
    form.append('model', 'whisper-1');

    const headers = {
      ...form.getHeaders(),
      ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {})
    };

    const response = await axios.post(apiUrl, form, { headers });

    // Clean up the file after processing
    fs.unlinkSync(filePath);

    return response.data.text;
  } catch (error) {
    console.error('Error transcribing audio:', error);
    // Cleanup if it fails
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    throw error;
  }
};
