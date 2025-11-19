import React, { useState, useEffect } from 'react';
import { FileUpload } from './components/FileUpload';
import { SentimentChart } from './components/SentimentChart';
import { TranscriptView } from './components/TranscriptView';
import { CoachingCard } from './components/CoachingCard';
import { AppState, AnalysisResult } from './types';
import { analyzeAudio } from './services/gemini';
import { Bot, Sparkles, LayoutDashboard, Loader2, Users, Target, ArrowRight, CheckSquare, FileText, AlignLeft, Pencil, RefreshCw } from 'lucide-react';

function escapeRegExp(string: string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function App() {
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [speakerEdits, setSpeakerEdits] = useState<Record<string, string>>({});
  const [keyPlayerEdits, setKeyPlayerEdits] = useState<Record<string, string>>({});

  const handleFileSelect = async (base64: string, mimeType: string) => {
    setAppState(AppState.ANALYZING);
    setErrorMsg(null);
    setSpeakerEdits({}); 
    setKeyPlayerEdits({});
    
    try {
      const result = await analyzeAudio(base64, mimeType);
      setAnalysis(result);
      setAppState(AppState.COMPLETE);
    } catch (e) {
      console.error(e);
      setErrorMsg("Failed to analyze the audio. Please ensure the file is valid and try again. " + (e instanceof Error ? e.message : ""));
      setAppState(AppState.ERROR);
    }
  };

  const resetApp = () => {
    setAnalysis(null);
    setAppState(AppState.IDLE);
    setErrorMsg(null);
    setSpeakerEdits({});
    setKeyPlayerEdits({});
  };

  const applyReplacements = (edits: Record<string, string>) => {
    if (!analysis) return false;

    const newAnalysis = JSON.parse(JSON.stringify(analysis)); // Deep clone
    let hasChanges = false;

    Object.entries(edits).forEach(([oldName, newName]) => {
      const safeNewName = newName as string;
      if (!safeNewName || safeNewName.trim() === '' || oldName === safeNewName) return;
      
      hasChanges = true;
      const regex = new RegExp(`\\b${escapeRegExp(oldName)}\\b`, 'g');
      const replaceText = (text: string) => text ? text.replace(regex, safeNewName) : text;

      // 1. Transcript
      newAnalysis.transcript.forEach((seg: any) => {
        seg.speaker = replaceText(seg.speaker);
        seg.text = replaceText(seg.text); 
      });

      // 2. Coaching
      newAnalysis.coaching.forEach((c: any) => {
        c.speakerName = replaceText(c.speakerName);
        c.strengths = c.strengths.map(replaceText);
        c.improvements = c.improvements.map(replaceText);
      });

      // 3. Summary
      const ms = newAnalysis.meetingSummary;
      ms.title = replaceText(ms.title);
      ms.executiveSummary = replaceText(ms.executiveSummary);
      ms.attendees = ms.attendees.map(replaceText);
      ms.details = ms.details.map(replaceText);
      ms.keyPlayers = ms.keyPlayers.map(replaceText);
      ms.nextSteps = ms.nextSteps.map(replaceText);
      ms.actionItems = ms.actionItems.map(replaceText);
    });

    if (hasChanges) {
      setAnalysis(newAnalysis);
    }
    return hasChanges;
  };

  const handleSpeakerReplace = () => {
    if (applyReplacements(speakerEdits)) {
      setSpeakerEdits({});
    }
  };

  const handleKeyPlayerReplace = () => {
    if (applyReplacements(keyPlayerEdits)) {
      setKeyPlayerEdits({});
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={resetApp}>
            <div className="bg-brand-600 p-1.5 rounded-lg">
               <Bot size={24} className="text-white" />
            </div>
            <span className="font-bold text-xl tracking-tight text-slate-900">CoachAI</span>
          </div>
          
          {appState === AppState.COMPLETE && (
            <button 
              onClick={resetApp}
              className="text-sm font-medium text-slate-500 hover:text-brand-600 transition-colors"
            >
              New Analysis
            </button>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12">
        
        {/* IDLE & UPLOAD STATE */}
        {appState === AppState.IDLE && (
          <div className="flex flex-col items-center justify-center min-h-[60vh] animate-in fade-in duration-500 slide-in-from-bottom-4">
            <div className="text-center mb-12 max-w-2xl">
              <h1 className="text-4xl font-bold text-slate-900 mb-4">Unlock Intelligence from Your Conversations</h1>
              <p className="text-lg text-slate-600">
                Upload a meeting recording or record directly. CoachAI uses <span className="text-brand-600 font-medium">Gemini Flash</span> to transcribe, analyze sentiment, and provide personalized coaching feedback in seconds.
              </p>
            </div>
            
            <FileUpload onFileSelect={handleFileSelect} appState={appState} />
          </div>
        )}

        {/* LOADING STATE */}
        {appState === AppState.ANALYZING && (
          <div className="flex flex-col items-center justify-center min-h-[50vh] text-center animate-in fade-in duration-500">
            <div className="relative mb-8">
              <div className="absolute inset-0 bg-brand-100 rounded-full blur-xl opacity-50 animate-pulse"></div>
              <Loader2 className="relative z-10 w-16 h-16 text-brand-600 animate-spin" />
            </div>
            <h2 className="text-2xl font-semibold text-slate-800 mb-2">Analyzing Conversation...</h2>
            <p className="text-slate-500">Identifying speakers, mapping sentiment, and generating coaching tips.</p>
          </div>
        )}

        {/* ERROR STATE */}
        {appState === AppState.ERROR && (
          <div className="flex flex-col items-center justify-center min-h-[40vh] text-center">
             <div className="bg-red-100 p-4 rounded-full mb-4">
               <Bot size={32} className="text-red-600" />
             </div>
             <h3 className="text-xl font-bold text-slate-800 mb-2">Something went wrong</h3>
             <p className="text-red-600 max-w-md mb-6">{errorMsg}</p>
             <button 
                onClick={resetApp}
                className="px-6 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors"
              >
                Try Again
              </button>
          </div>
        )}

        {/* RESULTS DASHBOARD */}
        {appState === AppState.COMPLETE && analysis && (
          <div className="animate-in fade-in slide-in-from-bottom-8 duration-700 space-y-8">
            
            {/* Executive Summary Section */}
            <div className="bg-white rounded-2xl p-8 border border-slate-200 shadow-sm">
              <div className="flex items-start gap-5">
                <div className="p-3 bg-brand-50 rounded-xl flex-shrink-0 h-fit">
                  <Sparkles className="text-brand-600 w-6 h-6" />
                </div>
                <div className="flex-1 space-y-8">
                  
                  {/* Title */}
                  <h2 className="text-3xl font-bold text-slate-900 leading-tight">{analysis.meetingSummary.title}</h2>

                  {/* Speaker Renaming Section */}
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                    <div className="flex items-center gap-2 mb-3 text-sm font-semibold text-slate-700 uppercase tracking-wide">
                      <Pencil size={14} />
                      Identify Speakers
                    </div>
                    <div className="flex flex-wrap items-end gap-4">
                      {analysis.meetingSummary.attendees.map((attendee, i) => (
                        <div key={i} className="flex flex-col gap-1">
                          <label className="text-xs text-slate-500 font-medium ml-1">{attendee}</label>
                          <input 
                            type="text"
                            placeholder="Enter real name"
                            className="px-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-200 focus:border-brand-500 outline-none w-40 bg-white"
                            value={speakerEdits[attendee] || ''}
                            onChange={(e) => setSpeakerEdits(prev => ({...prev, [attendee]: e.target.value}))}
                          />
                        </div>
                      ))}
                      <button 
                        onClick={handleSpeakerReplace}
                        disabled={Object.keys(speakerEdits).length === 0}
                        className="px-4 py-1.5 bg-brand-600 text-white text-sm font-medium rounded-lg hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                      >
                        <RefreshCw size={14} />
                        Replace
                      </button>
                    </div>
                  </div>
                  
                  {/* Attendees */}
                  <div className="flex flex-wrap items-center gap-3">
                     <div className="flex items-center gap-2 text-sm text-slate-500 font-medium bg-white border border-slate-200 px-3 py-1 rounded-full">
                       <Users size={16} className="text-slate-400" />
                       <span>Attendees</span>
                     </div>
                     <div className="flex flex-wrap gap-2">
                        {analysis.meetingSummary.attendees.map((attendee, i) => (
                          <span key={i} className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded-md text-sm font-medium">
                            {attendee}
                          </span>
                        ))}
                     </div>
                  </div>

                  {/* Executive Summary Paragraph */}
                  <div className="bg-slate-50/50 rounded-xl p-5 border border-slate-100">
                     <div className="flex items-center gap-2 mb-2">
                        <FileText size={18} className="text-brand-600" />
                        <h3 className="font-semibold text-slate-900">Executive Summary</h3>
                     </div>
                     <p className="text-slate-700 leading-relaxed">
                        {analysis.meetingSummary.executiveSummary}
                     </p>
                  </div>

                   {/* Detailed Breakdown */}
                  <div>
                     <div className="flex items-center gap-2 mb-3">
                        <AlignLeft size={18} className="text-slate-400" />
                        <h3 className="font-semibold text-slate-900">Conversation Details</h3>
                     </div>
                     <div className="space-y-4 text-slate-700 leading-relaxed">
                        {analysis.meetingSummary.details.map((paragraph, i) => (
                           <p key={i} className="text-justify">
                              {paragraph}
                           </p>
                        ))}
                     </div>
                  </div>

                  <div className="border-t border-slate-100 pt-6"></div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                     {/* Key Players */}
                     <div className="bg-white">
                        <h3 className="font-semibold text-slate-800 mb-3 flex items-center gap-2 text-sm uppercase tracking-wide">
                            <Target className="w-4 h-4 text-brand-500" /> 
                            Key Players Mentioned in the Conversation
                        </h3>

                        {/* Edit Interface for Key Players - Acts as the list as well */}
                        {analysis.meetingSummary.keyPlayers.length > 0 ? (
                          <div className="mb-4 bg-slate-50 rounded-lg p-3 border border-slate-200">
                             <div className="space-y-2">
                                {analysis.meetingSummary.keyPlayers.map((player, i) => (
                                   <div key={i} className="flex items-center gap-2">
                                      <span className="text-xs font-medium text-slate-600 w-1/3 truncate" title={player}>{player}</span>
                                      <ArrowRight size={12} className="text-slate-300" />
                                      <input 
                                        type="text"
                                        placeholder="Rename"
                                        className="flex-1 min-w-0 px-2 py-1 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-brand-500 outline-none bg-white"
                                        value={keyPlayerEdits[player] || ''}
                                        onChange={(e) => setKeyPlayerEdits(prev => ({...prev, [player]: e.target.value}))}
                                      />
                                   </div>
                                ))}
                             </div>
                             <button 
                                onClick={handleKeyPlayerReplace}
                                disabled={Object.keys(keyPlayerEdits).length === 0}
                                className="mt-3 w-full py-1.5 bg-white border border-slate-300 text-slate-700 text-xs font-medium rounded hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 shadow-sm"
                              >
                                <RefreshCw size={12} className={Object.keys(keyPlayerEdits).length > 0 ? "text-brand-600" : ""} />
                                Replace All
                              </button>
                          </div>
                        ) : (
                          <p className="text-sm text-slate-400 italic">No key players mentioned.</p>
                        )}
                     </div>

                     {/* Next Steps */}
                     <div className="bg-white">
                        <h3 className="font-semibold text-slate-800 mb-3 flex items-center gap-2 text-sm uppercase tracking-wide">
                            <ArrowRight className="w-4 h-4 text-brand-500" /> 
                            Next Steps & Takeaways
                        </h3>
                        {analysis.meetingSummary.nextSteps.length > 0 ? (
                           <ul className="space-y-2">
                              {analysis.meetingSummary.nextSteps.map((s, i) => (
                                <li key={i} className="text-slate-700 text-sm flex items-start gap-2 group">
                                  <span className="w-1.5 h-1.5 rounded-full bg-brand-400 mt-1.5 flex-shrink-0" />
                                  {s}
                                </li>
                              ))}
                          </ul>
                        ) : (
                          <p className="text-sm text-slate-400 italic">No immediate next steps identified.</p>
                        )}
                     </div>
                  </div>

                  {/* Action Items */}
                  {analysis.meetingSummary.actionItems.length > 0 && (
                      <div className="bg-brand-50/50 rounded-xl p-6 border border-brand-100/50">
                        <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2 text-sm uppercase tracking-wide">
                            <CheckSquare className="w-4 h-4 text-brand-600" /> 
                            Action Items
                        </h3>
                        <div className="grid grid-cols-1 gap-3">
                            {analysis.meetingSummary.actionItems.map((item, i) => (
                                <div key={i} className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm text-sm text-slate-700 leading-relaxed flex gap-3 transition-shadow hover:shadow-md">
                                    <div className="mt-0.5">
                                      <div className="w-4 h-4 rounded border border-slate-300 text-white flex items-center justify-center" />
                                    </div>
                                    <span className="font-medium">{item}</span>
                                </div>
                            ))}
                        </div>
                      </div>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Left Column: Transcript */}
              <div className="lg:col-span-1">
                 <TranscriptView segments={analysis.transcript} />
              </div>

              {/* Right Column: Visualization */}
              <div className="lg:col-span-2 space-y-8">
                {/* Coaching Cards Grid */}
                <div>
                  <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
                    <LayoutDashboard size={20} className="text-slate-400" />
                    Speaker Coaching Cards
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {analysis.coaching.map((coach, idx) => (
                      <CoachingCard key={idx} data={coach} index={idx} />
                    ))}
                  </div>
                </div>

                {/* Sentiment Graph */}
                <SentimentChart data={analysis.sentimentGraph} />
              </div>
            </div>

          </div>
        )}

      </main>
    </div>
  );
}

export default App;