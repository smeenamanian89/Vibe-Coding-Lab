import React, { useState, useCallback, useEffect } from 'react';
import InputForm from './components/InputForm';
import ResultDisplay from './components/ResultDisplay';
import GravityMap from './components/GravityMap';
import LoadingSpinner from './components/LoadingSpinner';
import { analyzeHypothesis } from './services/geminiService';
import { GravityAnalysisResult, InitialInput } from './types';

const App: React.FC = () => {
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<GravityAnalysisResult | null>(null);
  const [currentInput, setCurrentInput] = useState<InitialInput | null>(null);

  const handleSubmit = useCallback(async (input: InitialInput) => {
    setLoading(true);
    setError(null);
    setAnalysisResult(null);
    setCurrentInput(input); // Store current input for map visualization

    try {
      const result = await analyzeHypothesis(
        input.hypothesis,
        input.evidenceChunks.split('\n').filter((line: string) => line.trim() !== ''),
        input.modelCapabilityNotes,
      );
      setAnalysisResult(result);
    } catch (err: any) {
      console.error('Error analyzing hypothesis:', err);
      setError(err.message || 'An unknown error occurred during analysis.');
    } finally {
      setLoading(false);
    }
  }, []);

  return (
    <div className="flex flex-col min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
      <header className="text-center mb-8">
        <h1 className="text-4xl font-extrabold text-blue-800 tracking-tight sm:text-5xl">
          Hypothesis Gravity Map
        </h1>
        <p className="mt-3 text-lg text-gray-600 max-w-2xl mx-auto">
          Visualize the strength and weaknesses of your research ideas.
        </p>
      </header>

      {/* Disclaimer Section */}
      <div className="bg-blue-50 border-l-4 border-blue-400 text-blue-800 p-4 mb-8 max-w-4xl mx-auto shadow-md rounded-lg" role="alert">
        <p className="font-bold">Disclaimer:</p>
        <p className="text-sm mt-1">
          This application is a conceptual project, powered by generic AI research and intended solely for educational, career growth showcase, and demonstration purposes. The analysis and scores provided are illustrative and should not be used for actual scientific discovery, product alignment, or decision-making.
        </p>
      </div>


      <main className="flex-grow grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 bg-white p-6 rounded-lg shadow-md h-fit lg:sticky lg:top-8">
          <InputForm onSubmit={handleSubmit} isLoading={loading} />
        </div>

        <div className="lg:col-span-2 flex flex-col gap-6">
          {loading && (
            <div className="flex-grow bg-white p-6 rounded-lg shadow-md flex items-center justify-center">
              <LoadingSpinner message="Analyzing hypothesis and evidence..." />
            </div>
          )}

          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative" role="alert">
              <strong className="font-bold">Error: </strong>
              <span className="block sm:inline">{error}</span>
            </div>
          )}

          {analysisResult && currentInput && (
            <>
              <div className="bg-white p-6 rounded-lg shadow-md">
                <ResultDisplay result={analysisResult} />
              </div>
              <div className="bg-white p-6 rounded-lg shadow-md flex-grow flex items-center justify-center min-h-[400px]">
                <GravityMap result={analysisResult} hypothesis={currentInput.hypothesis} />
              </div>
            </>
          )}
           {!loading && !error && !analysisResult && (
            <div className="flex-grow bg-white p-6 rounded-lg shadow-md flex items-center justify-center text-gray-500 text-xl italic">
              Enter your hypothesis and evidence to begin the analysis.
            </div>
          )}
        </div>
      </main>

      <footer className="mt-8 text-center text-gray-500 text-sm">
        © {new Date().getFullYear()} Hypothesis Gravity Map. Powered by Gemini AI.
      </footer>
    </div>
  );
};

export default App;