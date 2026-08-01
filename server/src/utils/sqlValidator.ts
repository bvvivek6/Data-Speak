import { Parser } from 'node-sql-parser';

const parser = new Parser();

export const validateSql = (sql: string): { isValid: boolean; error?: string } => {
  try {
    // Attempt to parse the AST
    const ast = parser.astify(sql, { database: 'postgresql' });
    
    // Support multiple statements? Let's restrict to single statement for safety.
    if (Array.isArray(ast)) {
      return { isValid: false, error: 'Only single SQL statements are allowed.' };
    }

    if (ast.type !== 'select') {
      return { isValid: false, error: `Only SELECT queries are allowed. Found: ${ast.type}` };
    }

    return { isValid: true };
  } catch (err: any) {
    return { isValid: false, error: `Failed to parse SQL: ${err.message}` };
  }
};
