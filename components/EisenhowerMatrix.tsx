import React from 'react';
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Label, Cell } from 'recharts';
import { ScoredTask } from '../types';

interface Props {
  tasks: ScoredTask[];
}

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-slate-800 border border-slate-700 p-2 rounded shadow-xl text-xs z-50">
        <p className="font-bold text-slate-100">{data.title}</p>
        <p className="text-slate-400">Imp: {data.importance}, Urg: {data.daysRemaining}</p>
      </div>
    );
  }
  return null;
};

export const EisenhowerMatrix: React.FC<Props> = ({ tasks }) => {
  // Transform data: 
  // X Axis: Urgency (Days Remaining). We want 0 (Urgent) on the right? 
  // Standard Matrix: X=Urgency (Urgent Left), Y=Importance (High Top).
  // Recharts XAxis domain [min, max]. 
  // Let's map X to "Urgency Score" derived purely from days to make it linear.
  // 10 = Due today/overdue. 0 = Due in 10+ days.
  
  const data = tasks.map(t => ({
    ...t,
    x: Math.max(0, 10 - (t.daysRemaining < 0 ? 0 : t.daysRemaining)), // 10 is very urgent, 0 is not
    y: t.importance
  }));

  return (
    <div className="h-64 w-full bg-slate-800/50 rounded-lg border border-slate-700 p-4 relative">
      <h3 className="text-sm font-semibold text-slate-400 absolute top-2 left-4">Eisenhower Matrix</h3>
      <div className="absolute top-2 right-4 flex gap-2 text-[10px] text-slate-500">
        <span className="flex items-center"><span className="w-2 h-2 rounded-full bg-red-500 mr-1"></span>Do Now</span>
        <span className="flex items-center"><span className="w-2 h-2 rounded-full bg-blue-500 mr-1"></span>Schedule</span>
      </div>

      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
          <XAxis type="number" dataKey="x" name="Urgency" domain={[0, 10]} hide />
          <YAxis type="number" dataKey="y" name="Importance" domain={[0, 10]} hide />
          <Tooltip content={<CustomTooltip />} cursor={{ strokeDasharray: '3 3' }} />
          
          {/* Quadrant Lines */}
          <ReferenceLine x={5} stroke="#475569" strokeDasharray="3 3" />
          <ReferenceLine y={5} stroke="#475569" strokeDasharray="3 3" />

          {/* Quadrant Labels */}
          <ReferenceLine x={2.5} stroke="none"><Label value="Delegate" position="insideBottom" fill="#64748b" fontSize={10} /></ReferenceLine>
          <ReferenceLine x={7.5} stroke="none"><Label value="Eliminate" position="insideBottom" fill="#64748b" fontSize={10} /></ReferenceLine>
          
          <Scatter name="Tasks" data={data} fill="#8884d8">
            {data.map((entry, index) => (
              <Cell 
                key={`cell-${index}`} 
                fill={
                    entry.x > 5 && entry.y > 5 ? '#ef4444' : // Do (Red)
                    entry.x <= 5 && entry.y > 5 ? '#3b82f6' : // Schedule (Blue)
                    entry.x > 5 && entry.y <= 5 ? '#eab308' : // Delegate (Yellow)
                    '#94a3b8' // Eliminate (Gray)
                } 
              />
            ))}
          </Scatter>
        </ScatterChart>
      </ResponsiveContainer>
      
      {/* Axis Labels Manual placement for style */}
      <div className="absolute bottom-1 w-full text-center text-[10px] text-slate-500">Urgency (Right is Urgent)</div>
      <div className="absolute left-1 top-1/2 -rotate-90 text-[10px] text-slate-500 origin-center">Importance</div>
    </div>
  );
};