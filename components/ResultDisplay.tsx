import React from 'react';
import { GravityAnalysisResult, DriftPoint } from '../types';

interface ResultDisplayProps {
  result: GravityAnalysisResult;
}

const severityColors: Record<DriftPoint['severity'], string> = {
  low: 'bg-yellow-100 text-yellow-800',
  medium: 'bg-orange-100 text-orange-800',
  high: 'bg-red-100 text-red-800',
};

const ResultDisplay: React.FC<ResultDisplayProps> = ({ result }) => {
  return (
    <div className="space-y-8">
      <h2 className="text-3xl font-bold text-gray-800 border-b pb-4">Analysis Results</h2>

      {/* Gravity Score */}
      <section>
        <h3 className="text-2xl font-semibold text-blue-700 mb-3">Gravity Score</h3>
        <div className="flex items-center space-x-4">
          <div
            className={`flex items-center justify-center w-24 h-24 rounded-full text-4xl font-extrabold shadow-lg
              ${result.gravityScore >= 75 ? 'bg-green-100 text-green-700 ring-4 ring-green-300' : ''}
              ${result.gravityScore >= 50 && result.gravityScore < 75 ? 'bg-yellow-100 text-yellow-700 ring-4 ring-yellow-300' : ''}
              ${result.gravityScore < 50 ? 'bg-red-100 text-red-700 ring-4 ring-red-300' : ''}
            `}
          >
            {result.gravityScore}
          </div>
          <p className="text-lg text-gray-700">
            This score reflects the overall strength of your hypothesis, indicating how much the provided evidence pulls it into reality (0-100).
          </p>
        </div>
      </section>

      {/* Drift Map */}
      <section>
        <h3 className="text-2xl font-semibold text-blue-700 mb-3">Drift Map (Contradictory Evidence)</h3>
        {result.driftMap.length > 0 ? (
          <ul className="list-disc pl-5 space-y-3">
            {result.driftMap.map((point: DriftPoint, index: number) => (
              <li key={index} className="text-gray-700">
                <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium mr-2 ${severityColors[point.severity]}`}>
                  {point.severity.toUpperCase()}
                </span>
                {point.point}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-gray-600 italic">No significant contradictory evidence identified. Keep digging!</p>
        )}
      </section>

      {/* Next Experiment */}
      <section>
        <h3 className="text-2xl font-semibold text-blue-700 mb-3">Next Experiment to Run</h3>
        <div className="bg-blue-50 p-4 rounded-lg border-l-4 border-blue-400">
          <p className="text-lg text-gray-800">{result.nextExperiment}</p>
        </div>
      </section>
    </div>
  );
};

export default ResultDisplay;