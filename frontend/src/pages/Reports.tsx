import React, { useState, useEffect } from 'react';
import {
  FileText,
  Download,
  Printer,
  Bot,
  ShieldAlert,
  ClipboardList,
  CheckCircle2,
  Calendar,
  Building,
  RotateCw
} from 'lucide-react';
import { api } from '../services/api';

export const Reports: React.FC = () => {
  const [investigations, setInvestigations] = useState<any[]>([]);
  const [selectedInvId, setSelectedInvId] = useState<string>('');
  const [report, setReport] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);

  const loadInvestigations = async () => {
    try {
      const invs = await api.getInvestigations();
      setInvestigations(invs);
      if (invs.length > 0 && !selectedInvId) {
        setSelectedInvId(invs[0].id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadInvestigations();
  }, []);

  useEffect(() => {
    if (selectedInvId) {
      loadReport(selectedInvId);
    }
  }, [selectedInvId]);

  const loadReport = async (invId: string) => {
    try {
      setLoading(true);
      const data = await api.getReport(invId);
      setReport(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadCsv = () => {
    if (!report) return;
    const rows = [
      ['Report ID', report.report_id],
      ['Generated At', report.generation_timestamp],
      ['Facility', report.facility],
      ['Machine ID', report.machine.id],
      ['Machine Name', report.machine.name],
      ['Machine Type', report.machine.type],
      ['Anomaly Classified', report.detection?.anomaly_type || 'N/A'],
      ['Anomaly Score', report.detection?.anomaly_score || 'N/A'],
      ['Risk Score', report.risk_assessment?.risk_score || 'N/A'],
      ['Risk Level', report.risk_assessment?.risk_level || 'N/A'],
      ['Urgency', report.risk_assessment?.urgency || 'N/A'],
      ['Summary', `"${report.orchestrator_summary?.replace(/"/g, '""')}"`]
    ];

    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map((e) => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `${report.report_id}_investigation_report.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Industrial Investigation Reports</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Formal engineering diagnostic reports synthesized by NEXUS AI agents for maintenance archives and compliance.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={selectedInvId}
            onChange={(e) => setSelectedInvId(e.target.value)}
            className="text-xs bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-teal-600 shadow-sm"
          >
            {investigations.map((inv) => (
              <option key={inv.id} value={inv.id}>
                {inv.id} &bull; {inv.machine_id} ({inv.status})
              </option>
            ))}
          </select>

          <button
            onClick={handleDownloadCsv}
            disabled={!report}
            className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition shadow-sm disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={handlePrint}
            disabled={!report}
            className="px-3.5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition shadow-sm disabled:opacity-50"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* Printable Report View */}
      {loading ? (
        <div className="bg-white p-12 text-center text-slate-400 rounded-xl border border-slate-200 shadow-sm">
          Loading report data...
        </div>
      ) : report ? (
        <div className="bg-white p-8 rounded-xl border border-slate-200 shadow-sm space-y-8 max-w-4xl mx-auto print:p-0 print:border-none print:shadow-none">
          {/* Document Header */}
          <div className="flex justify-between items-start pb-6 border-b-2 border-slate-800">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="w-6 h-6 rounded bg-teal-600 text-white font-bold flex items-center justify-center text-xs">
                  N
                </span>
                <span className="font-bold text-slate-900 tracking-tight text-lg">NEXUS AI</span>
                <span className="text-xs text-slate-400">| Industrial Operations Intelligence</span>
              </div>
              <h2 className="text-xl font-bold text-slate-900 mt-2">INVESTIGATION AUDIT & ACTION REPORT</h2>
              <span className="text-xs text-slate-500 font-mono">Document Reference: {report.report_id}</span>
            </div>

            <div className="text-right text-xs text-slate-500 space-y-1">
              <div className="flex items-center justify-end gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>Generated: {new Date(report.generation_timestamp).toLocaleString()}</span>
              </div>
              <div className="flex items-center justify-end gap-1.5">
                <Building className="w-3.5 h-3.5 text-slate-400" />
                <span>Facility: {report.facility}</span>
              </div>
            </div>
          </div>

          {/* Machine & Telemetry Details */}
          <div className="grid grid-cols-2 gap-6 text-xs">
            <div className="p-4 bg-slate-50 rounded-lg space-y-1.5">
              <span className="font-bold text-slate-700 uppercase tracking-wider block text-[10px] mb-2">Asset Details</span>
              <div className="flex justify-between"><span className="text-slate-500">Asset Identifier:</span> <span className="font-semibold text-slate-900">{report.machine.id}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Machine Name:</span> <span className="font-semibold text-slate-900">{report.machine.name}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Category:</span> <span className="text-slate-800">{report.machine.type}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Location:</span> <span className="text-slate-800">{report.machine.location}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Criticality:</span> <span className="font-semibold text-slate-900">{report.machine.criticality}</span></div>
            </div>

            <div className="p-4 bg-slate-50 rounded-lg space-y-1.5">
              <span className="font-bold text-slate-700 uppercase tracking-wider block text-[10px] mb-2">Operational Severity</span>
              <div className="flex justify-between"><span className="text-slate-500">Classified Anomaly:</span> <span className="font-bold text-slate-900">{report.detection?.anomaly_type}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">ML Anomaly Score:</span> <span className="font-mono font-semibold text-teal-800">{report.detection?.anomaly_score}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Assessed Risk Score:</span> <span className="font-bold text-rose-700">{report.risk_assessment?.risk_score} / 100</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Risk Classification:</span> <span className="font-bold text-rose-700">{report.risk_assessment?.risk_level}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Response Urgency:</span> <span className="font-semibold text-slate-900">{report.risk_assessment?.urgency}</span></div>
            </div>
          </div>

          {/* Executive Diagnostic Summary */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">1. Orchestrator Findings Summary</h3>
            <p className="text-xs text-slate-700 bg-slate-50 p-4 rounded-lg leading-relaxed border border-slate-100">
              {report.orchestrator_summary}
            </p>
          </div>

          {/* Investigation Findings */}
          <div className="space-y-3 text-xs">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">2. Diagnostic Evidence & Potential Causes</h3>
            <div className="space-y-2">
              {report.investigation?.potential_causes?.map((c: any, idx: number) => (
                <div key={idx} className="p-3 bg-amber-50/50 border border-amber-200/50 rounded-lg">
                  <span className="font-bold text-amber-900 block">{c.potential_cause} (Likelihood: {c.likelihood})</span>
                  <span className="text-amber-800 text-[11px] block mt-0.5">Physical Evidence: {c.evidence}</span>
                </div>
              ))}
            </div>

            {report.investigation?.empirical_evidence && (
              <ul className="list-disc pl-5 space-y-1 text-slate-600">
                {report.investigation.empirical_evidence.map((ev: string, idx: number) => (
                  <li key={idx}>{ev}</li>
                ))}
              </ul>
            )}
          </div>

          {/* Action Recommendations */}
          <div className="space-y-3 text-xs">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">3. Action Plan & Required Verifications</h3>
            <div className="space-y-3">
              {report.action_plan?.map((rec: any, idx: number) => (
                <div key={idx} className="p-4 border border-slate-200 rounded-lg space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-slate-900">{rec.priority}: {rec.action_title}</span>
                    <span className="px-2 py-0.5 rounded text-[10px] bg-slate-100 font-medium text-slate-700">
                      Status: {rec.status}
                    </span>
                  </div>
                  <p className="text-slate-600 text-[11px]">{rec.reason}</p>
                  <div className="text-[10px] text-slate-500">
                    <strong>Responsible Role:</strong> {rec.suggested_role}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Signoff block */}
          <div className="pt-8 border-t border-slate-200 grid grid-cols-2 gap-8 text-xs text-slate-600">
            <div>
              <span className="block text-[11px] text-slate-400 mb-6">Assigned Maintenance Lead Signature:</span>
              <div className="border-b border-slate-300 w-48"></div>
              <span className="text-[10px] text-slate-400 block mt-1">Date: ________________________</span>
            </div>
            <div>
              <span className="block text-[11px] text-slate-400 mb-6">Plant Operations Manager Authorization:</span>
              <div className="border-b border-slate-300 w-48"></div>
              <span className="text-[10px] text-slate-400 block mt-1">Date: ________________________</span>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};
