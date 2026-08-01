import React from 'react';
import { ChatMessage } from '../../store/chatStore';
import { motion } from 'framer-motion';
import { DynamicChart } from '../Visualizations/DynamicChart';
import { Code2 } from 'lucide-react';

interface MessageBubbleProps {
  message: ChatMessage;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({ message }) => {
  const isUser = message.role === 'user';

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex flex-col max-w-[90%] md:max-w-[80%] ${isUser ? 'self-end' : 'self-start'} mb-4`}
    >
      <div
        className={`px-5 py-4 rounded-3xl shadow-sm ${
          isUser 
            ? 'bg-gradient-to-tr from-indigo-600 to-indigo-500 text-white rounded-br-sm' 
            : 'bg-white border border-gray-100 text-gray-800 rounded-bl-sm'
        }`}
      >
        <p className="whitespace-pre-wrap text-[15px] leading-relaxed">
          {message.content}
        </p>

        {!isUser && message.sql && (
          <div className="mt-4 pt-4 border-t border-gray-100">
            <div className="flex items-center gap-2 text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
              <Code2 size={14} />
              <span>Generated SQL</span>
            </div>
            <pre className="bg-gray-50 p-3 rounded-xl text-xs text-gray-700 overflow-x-auto border border-gray-200/60 font-mono">
              <code>{message.sql}</code>
            </pre>
          </div>
        )}
      </div>
      
      {!isUser && message.data && message.data.length > 0 && (
        <DynamicChart data={message.data} />
      )}
    </motion.div>
  );
};

