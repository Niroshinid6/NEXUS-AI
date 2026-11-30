import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Bot,
  Activity,
  ShieldAlert,
  ClipboardList,
  AlertTriangle,
  CheckCircle2,
  Send,
  Sparkles,
  HelpCircle,
  FileCheck,
  ChevronDown,
  Layers,
  Clock,
  ArrowRight
} from 'lucide-react';
import { api } from '../services/api';
import { InvestigationDetail, Machine } from '../types';

export const AIInvestigation: React.FC = () => {
  const [searchParams] = useSearchParams();
  const queryInvId = searchParams.get('id');

  const [investigationsList, setInvestigationsList] = useState<any[]>([]);
  const [machines, setMachines] = useState<Machine[]>([]);
  const [selectedInvId, setSelectedInvId] = useState<string | null>(queryInvId);
  const [selectedMachineId, setSelectedMachineId] = useState<string>('MCH-CNC-01');
  const [investigation, setInvestigation] = useState<InvestigationDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [isRunning, setIsRunning] = useState(false);

  // Conversational Q&A
  const [chatQuestion, setChatQuestion] = useState('');
  const [chatMessages, setChatMessages] = useState<Array<{ sender: 'user' | 'agent'; text: string; time: string }>>([
    {
      sender: 'agent',
      text: 'Hello. I am the NEXUS AI Investigation Orchestrator. You can ask me any diagnostic questions regarding this machine, sensor readings, risk factors, or maintenance verification steps.',
      time: 'Just now'
    }
  ]);
  const [isAnswering, setIsAnswering] = useState(false);

  // Load list of past investigations & machines
  const loadInitialData = async () => {
    try {
      const [invs, mchs] = await Promise.all([
        api.getInvestigations(),
        api.getMachines()
      ]);
      setInvestigationsList(invs);
      setMachines(mchs);

      if (queryInvId) {
        setSelectedInvId(queryInvId);
      } else if (invs.length > 0) {
        setSelectedInvId(invs[0].id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, [queryInvId]);

  // Load selected investigation detail
  useEffect(() => {
    if (selectedInvId) {
      loadInvestigationDetail(selectedInvId);
    }
  }, [selectedInvId]);

  const loadInvestigationDetail = async (id: string) => {
    try {
      setLoading(true);
      const detail = await api.getInvestigationDetail(id);
      setInvestigation(detail);
      setSelectedMachineId(detail.machine_id);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleRunNewInvestigation = async () => {
    try {
      setIsRunning(true);
      const res = await api.triggerInvestigation({
        machine_id: selectedMachineId,
        trigger_mode: 'MANUAL_COCKPIT'
      });
      setSelectedInvId(res.investigation_id);
      await loadInitialData();
    } catch (err: any) {
      alert(`Investigation execution failed: ${err.message}`);
    } finally {
      setIsRunning(false);
    }
  };

  const handleSendQuestion = async (qText?: string) => {
    const questionToSend = qText || chatQuestion;
    if (!questionToSend.trim() || !selectedInvId) return;

    const userMsg = {
      sender: 'user' as const,
      text: questionToSend,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setChatMessages((prev) => [...prev, userMsg]);
    setChatQuestion('');
    setIsAnswering(true);

    try {
      const res = await api.askInvestigationQA(selectedInvId, questionToSend);
      const agentMsg = {
        sender: 'agent' as const,
        text: res.answer,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setChatMessages((prev) => [...prev, agentMsg]);
    } catch (err: any) {
      const errMsg = {
        sender: 'agent' as const,
        text: `Error processing question: ${err.message}`,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setChatMessages((prev) => [...prev, errMsg]);
    } finally {
      setIsAnswering(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Control Bar */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1 rounded-md bg-teal-50 text-teal-700">
              <Bot className="w-4 h-4" />
            </span>
            <span className="text-xs font-bold text-teal-800 uppercase tracking-wider">Multi-Agent Workflow Cockpit</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">AI Diagnostic Investigation</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Synchronous 4-agent sequential pipeline: Monitoring &rarr; Investigation &rarr; Risk Assessment &rarr; Action Planning.
          </p>
        </div>

        {/* Machine Selector & Trigger Button */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <select
              value={selectedInvId || ''}
              onChange={(e) => setSelectedInvId(e.target.value)}
              className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-teal-600"
            >
              {investigationsList.map((inv) => (
                <option key={inv.id} value={inv.id}>
                  {inv.id} &bull; {inv.machine_id} ({inv.status})
                </option>
              ))}
            </select>

            <select
              value={selectedMachineId}
              onChange={(e) => setSelectedMachineId(e.target.value)}
              className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-teal-600"
            >
              {machines.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.id})
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={handleRunNewInvestigation}
            disabled={isRunning}
            className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-bold flex items-center gap-2 shadow-sm transition disabled:opacity-50"
          >
            <Activity className={`w-4 h-4 ${isRunning ? 'animate-spin' : ''}`} />
            <span>{isRunning ? 'Orchestrating Agents...' : 'Run Investigation on Asset'}</span>
          </button>
        </div>
      </div>

      {loading && !investigation ? (
        <div className="p-12 text-center text-slate-400 bg-white rounded-xl border border-slate-200">
          <Activity className="w-6 h-6 animate-spin text-teal-600 mx-auto mb-2" />
          <p className="text-sm">Synthesizing multi-agent outputs...</p>
        </div>
      ) : investigation ? (
        <>
          {/* Orchestrator Summary Banner */}
          <div className="bg-teal-50/70 border border-teal-200 rounded-xl p-5 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-teal-200/60">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-teal-900 px-2 py-0.5 rounded bg-teal-100">
                  {investigation.id}
                </span>
                <span className="text-xs font-semibold text-slate-700">
                  Target: {investigation.machine_name} ({investigation.machine_id})
                </span>
                <span className="text-[11px] text-slate-500">
                  Trigger: {investigation.trigger_mode} &bull; Total Runtime: {investigation.execution_duration_ms} ms
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Workflow Completed
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600 text-[11px] font-medium">
                  {investigation.processing_mode}
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-800 mt-3 font-medium leading-relaxed">
              {investigation.summary}
            </p>
          </div>

          {/* 4 Coordinated Agent Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* AGENT 1: MONITORING AGENT */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-teal-100 text-teal-800 text-xs font-bold flex items-center justify-center">1</span>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">Monitoring Agent</h3>
                      <span className="text-[10px] text-slate-400">ML Anomaly Detection Pipeline</span>
                    </div>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono">Step 1 &bull; Active</span>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="p-3 bg-slate-50 rounded-lg flex items-center justify-between">
                    <div>
                      <span className="text-slate-400 block text-[10px]">Classification</span>
                      <span className="font-bold text-slate-900">{investigation.monitoring_output.anomaly_type}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-slate-400 block text-[10px]">Anomaly Score</span>
                      <span className="font-mono font-bold text-teal-800 text-sm">
                        {investigation.monitoring_output.anomaly_score}
                      </span>
                    </div>
                  </div>

                  <div>
                    <span className="font-semibold text-slate-700 block mb-1">Observed Telemetry</span>
                    <div className="grid grid-cols-3 gap-2">
                      <div className="p-2 bg-slate-50 rounded text-center">
                        <span className="text-[10px] text-slate-400 block">Temperature</span>
                        <span className="font-medium text-slate-800">
                          {investigation.monitoring_output.observed_readings?.temperature_c || 'N/A'} °C
                        </span>
                      </div>
                      <div className="p-2 bg-slate-50 rounded text-center">
                        <span className="text-[10px] text-slate-400 block">Vibration</span>
                        <span className="font-medium text-slate-800">
                          {investigation.monitoring_output.observed_readings?.vibration_mm_s || 'N/A'} mm/s
                        </span>
                      </div>
                      <div className="p-2 bg-slate-50 rounded text-center">
                        <span className="text-[10px] text-slate-400 block">Active Power</span>
                        <span className="font-medium text-slate-800">
                          {investigation.monitoring_output.observed_readings?.power_kw || 'N/A'} kW
                        </span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <span className="font-semibold text-slate-700 block mb-1">Detection Method</span>
                    <p className="text-[11px] text-slate-500">{investigation.monitoring_output.detection_method}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* AGENT 2: INVESTIGATION AGENT */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-teal-100 text-teal-800 text-xs font-bold flex items-center justify-center">2</span>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">Investigation Agent</h3>
                      <span className="text-[10px] text-slate-400">Statistical Baseline & Hypothesis Diagnosis</span>
                    </div>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono">Step 2 &bull; Active</span>
                </div>

                <div className="space-y-3 text-xs">
                  {/* Potential Causes */}
                  <div>
                    <span className="font-semibold text-slate-700 block mb-1">Identified Potential Causes</span>
                    <div className="space-y-1.5">
                      {investigation.investigation_output.potential_causes?.map((c, i) => (
                        <div key={i} className="p-2 rounded bg-amber-50/60 border border-amber-200/60 text-[11px]">
                          <span className="font-bold text-amber-900 block">{c.potential_cause}</span>
                          <span className="text-amber-800 text-[10px] block mt-0.5">Evidence: {c.evidence}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Empirical Evidence */}
                  <div>
                    <span className="font-semibold text-slate-700 block mb-1">Empirical Telemetry Corroboration</span>
                    <ul className="list-disc pl-4 space-y-0.5 text-slate-600 text-[11px]">
                      {investigation.investigation_output.empirical_evidence?.map((ev, i) => (
                        <li key={i}>{ev}</li>
                      ))}
                    </ul>
                  </div>

                  {/* Recommended Verification */}
                  <div>
                    <span className="font-semibold text-slate-700 block mb-1">Field Verification Steps</span>
                    <ul className="list-disc pl-4 space-y-0.5 text-slate-600 text-[11px]">
                      {investigation.investigation_output.recommended_verifications?.map((v, i) => (
                        <li key={i}>{v}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            {/* AGENT 3: RISK ASSESSMENT AGENT */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-teal-100 text-teal-800 text-xs font-bold flex items-center justify-center">3</span>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">Risk Assessment Agent</h3>
                      <span className="text-[10px] text-slate-400">Multi-Factor Risk Scoring Formula</span>
                    </div>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono">Step 3 &bull; Active</span>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="p-3 bg-slate-50 rounded-lg flex items-center justify-between">
                    <div>
                      <span className="text-slate-400 block text-[10px]">Risk Score & Level</span>
                      <span className="font-bold text-slate-900 text-sm">
                        {investigation.risk_output.risk_score} / 100 ({investigation.risk_output.risk_level})
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-slate-400 block text-[10px]">Action Urgency</span>
                      <span className="font-semibold text-rose-700">{investigation.risk_output.urgency}</span>
                    </div>
                  </div>

                  {/* Scoring Breakdown Table */}
                  <div>
                    <span className="font-semibold text-slate-700 block mb-1">Formula Factor Breakdown</span>
                    <div className="border border-slate-200 rounded-lg overflow-hidden divide-y divide-slate-100 text-[11px]">
                      {investigation.risk_output.scoring_breakdown &&
                        Object.entries(investigation.risk_output.scoring_breakdown)
                          .filter(([k]) => k !== 'formula')
                          .map(([factor, detail]: any) => (
                            <div key={factor} className="flex justify-between items-center px-3 py-1.5 bg-white">
                              <span className="text-slate-600 capitalize">{factor.replace('_', ' ')}</span>
                              <span className="font-mono font-semibold text-slate-900">
                                {detail.points} / {detail.max} pts
                              </span>
                            </div>
                          ))}
                    </div>
                  </div>

                  <div>
                    <span className="font-semibold text-slate-700 block mb-1">Risk Rationale</span>
                    <p className="text-[11px] text-slate-600 leading-normal">{investigation.risk_output.explanation}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* AGENT 4: ACTION PLANNING AGENT */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-teal-100 text-teal-800 text-xs font-bold flex items-center justify-center">4</span>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">Action Planning Agent</h3>
                      <span className="text-[10px] text-slate-400">Evidence-Backed Action Recommendations</span>
                    </div>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono">Step 4 &bull; Active</span>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="space-y-2">
                    {investigation.recommendations?.map((rec) => (
                      <div key={rec.id} className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                        <div className="flex justify-between items-center mb-1">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              rec.priority.includes('P1')
                                ? 'bg-rose-100 text-rose-700'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {rec.priority}
                          </span>
                          <span className="text-[10px] text-slate-500 font-medium">Role: {rec.suggested_role}</span>
                        </div>
                        <h4 className="font-bold text-slate-900">{rec.action_title}</h4>
                        <p className="text-[11px] text-slate-600 mt-1">{rec.reason}</p>

                        {rec.verification_steps && rec.verification_steps.length > 0 && (
                          <div className="mt-2 pt-2 border-t border-slate-200/60">
                            <span className="text-[10px] font-semibold text-slate-500 block mb-1">Safety & Verification Protocol:</span>
                            <ul className="list-disc pl-4 space-y-0.5 text-[10px] text-slate-600">
                              {rec.verification_steps.map((st, idx) => (
                                <li key={idx}>{st}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="p-2 rounded bg-amber-50/70 border border-amber-200 text-amber-900 text-[10px]">
                    <strong>Industrial Safety Notice:</strong> Recommendations are advisory decision support.
                    All corrective actions require supervisor authorization and standard Lockout/Tagout (LOTO).
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Conversational Investigation Panel */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <Bot className="w-5 h-5 text-teal-600" />
                <div>
                  <h3 className="text-base font-bold text-slate-900">Conversational AI Investigation Panel</h3>
                  <p className="text-xs text-slate-500">Query the agent system for deep-dive contextual explanations</p>
                </div>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-700 text-xs font-medium">
                Deterministic Contextual Reasoning Engine
              </span>
            </div>

            {/* Quick Prompt Suggestions */}
            <div className="flex flex-wrap gap-2 pt-1">
              <span className="text-xs text-slate-500 flex items-center gap-1">Suggested inquiries:</span>
              {[
                'Why was this machine flagged?',
                'Which readings contributed to the anomaly?',
                'What evidence supports the potential cause?',
                'What should the maintenance team verify?',
                'How does current reading compare with historical readings?'
              ].map((suggestion, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendQuestion(suggestion)}
                  disabled={isAnswering}
                  className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-teal-50 hover:text-teal-800 text-slate-600 text-xs transition border border-slate-200 text-left"
                >
                  {suggestion}
                </button>
              ))}
            </div>

            {/* Chat Messages Log */}
            <div className="bg-slate-50 rounded-lg p-4 h-64 overflow-y-auto space-y-3 border border-slate-200">
              {chatMessages.map((msg, index) => (
                <div
                  key={index}
                  className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-lg p-3 text-xs leading-relaxed ${
                      msg.sender === 'user'
                        ? 'bg-teal-600 text-white shadow-sm'
                        : 'bg-white text-slate-800 border border-slate-200 shadow-sm'
                    }`}
                  >
                    <p>{msg.text}</p>
                  </div>
                  <span className="text-[10px] text-slate-400 mt-1 px-1">{msg.time}</span>
                </div>
              ))}
              {isAnswering && (
                <div className="flex items-center gap-2 text-xs text-slate-400 p-2">
                  <Activity className="w-4 h-4 animate-spin text-teal-600" />
                  <span>Synthesizing contextual findings from telemetry database...</span>
                </div>
              )}
            </div>

            {/* Input Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendQuestion();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                placeholder="Ask about contributing sensor readings, bearing analysis, risk calculation..."
                value={chatQuestion}
                onChange={(e) => setChatQuestion(e.target.value)}
                disabled={isAnswering}
                className="flex-1 bg-white border border-slate-200 rounded-lg px-4 py-2.5 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-teal-600 shadow-sm"
              />
              <button
                type="submit"
                disabled={isAnswering || !chatQuestion.trim()}
                className="px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-sm transition disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Ask</span>
              </button>
            </form>
          </div>
        </>
      ) : (
        <div className="bg-white p-12 rounded-xl border border-slate-200 shadow-sm text-center text-slate-400 text-sm">
          Select an investigation from the top dropdown or click "Run Investigation on Asset".
        </div>
      )}
    </div>
  );
};
