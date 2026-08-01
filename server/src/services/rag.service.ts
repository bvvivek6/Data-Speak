import { Chroma } from '@langchain/community/vectorstores/chroma';
import { OllamaEmbeddings } from '@langchain/ollama';
import { Document } from '@langchain/core/documents';
import { extractSchema } from './schema.service';

const embeddings = new OllamaEmbeddings({
  model: process.env.OLLAMA_EMBEDDING_MODEL || 'llama3', // Note: nomic-embed-text is usually better for embeddings
  baseUrl: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
});

let vectorStore: Chroma | null = null;

export const initializeVectorStore = async () => {
  if (vectorStore) return vectorStore;
  
  vectorStore = new Chroma(embeddings, {
    collectionName: 'db_schema',
    url: process.env.CHROMA_URL || 'http://localhost:8000',
  });
  return vectorStore;
};

export const embedSchema = async () => {
  try {
    const schema = await extractSchema();
    const docs: Document[] = [];

    for (const table of schema) {
      const columnsText = table.columns
        .map(col => `${col.column_name} (${col.data_type})`)
        .join(', ');
      
      const content = `Table: ${table.table_name}\nColumns: ${columnsText}`;
      
      docs.push(new Document({
        pageContent: content,
        metadata: { tableName: table.table_name }
      }));
    }

    const store = await initializeVectorStore();
    
    // In a real app we might want to clear the old schema first, or use a new collection name
    await store.addDocuments(docs);
    
    return { success: true, message: 'Schema embedded successfully', documentCount: docs.length };
  } catch (error) {
    console.error('Error embedding schema:', error);
    throw error;
  }
};

export const retrieveRelevantSchema = async (query: string, k: number = 3) => {
  const store = await initializeVectorStore();
  const results = await store.similaritySearch(query, k);
  return results.map(r => r.pageContent).join('\n\n');
};
