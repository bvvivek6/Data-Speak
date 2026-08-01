import React, { useMemo } from 'react';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';

interface DynamicChartProps {
  data: any[];
}

const COLORS = ['#4F46E5', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4'];

export const DynamicChart: React.FC<DynamicChartProps> = ({ data }) => {
  const { chartType, xAxisKey, yAxisKeys } = useMemo(() => {
    if (!data || data.length === 0) {
      return { chartType: 'none', xAxisKey: '', yAxisKeys: [] };
    }

    const sample = data[0];
    const keys = Object.keys(sample);
    
    // Identify string/date columns for X-axis and numeric columns for Y-axis
    let xAxisKey = keys.find(k => typeof sample[k] === 'string' || isNaN(Number(sample[k])));
    const numericKeys = keys.filter(k => typeof sample[k] === 'number' || !isNaN(Number(sample[k])));
    
    // If no string column, just use the first column as X-axis
    if (!xAxisKey) xAxisKey = keys[0];
    
    // Filter out xAxisKey from numericKeys if it was selected
    const yAxisKeys = numericKeys.filter(k => k !== xAxisKey);

    let chartType = 'none';

    if (yAxisKeys.length === 0) {
      chartType = 'table'; // No numeric data, best to show a table or nothing
    } else if (data.length <= 10 && yAxisKeys.length === 1) {
      chartType = 'pie';
    } else if (xAxisKey.toLowerCase().includes('date') || xAxisKey.toLowerCase().includes('time')) {
      chartType = 'line';
    } else {
      chartType = 'bar';
    }

    return { chartType, xAxisKey, yAxisKeys };
  }, [data]);

  if (chartType === 'none') return null;

  if (chartType === 'table') {
    return (
      <div className="overflow-x-auto mt-4 rounded-xl border border-gray-200">
        <table className="min-w-full divide-y divide-gray-200 text-sm">
          <thead className="bg-gray-50">
            <tr>
              {Object.keys(data[0]).map((key) => (
                <th key={key} className="px-4 py-3 text-left font-medium text-gray-500 uppercase tracking-wider">
                  {key}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {data.map((row, i) => (
              <tr key={i} className="hover:bg-gray-50">
                {Object.values(row).map((val: any, j) => (
                  <td key={j} className="px-4 py-2 whitespace-nowrap text-gray-900">
                    {val}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="w-full h-72 mt-6 bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
      <ResponsiveContainer width="100%" height="100%">
        {chartType === 'bar' ? (
          <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
            <XAxis dataKey={xAxisKey} axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6B7280' }} />
            <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6B7280' }} />
            <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
            <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
            {yAxisKeys.map((key, index) => (
              <Bar key={key} dataKey={key} fill={COLORS[index % COLORS.length]} radius={[4, 4, 0, 0]} maxBarSize={50} />
            ))}
          </BarChart>
        ) : chartType === 'line' ? (
          <LineChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
            <XAxis dataKey={xAxisKey} axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6B7280' }} />
            <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6B7280' }} />
            <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
            <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
            {yAxisKeys.map((key, index) => (
              <Line key={key} type="monotone" dataKey={key} stroke={COLORS[index % COLORS.length]} strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
            ))}
          </LineChart>
        ) : (
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={90}
              paddingAngle={5}
              dataKey={yAxisKeys[0]}
              nameKey={xAxisKey}
            >
              {data.map((_, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
            <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
          </PieChart>
        )}
      </ResponsiveContainer>
    </div>
  );
};
