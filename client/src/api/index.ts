import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const sendQuery = async (question: string) => {
  const response = await axios.post(`${API_URL}/query`, { question });
  return response.data;
};

export const transcribeAudio = async (audioBlob: Blob) => {
  const formData = new FormData();
  formData.append('audio', audioBlob, 'recording.webm');
  
  const response = await axios.post(`${API_URL}/speech/transcribe`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};
