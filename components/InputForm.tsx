import React, { useState, FormEvent } from 'react';
import { InitialInput } from '../types';

interface InputFormProps {
  onSubmit: (input: InitialInput) => void;
  isLoading: boolean;
}

const InputForm: React.FC<InputFormProps> = ({ onSubmit, isLoading }) => {
  const [hypothesis, setHypothesis] = useState<string>(
    'Our users will pay a premium for AI-driven personalized learning paths.'
  );
  const [evidenceChunks, setEvidenceChunks] = useState<string>(
    `- User interviews showed high demand for personalization.
- Market analysis reveals competitors lack strong AI features.
- Initial pilot program had 70% retention rate.
- Internal team survey indicated strong belief in this feature.`
  );
  const [modelCapabilityNotes, setModelCapabilityNotes] = useState<string>(
    'Our current LLM can generate personalized content but struggles with real-time adaptation. Market signals from Q3-2023 show a shift towards adaptive learning.'
  );

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (hypothesis.trim() && evidenceChunks.trim()) {
      onSubmit({ hypothesis, evidenceChunks, modelCapabilityNotes });
    } else {
      alert('Please enter a hypothesis and at least one piece of evidence.');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label htmlFor="hypothesis" className="block text-sm font-medium text-gray-700 mb-1">
          Hypothesis Statement <span className="text-red-500">*</span>
        </label>
        <textarea
          id="hypothesis"
          rows={3}
          value={hypothesis}
          onChange={(e) => setHypothesis(e.target.value)}
          placeholder="e.g., 'Our users will pay a premium for AI-driven personalized learning paths.'"
          className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-3 focus:ring-blue-500 focus:border-blue-500 text-base"
          required
        ></textarea>
      </div>

      <div>
        <label htmlFor="evidence" className="block text-sm font-medium text-gray-700 mb-1">
          Supporting Evidence Chunks <span className="text-red-500">*</span>
        </label>
        <textarea
          id="evidence"
          rows={7}
          value={evidenceChunks}
          onChange={(e) => setEvidenceChunks(e.target.value)}
          placeholder="Enter each piece of evidence on a new line, e.g.:
- User interviews showed high demand for personalization.
- Market analysis reveals competitors lack strong AI features.
- Initial pilot program had 70% retention rate.
- Internal team survey indicated strong belief in this feature."
          className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-3 focus:ring-blue-500 focus:border-blue-500 text-base"
          required
        ></textarea>
        <p className="mt-2 text-sm text-gray-500">
          Provide detailed observations, data points, or expert opinions.
        </p>
      </div>

      <div>
        <label htmlFor="capabilities" className="block text-sm font-medium text-gray-700 mb-1">
          Model Capability Notes (Optional)
        </label>
        <textarea
          id="capabilities"
          rows={3}
          value={modelCapabilityNotes}
          onChange={(e) => setModelCapabilityNotes(e.target.value)}
          placeholder="e.g., 'Our current LLM can generate personalized content but struggles with real-time adaptation. Market signals from Q3-2023 show a shift towards adaptive learning.'"
          className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-3 focus:ring-blue-500 focus:border-blue-500 text-base"
        ></textarea>
        <p className="mt-2 text-sm text-gray-500">
          Add context about your AI models' strengths/weaknesses or relevant market signals.
        </p>
      </div>

      <button
        type="submit"
        disabled={isLoading}
        className={`w-full py-3 px-4 border border-transparent rounded-md shadow-sm text-lg font-medium text-white transition-colors duration-200
          ${isLoading ? 'bg-blue-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500'}`}
      >
        {isLoading ? 'Analyzing...' : 'Analyze Hypothesis Gravity'}
      </button>
    </form>
  );
};

export default InputForm;