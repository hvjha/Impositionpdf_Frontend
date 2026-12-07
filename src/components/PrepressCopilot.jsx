import React, { useState, useEffect } from 'react';
import { Sparkles, Send, X, CheckCircle2, AlertTriangle, Info, BookOpen, Bot } from 'lucide-react';
import { askPrepressCopilot, getPrepressRecommendations } from '../services/api';

const QUICK_QUESTIONS = [
  'Zero Gap vs 3.0 mm Die Gap?',
  'RTE vs STE 180° Interlock?',
  'Gripper margin for offset press?',
  'How to prevent 1:1 scale distortion?'
];

export default function PrepressCopilot({ activeJob, analysisData, impositionData }) {
  const [isOpen, setIsOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [recommendations, setRecommendations] = useState([]);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Prepress Copilot ready (Kodak Preps / Pandora RAG). Ask about die-cut clearances, 180° interlocking, gripper margins, or verify your active job.',
      sources: []
    }
  ]);

  const buildJobContext = () => {
    const cfg = activeJob?.config || {};
    const box = cfg.boxConfig || {};
    const ver = impositionData?.verification || null;
    const pg0 = analysisData?.pages?.[0]?.boxes?.trim || analysisData?.pages?.[0]?.boxes?.media;
    return {
      fileName: activeJob?.originalFileName || null,
      effW: box.effectiveWidth || (pg0 ? Math.round((pg0.width * 25.4) / 72) : undefined),
      effH: box.effectiveHeight || (pg0 ? Math.round((pg0.height * 25.4) / 72) : undefined),
      sheetWidthMM: impositionData?.sheet?.width ? Math.round((impositionData.sheet.width * 25.4) / 72) : cfg.sheet?.width,
      sheetHeightMM: impositionData?.sheet?.height ? Math.round((impositionData.sheet.height * 25.4) / 72) : cfg.sheet?.height,
      cols: cfg.layout?.columns,
      rows: cfg.layout?.rows,
      gutterX: box.gutterX ?? cfg.gutter?.horizontal,
      gutterY: box.gutterY ?? cfg.gutter?.vertical,
      marginBottomMM: cfg.margins?.bottom,
      marginTopMM: cfg.margins?.top,
      interlockMode: box.interlockMode || cfg.layout?.interlockMode,
      efficiencyPct: ver?.paperEfficiencyPct,
      verification: ver
    };
  };

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    getPrepressRecommendations(buildJobContext()).then((res) => {
      if (!cancelled && res.success && Array.isArray(res.recommendations)) {
        setRecommendations(res.recommendations);
      }
    });
    return () => { cancelled = true; };
  }, [isOpen, activeJob, impositionData]);

  const handleAsk = async (qText) => {
    const text = (qText ?? question).trim();
    if (!text || loading) return;
    setQuestion('');
    setMessages((prev) => [...prev, { role: 'user', text }]);
    setLoading(true);
    try {
      const res = await askPrepressCopilot(text, buildJobContext());
      if (res.success) {
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            text: res.answer,
            sources: res.sources || [],
            provider: res.provider || 'local-rag'
          }
        ]);
        if (Array.isArray(res.recommendations)) {
          setRecommendations(res.recommendations);
        }
      } else {
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', text: res.message || 'Unable to answer right now.', sources: [] }
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: 'Connection error while contacting Prepress Copilot.', sources: [] }
      ]);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="fixed bottom-12 right-5 z-40 flex items-center gap-2 px-4 py-2.5 rounded-full bg-gradient-to-r from-indigo-600 via-cyan-600 to-teal-600 hover:from-indigo-500 hover:to-teal-500 text-white text-xs font-mono font-bold shadow-xl shadow-cyan-950/50 border border-cyan-400/40 transition-all cursor-pointer hover:scale-105"
        title="Open Kodak-Style Prepress RAG Copilot"
      >
        <Sparkles className="w-4 h-4 text-cyan-200" />
        <span>Prepress AI Copilot</span>
      </button>
    );
  }

  return (
    <div className="fixed bottom-12 right-5 z-50 w-[390px] max-w-[calc(100vw-2rem)] bg-[#0F1522] border border-[#26334D] rounded-2xl shadow-2xl flex flex-col overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 bg-[#151E30] border-b border-[#26334D] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-300">
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-white m-0">Prepress AI Copilot (RAG)</h4>
            <p className="text-[10px] font-mono text-slate-400 m-0">Kodak Preps / Pandora Standards</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Live Job Checks */}
      {recommendations.length > 0 && (
        <div className="px-3 py-2 bg-[#111928] border-b border-[#1E2A40] space-y-1.5 max-h-32 overflow-y-auto">
          {recommendations.map((rec, idx) => (
            <div key={idx} className="flex items-start gap-2 text-[11px] leading-snug">
              {rec.severity === 'ok' ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
              ) : rec.severity === 'warn' ? (
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
              ) : (
                <Info className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
              )}
              <div>
                <span className="font-bold text-slate-200">{rec.title}: </span>
                <span className="text-slate-400">{rec.detail}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Messages */}
      <div className="p-3 space-y-2.5 max-h-64 overflow-y-auto text-xs">
        {messages.map((m, i) => (
          <div
            key={i}
            className={`p-2.5 rounded-xl leading-relaxed ${
              m.role === 'user'
                ? 'bg-indigo-600/30 border border-indigo-500/40 text-indigo-100 ml-8'
                : 'bg-[#172033] border border-[#24324B] text-slate-200 mr-4'
            }`}
          >
            <div className="whitespace-pre-wrap">{m.text}</div>
            {m.sources && m.sources.length > 0 && (
              <div className="mt-2 pt-1.5 border-t border-slate-700/60 flex items-center gap-1.5 flex-wrap">
                <BookOpen className="w-3 h-3 text-cyan-400 shrink-0" />
                {m.sources.map((s) => (
                  <span
                    key={s.id}
                    className="px-1.5 py-0.5 rounded bg-cyan-950/70 border border-cyan-700/40 text-[9px] font-mono text-cyan-300"
                  >
                    {s.category}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div className="text-[11px] font-mono text-cyan-400 animate-pulse px-2">
            Retrieving prepress standards...
          </div>
        )}
      </div>

      {/* Quick Prompts */}
      <div className="px-3 py-1.5 flex items-center gap-1.5 overflow-x-auto border-t border-[#1E2A40]">
        {QUICK_QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => handleAsk(q)}
            className="px-2 py-1 rounded-md bg-[#162033] hover:bg-[#1E2C45] border border-[#273652] text-[10px] font-mono text-cyan-300 whitespace-nowrap cursor-pointer"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleAsk();
        }}
        className="p-2.5 bg-[#121A2A] border-t border-[#26334D] flex items-center gap-2"
      >
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask about die gap, interlock, gripper..."
          className="flex-1 bg-[#0B101B] border border-[#25334D] focus:border-cyan-500 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-500 outline-none"
        />
        <button
          type="submit"
          disabled={loading || !question.trim()}
          className="p-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
}
