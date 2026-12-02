import { Parser } from 'node-sql-parser';

const parser = new Parser();

const RESTRICTED_SCHEMAS = ['app_auth'];

export const validateSql = (sql: string): { isValid: boolean; error?: string } => {
  try {
    // Reject references to internal authentication schema
    if (/\bapp_auth\b/i.test(sql)) {
      return { isValid: false, error: 'Access to internal authentication tables is not allowed.' };
    }

    // Attempt to parse the AST
    const ast = parser.astify(sql, { database: 'postgresql' });
    
    // Support multiple statements? Let's restrict to single statement for safety.
    if (Array.isArray(ast)) {
      return { isValid: false, error: 'Only single SQL statements are allowed.' };
    }

    if (ast.type !== 'select') {
      return { isValid: false, error: `Only SELECT queries are allowed. Found: ${ast.type}` };
    }

    const tables = parser.tableList(sql, { database: 'postgresql' });
    const accessesRestricted = tables.some((entry) => {
      const lower = entry.toLowerCase();
      return RESTRICTED_SCHEMAS.some((schema) => lower.includes(`::${schema}::`) || lower.includes(`::${schema}.`));
    });
    if (accessesRestricted) {
      return { isValid: false, error: 'Access to internal authentication tables is not allowed.' };
    }

    return { isValid: true };
  } catch (err: any) {
    return { isValid: false, error: `Failed to parse SQL: ${err.message}` };
  }
};
