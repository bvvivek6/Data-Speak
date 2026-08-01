import { query } from '../db';
import { ChatOllama } from '@langchain/ollama';
import { PromptTemplate } from '@langchain/core/prompts';
import { StringOutputParser } from '@langchain/core/output_parsers';

const llm = new ChatOllama({
  baseUrl: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
  model: process.env.OLLAMA_MODEL || 'llama3',
  temperature: 0.7, // A bit of creativity for the summary
});

const summaryPrompt = PromptTemplate.fromTemplate(`
        You are an expert Data Analyst. Given the user's original question, the SQL query executed, and the raw JSON results returned from the database, provide a brief, insightful, natural language summary of the findings.
        Keep it concise, friendly, and easy to understand for a non-technical user. Do not explain the SQL query itself, just the data insights.

        User Question: {question}
        SQL Query: {sql}
        Results: {results}

        Summary:
`);

export const executeAndAnalyze = async (sql: string, question: string) => {
  try {
    // 1. Execute SQL
    const dbResult = await query(sql);
    const data = dbResult.rows;

    // 2. Generate Summary
    // If data is too large, we should truncate it to avoid context length limits
    const dataString = JSON.stringify(data).substring(0, 3000); 

    const chain = summaryPrompt.pipe(llm).pipe(new StringOutputParser());
    
    const summary = await chain.invoke({
      question,
      sql,
      results: dataString
    });

    return {
      data,
      summary
    };
  } catch (error) {
    console.error('Error in executeAndAnalyze:', error);
    throw error;
  }
};
