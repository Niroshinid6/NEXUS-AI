import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Database,
  Upload,
  Download,
  Play,
  RotateCw,
  CheckCircle2,
  AlertTriangle,
  FileCheck,
  Activity,
  Sliders,
  Cpu,
  Bot
} from 'lucide-react';
import { api } from '../services/api';
import { Machine } from '../types';

export const DatasetSimulation: React.FC = () => {
  const [machines, setMachines] = useState<Machine[]>([]);
  const [summary, setSummary] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  // Generator State
  const [numMachines, setNumMachines] = useState(8);
  const [recordsPerMachine, setRecordsPerMachine] = useState(120);
  const [anomalyRate, setAnomalyRate] = useState(0.08);
  const [seed, setSeed] = useState(42);
  const [isGenerating, setIsGenerating] = useState(false);

  // Upload State
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadReport, setUploadReport] = useState<any | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Simulation Scenario State
  const [simMachineId, setSimMachineId] = useState('MCH-CNC-01');
  const [scenarioType, setScenarioType] = useState('temperature_increase');
  const [magnitudeMultiplier, setMagnitudeMultiplier] = useState(1.6);
  const [isSimulating, setIsSimulating] = useState(false);
  const [simResult, setSimResult] = useState<any | null>(null);

  const navigate = useNavigate();

  const loadData = async () => {
    try {
      setLoading(true);
      const [sum, mchs] = await Promise.all([
        api.getDatasetSummary(),
        api.getMachines()
      ]);
      setSummary(sum);
      setMachines(mchs);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleGenerate = async () => {
    try {
      setIsGenerating(true);
      await api.generateDataset({
        num_machines: numMachines,
        records_per_machine: recordsPerMachine,
        anomaly_rate: anomalyRate,
        seed: seed
      });
      await loadData();
      alert('Industrial synthetic dataset generated and active ML model retrained successfully!');
    } catch (err: any) {
      alert(`Generation failed: ${err.message}`);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) return;
    try {
      setIsUploading(true);
      setUploadError(null);
      const res = await api.uploadDataset(uploadFile);
      setUploadReport(res.quality_report);
      await loadData();
    } catch (err: any) {
      setUploadError(err.message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleTriggerSimulation = async () => {
    try {
      setIsSimulating(true);
      setSimResult(null);
      const res = await api.triggerSimulation({
        machine_id: simMachineId,
        scenario_type: scenarioType,
        magnitude_multiplier: magnitudeMultiplier,
        auto_investigate: true
      });
      setSimResult(res);
      await loadData();
    } catch (err: any) {
      alert(`Simulation failed: ${err.message}`);
    } finally {
      setIsSimulating(false);
    }
  };

  const handleDownloadCsv = () => {
    window.open('/api/dataset/export', '_blank');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Dataset Operations & Simulation Engine</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Synthetic physics generator, CSV telemetry ingestion, and controllable anomaly scenario injection.
          </p>
        </div>

        <button
          onClick={handleDownloadCsv}
          className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition shadow-sm"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Download Telemetry CSV</span>
        </button>
      </div>

      {/* Dataset Summary Banner */}
      {summary && (
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-3">Active Telemetry Database Status</span>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
            <div className="p-3 bg-slate-50 rounded-lg">
              <span className="text-slate-400 block text-[10px]">Total Sensor Records</span>
              <span className="text-xl font-bold text-slate-900">{summary.record_count.toLocaleString()}</span>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg">
              <span className="text-slate-400 block text-[10px]">Monitored Assets</span>
              <span className="text-xl font-bold text-slate-900">{summary.machine_count}</span>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg">
              <span className="text-slate-400 block text-[10px]">Anomalies Indexed</span>
              <span className="text-xl font-bold text-amber-700">{summary.anomaly_count}</span>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg">
              <span className="text-slate-400 block text-[10px]">Data Quality Index</span>
              <span className="text-xl font-bold text-emerald-700">{summary.data_quality_score}%</span>
            </div>
          </div>
        </div>
      )}

      {/* Grid: Generator & Upload */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Synthetic Generator */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100 mb-4">
              <Sliders className="w-5 h-5 text-teal-600" />
              <div>
                <h2 className="text-base font-bold text-slate-900">Synthetic Industrial Telemetry Generator</h2>
                <p className="text-xs text-slate-500">Realistic multi-sensor physics generator with diurnal cycles and fault patterns</p>
              </div>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <div className="flex justify-between mb-1">
                  <label className="font-semibold text-slate-700">Number of Monitored Machines:</label>
                  <span className="font-mono font-bold text-slate-900">{numMachines} Assets</span>
                </div>
                <input
                  type="range"
                  min="4"
                  max="8"
                  value={numMachines}
                  onChange={(e) => setNumMachines(parseInt(e.target.value))}
                  className="w-full accent-teal-600"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <label className="font-semibold text-slate-700">Records per Machine:</label>
                  <span className="font-mono font-bold text-slate-900">{recordsPerMachine} Readings ({recordsPerMachine * 0.25} Operating Hours)</span>
                </div>
                <input
                  type="range"
                  min="50"
                  max="250"
                  step="10"
                  value={recordsPerMachine}
                  onChange={(e) => setRecordsPerMachine(parseInt(e.target.value))}
                  className="w-full accent-teal-600"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <label className="font-semibold text-slate-700">Ground-Truth Anomaly Percentage:</label>
                  <span className="font-mono font-bold text-slate-900">{(anomalyRate * 100).toFixed(0)}%</span>
                </div>
                <input
                  type="range"
                  min="0.03"
                  max="0.15"
                  step="0.01"
                  value={anomalyRate}
                  onChange={(e) => setAnomalyRate(parseFloat(e.target.value))}
                  className="w-full accent-teal-600"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Reproducibility Seed:</label>
                <input
                  type="number"
                  value={seed}
                  onChange={(e) => setSeed(parseInt(e.target.value) || 42)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800 focus:outline-none focus:ring-1 focus:ring-teal-600 font-mono text-xs"
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100">
            <button
              onClick={handleGenerate}
              disabled={isGenerating}
              className="w-full py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition disabled:opacity-50"
            >
              <RotateCw className={`w-4 h-4 ${isGenerating ? 'animate-spin' : ''}`} />
              <span>{isGenerating ? 'Generating Telemetry & Retraining Model...' : 'Generate New Dataset & Retrain Model'}</span>
            </button>
          </div>
        </div>

        {/* CSV Ingestion */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100 mb-4">
              <Upload className="w-5 h-5 text-teal-600" />
              <div>
                <h2 className="text-base font-bold text-slate-900">Upload External Industrial CSV Dataset</h2>
                <p className="text-xs text-slate-500">Ingest real CSV files with automatic column mapping and validation</p>
              </div>
            </div>

            <form onSubmit={handleUpload} className="space-y-4 text-xs">
              <div className="border-2 border-dashed border-slate-200 rounded-xl p-6 text-center hover:bg-slate-50 transition cursor-pointer">
                <input
                  type="file"
                  accept=".csv"
                  onChange={(e) => setUploadFile(e.target.files ? e.target.files[0] : null)}
                  className="hidden"
                  id="csv-file-input"
                />
                <label htmlFor="csv-file-input" className="cursor-pointer flex flex-col items-center">
                  <Database className="w-8 h-8 text-teal-600 mb-2" />
                  <span className="font-semibold text-slate-800 block text-xs">
                    {uploadFile ? uploadFile.name : 'Click to select CSV telemetry file'}
                  </span>
                  <span className="text-[11px] text-slate-400 mt-1">
                    Required: timestamp, machine_id, temperature, vibration, power_kw, rpm (Max 25 MB)
                  </span>
                </label>
              </div>

              {uploadError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 text-xs">
                  {uploadError}
                </div>
              )}

              {uploadReport && (
                <div className="p-4 bg-teal-50 border border-teal-200 rounded-lg space-y-2 text-xs">
                  <div className="flex items-center gap-1.5 font-bold text-teal-900">
                    <CheckCircle2 className="w-4 h-4 text-teal-600" />
                    <span>Dataset Quality Report: {uploadReport.data_quality_score}/100</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px] text-teal-800">
                    <div>Records Ingested: <strong>{uploadReport.total_records}</strong></div>
                    <div>Assets Found: <strong>{uploadReport.machine_count}</strong></div>
                    <div>Duplicates Cleaned: <strong>{uploadReport.duplicates_removed}</strong></div>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={isUploading || !uploadFile}
                className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition disabled:opacity-50"
              >
                <Upload className="w-4 h-4" />
                <span>{isUploading ? 'Validating & Parsing CSV...' : 'Ingest and Activate Dataset'}</span>
              </button>
            </form>
          </div>

          <div className="p-3 bg-slate-50 rounded-lg text-[11px] text-slate-500">
            <strong>Active Dataset Rule:</strong> Ingested CSV telemetry immediately feeds the dashboard, Isolation Forest detector, and multi-agent workflows.
          </div>
        </div>
      </div>

      {/* Controllable Simulation Scenario Section */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-6">
        <div className="pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1 rounded bg-rose-50 text-rose-600">
              <Activity className="w-4 h-4" />
            </span>
            <span className="text-xs font-bold text-rose-700 uppercase tracking-wider">Fault Injection Sandbox</span>
          </div>
          <h2 className="text-lg font-bold text-slate-900">Trigger Controllable Simulated Anomaly Scenario</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Inject specific physical abnormalities into a machine stream and observe autonomous agent detection & diagnosis.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="font-semibold text-slate-700 block mb-1.5">Target Machine:</label>
            <select
              value={simMachineId}
              onChange={(e) => setSimMachineId(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-800 font-medium focus:outline-none focus:ring-1 focus:ring-teal-600"
            >
              {machines.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.id})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1.5">Anomaly Scenario Type:</label>
            <select
              value={scenarioType}
              onChange={(e) => setScenarioType(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-800 font-medium focus:outline-none focus:ring-1 focus:ring-teal-600"
            >
              <option value="temperature_increase">Excessive Temperature (Cooling Failure)</option>
              <option value="vibration_increase">Abnormal Vibration Surge (Bearing Fault)</option>
              <option value="energy_spike">Sudden Energy & Current Spike (Phase Surge)</option>
              <option value="combined_anomaly">Combined Thermal & Vibration Breakdown</option>
              <option value="rpm_variation">Unexpected RPM Variation (Belt Slip)</option>
              <option value="gradual_deterioration">Gradual Mechanical Deterioration</option>
            </select>
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1.5">
              Anomaly Magnitude Multiplier: <span className="font-mono text-teal-700">{magnitudeMultiplier}x</span>
            </label>
            <input
              type="range"
              min="1.2"
              max="2.5"
              step="0.1"
              value={magnitudeMultiplier}
              onChange={(e) => setMagnitudeMultiplier(parseFloat(e.target.value))}
              className="w-full accent-teal-600 mt-2"
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            onClick={handleTriggerSimulation}
            disabled={isSimulating}
            className="px-6 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold flex items-center gap-2 shadow-sm transition disabled:opacity-50"
          >
            <Play className={`w-4 h-4 ${isSimulating ? 'animate-spin' : ''}`} />
            <span>{isSimulating ? 'Injecting Telemetry & Running Multi-Agent Workflow...' : 'Inject Anomaly & Auto-Investigate'}</span>
          </button>
        </div>

        {/* Simulation Output Banner */}
        {simResult && (
          <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900 text-sm">
                Scenario Result: {simResult.scenario_triggered}
              </span>
              <button
                onClick={() => navigate(`/investigations?id=${simResult.investigation?.investigation_id}`)}
                className="px-3 py-1 bg-teal-600 hover:bg-teal-700 text-white rounded text-xs font-semibold flex items-center gap-1 transition"
              >
                <Bot className="w-3.5 h-3.5" />
                <span>Open Agent Cockpit</span>
              </button>
            </div>

            <div className="grid grid-cols-4 gap-3 text-xs">
              <div className="p-2.5 bg-white rounded border border-slate-200">
                <span className="text-[10px] text-slate-400 block">Simulated Temp</span>
                <span className="font-bold text-slate-800">{simResult.simulated_reading.temperature} °C</span>
              </div>
              <div className="p-2.5 bg-white rounded border border-slate-200">
                <span className="text-[10px] text-slate-400 block">Simulated Vibration</span>
                <span className="font-bold text-slate-800">{simResult.simulated_reading.vibration} mm/s</span>
              </div>
              <div className="p-2.5 bg-white rounded border border-slate-200">
                <span className="text-[10px] text-slate-400 block">Simulated Power</span>
                <span className="font-bold text-slate-800">{simResult.simulated_reading.power_kw} kW</span>
              </div>
              <div className="p-2.5 bg-white rounded border border-slate-200">
                <span className="text-[10px] text-slate-400 block">Assessed Risk</span>
                <span className="font-bold text-rose-600">
                  {simResult.investigation?.risk?.risk_score}/100 ({simResult.investigation?.risk?.risk_level})
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-600 italic">
              "{simResult.investigation?.summary}"
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
