import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  TrendingUp,
  Cpu,
  ShieldAlert,
  Play,
  RotateCw,
  Info,
  CheckCircle2,
  PieChart as PieIcon
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  ScatterChart,
  Scatter,
  ZAxis
} from 'recharts';
import { api } from '../services/api';

export const AnalyticsBenchmark: React.FC = () => {
  const [analytics, setAnalytics] = useState<any | null>(null);
  const [benchmarks, setBenchmarks] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [evaluating, setEvaluating] = useState(false);

  // Model evaluation parameters
  const [contamination, setContamination] = useState(0.08);
  const [nEstimators, setNEstimators] = useState(100);
  const [timeAware, setTimeAware] = useState(true);

  const loadData = async () => {
    try {
      setLoading(true);
      const [anData, benchData] = await Promise.all([
        api.getAnalytics(),
        api.evaluateModel({
          contamination,
          n_estimators: nEstimators,
          test_ratio: 0.25,
          time_aware: timeAware
        })
      ]);
      setAnalytics(anData);
      setBenchmarks(benchData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRunEvaluation = async () => {
    try {
      setEvaluating(true);
      const benchData = await api.evaluateModel({
        contamination,
        n_estimators: nEstimators,
        test_ratio: 0.25,
        time_aware: timeAware
      });
      setBenchmarks(benchData);
    } catch (err: any) {
      alert(`Model evaluation failed: ${err.message}`);
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Machine Learning Benchmarking & Analytics</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Model performance metrics against ground-truth anomalies and multi-asset operational telemetry distributions.
          </p>
        </div>

        <button
          onClick={loadData}
          className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-xs font-semibold text-slate-700 transition flex items-center gap-1.5 shadow-sm"
        >
          <RotateCw className="w-3.5 h-3.5" />
          <span>Refresh Analytics</span>
        </button>
      </div>

      {/* Model Benchmark Card */}
      {benchmarks && (
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2 py-0.5 rounded bg-teal-50 text-teal-800 text-[10px] font-bold uppercase tracking-wider">
                  Comparative Benchmark
                </span>
                <span className="text-xs text-slate-500">{benchmarks.split_method}</span>
              </div>
              <h2 className="text-lg font-bold text-slate-900">
                Isolation Forest vs Statistical Threshold Baseline
              </h2>
            </div>

            {/* Quick config & re-run */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-500">Contamination:</span>
                <select
                  value={contamination}
                  onChange={(e) => setContamination(parseFloat(e.target.value))}
                  className="bg-slate-50 border border-slate-200 rounded px-2 py-1 text-slate-700 text-xs font-medium"
                >
                  <option value={0.05}>5%</option>
                  <option value={0.08}>8% (Nominal)</option>
                  <option value={0.12}>12%</option>
                </select>
              </div>

              <button
                onClick={handleRunEvaluation}
                disabled={evaluating}
                className="px-3.5 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition shadow-sm disabled:opacity-50"
              >
                <Play className={`w-3.5 h-3.5 ${evaluating ? 'animate-spin' : ''}`} />
                <span>{evaluating ? 'Evaluating...' : 'Re-run Benchmark'}</span>
              </button>
            </div>
          </div>

          {/* Side by Side Metrics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Isolation Forest Card */}
            <div className="p-5 rounded-xl border-2 border-teal-600/30 bg-teal-50/20 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Isolation Forest (Multivariate)</h3>
                  <span className="text-xs text-teal-800 font-medium">Production Pipeline Model</span>
                </div>
                <span className="px-2 py-0.5 rounded bg-teal-600 text-white text-[10px] font-bold">
                  Recommended
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="p-3 bg-white rounded-lg border border-slate-200 shadow-sm">
                  <span className="text-[10px] text-slate-400 block font-medium">Precision</span>
                  <span className="text-lg font-bold text-slate-900">
                    {(benchmarks.isolation_forest.precision * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="p-3 bg-white rounded-lg border border-slate-200 shadow-sm">
                  <span className="text-[10px] text-slate-400 block font-medium">Recall</span>
                  <span className="text-lg font-bold text-slate-900">
                    {(benchmarks.isolation_forest.recall * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="p-3 bg-white rounded-lg border border-slate-200 shadow-sm">
                  <span className="text-[10px] text-slate-400 block font-medium">F1-Score</span>
                  <span className="text-lg font-bold text-teal-700">
                    {(benchmarks.isolation_forest.f1_score * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="p-3 bg-white rounded-lg border border-slate-200 shadow-sm">
                  <span className="text-[10px] text-slate-400 block font-medium">Accuracy</span>
                  <span className="text-lg font-bold text-slate-900">
                    {(benchmarks.isolation_forest.accuracy * 100).toFixed(1)}%
                  </span>
                </div>
              </div>

              {/* Confusion Matrix */}
              <div className="pt-2">
                <span className="text-xs font-semibold text-slate-700 block mb-2">Confusion Matrix (Test Split)</span>
                <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                  <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded">
                    <span className="text-[10px] text-emerald-800 font-sans block">True Positives (TP)</span>
                    <span className="text-base font-bold text-emerald-900">
                      {benchmarks.isolation_forest.confusion_matrix.true_positive}
                    </span>
                  </div>
                  <div className="p-2.5 bg-rose-50 border border-rose-200 rounded">
                    <span className="text-[10px] text-rose-800 font-sans block">False Positives (FP)</span>
                    <span className="text-base font-bold text-rose-900">
                      {benchmarks.isolation_forest.confusion_matrix.false_positive}
                    </span>
                  </div>
                  <div className="p-2.5 bg-rose-50 border border-rose-200 rounded">
                    <span className="text-[10px] text-rose-800 font-sans block">False Negatives (FN)</span>
                    <span className="text-base font-bold text-rose-900">
                      {benchmarks.isolation_forest.confusion_matrix.false_negative}
                    </span>
                  </div>
                  <div className="p-2.5 bg-slate-100 border border-slate-200 rounded">
                    <span className="text-[10px] text-slate-600 font-sans block">True Negatives (TN)</span>
                    <span className="text-base font-bold text-slate-800">
                      {benchmarks.isolation_forest.confusion_matrix.true_negative}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Statistical Baseline Card */}
            <div className="p-5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Statistical Baseline (3-Sigma Threshold)</h3>
                  <span className="text-xs text-slate-500 font-medium">Standard Industrial Thresholding</span>
                </div>
                <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-700 text-[10px] font-medium">
                  Baseline
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="p-3 bg-white rounded-lg border border-slate-200">
                  <span className="text-[10px] text-slate-400 block font-medium">Precision</span>
                  <span className="text-lg font-bold text-slate-700">
                    {(benchmarks.statistical_baseline.precision * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="p-3 bg-white rounded-lg border border-slate-200">
                  <span className="text-[10px] text-slate-400 block font-medium">Recall</span>
                  <span className="text-lg font-bold text-slate-700">
                    {(benchmarks.statistical_baseline.recall * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="p-3 bg-white rounded-lg border border-slate-200">
                  <span className="text-[10px] text-slate-400 block font-medium">F1-Score</span>
                  <span className="text-lg font-bold text-slate-700">
                    {(benchmarks.statistical_baseline.f1_score * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="p-3 bg-white rounded-lg border border-slate-200">
                  <span className="text-[10px] text-slate-400 block font-medium">Accuracy</span>
                  <span className="text-lg font-bold text-slate-700">
                    {(benchmarks.statistical_baseline.accuracy * 100).toFixed(1)}%
                  </span>
                </div>
              </div>

              {/* Confusion Matrix */}
              <div className="pt-2">
                <span className="text-xs font-semibold text-slate-700 block mb-2">Confusion Matrix (Test Split)</span>
                <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                  <div className="p-2.5 bg-slate-100 border border-slate-200 rounded">
                    <span className="text-[10px] text-slate-500 font-sans block">True Positives (TP)</span>
                    <span className="text-base font-bold text-slate-800">
                      {benchmarks.statistical_baseline.confusion_matrix.true_positive}
                    </span>
                  </div>
                  <div className="p-2.5 bg-slate-100 border border-slate-200 rounded">
                    <span className="text-[10px] text-slate-500 font-sans block">False Positives (FP)</span>
                    <span className="text-base font-bold text-slate-800">
                      {benchmarks.statistical_baseline.confusion_matrix.false_positive}
                    </span>
                  </div>
                  <div className="p-2.5 bg-slate-100 border border-slate-200 rounded">
                    <span className="text-[10px] text-slate-500 font-sans block">False Negatives (FN)</span>
                    <span className="text-base font-bold text-slate-800">
                      {benchmarks.statistical_baseline.confusion_matrix.false_negative}
                    </span>
                  </div>
                  <div className="p-2.5 bg-slate-100 border border-slate-200 rounded">
                    <span className="text-[10px] text-slate-500 font-sans block">True Negatives (TN)</span>
                    <span className="text-base font-bold text-slate-800">
                      {benchmarks.statistical_baseline.confusion_matrix.true_negative}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-500 flex items-start gap-2">
            <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>Evaluation Methodology:</strong> {benchmarks.evaluation_notes} Training size: {benchmarks.train_size} records, Evaluation size: {benchmarks.test_size} records.
            </p>
          </div>
        </div>
      )}

      {/* Analytics Distributions */}
      {analytics && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Machine-wise Anomaly Count */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
            <div className="mb-4">
              <h3 className="text-base font-semibold text-slate-900">Anomalies Detected per Monitored Asset</h3>
              <p className="text-xs text-slate-500">Distribution of historical anomalies across factory machinery</p>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.machine_wise_anomalies}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="machine_id" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '8px', fontSize: '12px' }} />
                  <Bar dataKey="anomaly_count" name="Anomalies" fill="#0d9488" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Anomaly Pattern Distribution */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
            <div className="mb-4">
              <h3 className="text-base font-semibold text-slate-900">Anomaly Pattern Classification Breakdown</h3>
              <p className="text-xs text-slate-500">Breakdown of operational failure modes diagnosed</p>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.anomaly_type_distribution} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis type="number" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis type="category" dataKey="type" stroke="#94a3b8" fontSize={10} width={150} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '8px', fontSize: '12px' }} />
                  <Bar dataKey="count" name="Occurrences" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
