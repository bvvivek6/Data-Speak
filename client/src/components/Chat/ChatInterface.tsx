import React, { useState, useRef, useEffect } from 'react';
import { useChatStore } from '../../store/chatStore';
import { useAuthStore } from '../../store/authStore';
import { sendQuery, transcribeAudio } from '../../api';
import { MicrophoneInput } from './MicrophoneInput';
import { MessageBubble } from './MessageBubble';
import { Send, Loader2 } from 'lucide-react';

export const ChatInterface: React.FC = () => {
  const { messages, isProcessing, addMessage, setProcessing } = useChatStore();
  const { user } = useAuthStore();
  const [inputText, setInputText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendText = async () => {
    if (!inputText.trim()) return;
    
    const question = inputText;
    setInputText('');
    await processQuestion(question);
  };

  const processQuestion = async (question: string) => {
    addMessage({ role: 'user', content: question });
    setProcessing(true);

    try {
      const response = await sendQuery(question);
      addMessage({
        role: 'assistant',
        content: response.summary,
        sql: response.sql,
        data: response.data
      });
    } catch (error: any) {
      addMessage({
        role: 'assistant',
        content: error.response?.data?.error || 'An error occurred while analyzing the data.'
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleAudioReady = async (audioBlob: Blob) => {
    setProcessing(true);
    addMessage({ role: 'user', content: '🎤 (Audio Message)' });

    try {
      const { text } = await transcribeAudio(audioBlob);
      if (text) {
        // We replace the last user message to show the transcribed text
        // For simplicity, we just add another message or process it directly
        // addMessage({ role: 'user', content: text });
        await processQuestion(text);
      }
    } catch (error) {
      addMessage({
        role: 'assistant',
        content: 'Failed to transcribe audio. Please try again.'
      });
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] max-w-4xl mx-auto bg-gray-50/50 pt-6 pb-4 px-4 sm:px-6">
      <div className="flex-1 overflow-y-auto mb-4 p-4 rounded-xl space-y-6 scrollbar-thin scrollbar-thumb-gray-300">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-gray-500 text-center">
            <h2 className="text-2xl font-bold mb-2 text-gray-700">
              {user ? `Welcome, ${user.name}` : 'Data Speaks 2.0'}
            </h2>
            <p>Ask a question about your database using text or voice.</p>
          </div>
        ) : (
          messages.map((msg) => (
            <MessageBubble key={msg.id} message={msg} />
          ))
        )}
        
        {isProcessing && (
          <div className="flex items-center text-gray-500 gap-2 self-start bg-white p-3 rounded-2xl rounded-bl-sm border border-gray-200 w-fit">
            <Loader2 className="animate-spin" size={20} />
            <span className="text-sm">Analyzing data...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="flex items-center gap-2 bg-white p-2 rounded-full shadow-sm border border-gray-200 focus-within:ring-2 focus-within:ring-indigo-500/20 focus-within:border-indigo-500 transition-all">
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSendText()}
          placeholder="Ask a question about your data..."
          disabled={isProcessing}
          className="flex-1 bg-transparent px-4 py-2 outline-none text-gray-700"
        />
        
        <button
          onClick={handleSendText}
          disabled={!inputText.trim() || isProcessing}
          className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-full transition-colors disabled:opacity-50"
        >
          <Send size={24} />
        </button>

        <div className="w-px h-8 bg-gray-200 mx-1"></div>

        <MicrophoneInput onAudioReady={handleAudioReady} disabled={isProcessing} />
      </div>
    </div>
  );
};
