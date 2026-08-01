import { query } from '../db';

export interface ColumnInfo {
  column_name: string;
  data_type: string;
}

export interface TableInfo {
  table_name: string;
  columns: ColumnInfo[];
}

export const extractSchema = async (): Promise<TableInfo[]> => {
  try {
    const tablesResult = await query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_type = 'BASE TABLE';
    `);

    const tables: TableInfo[] = [];

    for (const row of tablesResult.rows) {
      const tableName = row.table_name;
      
      const columnsResult = await query(`
        SELECT column_name, data_type 
        FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = $1;
      `, [tableName]);

      tables.push({
        table_name: tableName,
        columns: columnsResult.rows.map(col => ({
          column_name: col.column_name,
          data_type: col.data_type
        }))
      });
    }

    return tables;
  } catch (error) {
    console.error('Error extracting schema:', error);
    throw error;
  }
};
