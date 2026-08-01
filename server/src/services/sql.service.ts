import { ChatOllama } from '@langchain/ollama';
import { PromptTemplate } from '@langchain/core/prompts';
import { StringOutputParser } from '@langchain/core/output_parsers';
import { retrieveRelevantSchema } from './rag.service';

const llm = new ChatOllama({
  baseUrl: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
  model: process.env.OLLAMA_MODEL || 'llama3',
  temperature: 0, // 0 for deterministic SQL generation
});

const sqlPrompt = PromptTemplate.fromTemplate(`
You are an expert PostgreSQL developer. Given the following database schema, generate a safe and valid SQL SELECT query to answer the user's question. 
Do not include any explanations, formatting tags like \`\`\`sql, or text before or after the query. Return ONLY the raw SQL query.

Database Schema:
{schema}

User Question:
{question}

SQL Query:
`);

export const generateSql = async (question: string): Promise<string> => {
  try {
    // 1. Retrieve relevant schema using RAG
    const schema = await retrieveRelevantSchema(question);

    // 2. Build the chain
    const chain = sqlPrompt.pipe(llm).pipe(new StringOutputParser());

    // 3. Generate SQL
    let sql = await chain.invoke({
      schema,
      question
    });

    // Clean up potential markdown formatting that the LLM might have ignored
    sql = sql.replace(/\`\`\`sql/g, '').replace(/\`\`\`/g, '').trim();

    return sql;
  } catch (error) {
    console.error('Error generating SQL:', error);
    throw error;
  }
};
