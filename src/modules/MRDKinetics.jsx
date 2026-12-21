import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from "recharts";

function parseNumericValue(raw) {
  if (typeof raw === "number") return isNaN(raw) ? null : raw;
  if (!raw) return null;
  const s = String(raw).toLowerCase();
  if (s.includes("indetectable")) return 0;
  const n = parseFloat(raw);
  return isNaN(n) ? null : n;
}

function getLog10(val) {
  // Para representar valores 0 / indetectables en escala log10 usamos un piso visual de 0.0001% (10^-4)
  if (val === null || val <= 0) return -4;
  return Math.max(-4, Math.log10(val));
}

export function evaluateKinetics(points) {
  const numericPts = points
    .map((p) => ({ ...p, num: parseNumericValue(p.value) }))
    .filter((p) => p.num !== null);

  if (numericPts.length < 2) {
    return { status: "Insuficientes puntos para tendencia", cls: "result-box", detail: "Agrega al menos 2 mediciones para evaluar reducción o incremento log₁₀ desde el nadir." };
  }

  const positivePts = numericPts.filter((p) => p.num > 0);
  const last = numericPts[numericPts.length - 1];
  const nadir = positivePts.length > 0 ? Math.min(...positivePts.map((p) => p.num)) : 0;

  if (nadir > 0 && last.num > 0) {
    const deltaLog = Math.log10(last.num) - Math.log10(nadir);
    if (deltaLog >= 1) {
      return {
        status: `Alerta: Incremento de +${deltaLog.toFixed(2)} log₁₀ desde el nadir`,
        cls: "alert-danger",
        detail: "Cumple criterio de sospecha de recaída molecular (≥1 log₁₀ desde el nadir). Confirmar en ≤4 semanas según ELN 2025.",
      };
    }
    if (deltaLog > 0.3) {
      return {
        status: `Precaución: Aumento de +${deltaLog.toFixed(2)} log₁₀ desde el nadir`,
        cls: "alert-warn",
        detail: "Vigilar cinética estrechamente y considerar nueva determinación en 4 semanas.",
      };
    }
    return {
      status: "Tendencia estable / en descenso",
      cls: "alert-ok",
      detail: `Último valor: ${last.value} | Nadir positivo: ${nadir}.`,
    };
  }

  if (last.num === 0) {
    return {
      status: "Óptima (Último registro indetectable)",
      cls: "alert-ok",
      detail: "Mantener seguimiento según subtipo molecular y riesgo ELN.",
    };
  }

  return {
    status: "Conversión a detectable",
    cls: "alert-warn",
    detail: `Pasó de indetectable a ${last.value}. Repetir en ≤4 semanas para confirmar cinética.`,
  };
}

export default function MRDKinetics({ points, onChange }) {
  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    timepoint: "",
    tissue: "MO",
    hemaResponse: "RC",
    value: "",
    category: "Óptima",
    subtype: "",
  });

  const sorted = [...points].sort((a, b) => (a.date || "").localeCompare(b.date || ""));
  const kinetics = evaluateKinetics(sorted);

  const handleAdd = () => {
    if (!form.date || form.value === "") return;
    onChange([...points, { ...form, id: Date.now() }]);
    setForm({ ...form, timepoint: "", value: "" });
  };

  const handleDelete = (id) => {
    onChange(points.filter((p) => p.id !== id));
  };

  // Parámetros del gráfico SVG
  const chartPts = sorted
    .map((p) => ({ ...p, num: parseNumericValue(p.value) }))
    .filter((p) => p.num !== null);

  const W = 640;
  const H = 200;
  const padL = 52;
  const padR = 20;
  const padT = 18;
  const padB = 30;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const yTicks = [1, 0, -1, -2, -3, -4]; // 10^1 (10%) a 10^-4 (0.0001%)

  const xFor = (i) => (chartPts.length === 1 ? padL + innerW / 2 : padL + (i / (chartPts.length - 1)) * innerW);
  const yFor = (logVal) => padT + ((1 - Math.min(1, Math.max(-4, logVal))) / 5) * innerH;

  const polyline = chartPts.map((p, i) => `${xFor(i)},${yFor(getLog10(p.num))}`).join(" ");

  return (
    <>
      <div className="sub-card">
        <h3>Agregar Medición Manual al Historial</h3>
        <div className="grid-2">
          <div className="field">
            <label>Fecha</label>
            <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </div>
          <div className="field">
            <label>Momento (ej. Post-C2, EOT, +6m)</label>
            <input placeholder="Ej. Post-C2" value={form.timepoint} onChange={(e) => setForm({ ...form, timepoint: e.target.value })} />
          </div>
          <div className="field">
            <label>Tejido</label>
            <select value={form.tissue} onChange={(e) => setForm({ ...form, tissue: e.target.value })}>
              <option value="MO">Médula ósea (MO)</option>
              <option value="SP">Sangre periférica (SP)</option>
            </select>
          </div>
          <div className="field">
            <label>Respuesta hematológica</label>
            <select value={form.hemaResponse} onChange={(e) => setForm({ ...form, hemaResponse: e.target.value })}>
              <option value="RC">RC</option>
              <option value="RCh">RCh</option>
              <option value="RCi">RCi</option>
              <option value="No RC">No RC</option>
            </select>
          </div>
          <div className="field">
            <label>Valor MRD (% / ratio)</label>
            <input type="number" step="0.0001" min="0" placeholder="Ej. 0.01" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} />
          </div>
          <div className="field">
            <label>Categoría cualitativa</label>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              <option value="Óptima">Óptima (Negativa)</option>
              <option value="Warning">Warning (MRD-LL)</option>
              <option value="Alto riesgo">Alto riesgo / Recaída MRD</option>
            </select>
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 6 }}>
          <button type="button" className="btn btn-primary" onClick={handleAdd}>
            <Plus size={16} /> Agregar punto
          </button>
        </div>
      </div>

      <div className={kinetics.cls}>
        <strong>{kinetics.status}</strong>
        <div style={{ fontSize: "0.84rem", marginTop: 3 }}>{kinetics.detail}</div>
      </div>
      {(() => {
  const chartData = [...(points || [])]
    .sort((a, b) => (a.date || "").localeCompare(b.date || ""))
    .map((pt) => {
      const raw = String(pt.value ?? "").trim().replace(",", ".");
      const parsed = parseFloat(raw.replace(/[^0-9.eE-]/g, ""));
      const isUndetectable =
        !Number.isFinite(parsed) ||
        parsed <= 0 ||
        raw.toLowerCase().includes("indet") ||
        raw.toLowerCase().includes("neg");

      return {
        label: pt.date || pt.timepoint || "Punto",
        timepoint: pt.timepoint || "—",
        tissue: pt.tissue || "MO",
        displayValue: isUndetectable ? "Indetectable" : `${parsed}%`,
        // Piso 0.0001% para permitir escala log10 en valores indetectables
        plotValue: isUndetectable ? 0.0001 : Math.max(parsed, 0.0001),
      };
    });

  if (chartData.length === 0) return null;

  return (
    <div
      style={{
        marginTop: "18px",
        padding: "14px 16px",
        borderRadius: "10px",
        border: "1px solid #cbd5e1",
        background: "#ffffff",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
        <h3 style={{ margin: 0, fontSize: "0.98rem", color: "#0f172a" }}>
          Curva Cinética MRD (Escala Log₁₀)
        </h3>
        <span style={{ fontSize: "0.78rem", color: "#64748b" }}>
          Valores indetectables graficados en 0.0001%
        </span>
      </div>

      <div style={{ width: "100%", height: 260 }}>
        <ResponsiveContainer>
          <LineChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="label" tick={{ fontSize: 12 }} />
            <YAxis
              scale="log"
              domain={[0.0001, 100]}
              allowDataOverflow
              tickFormatter={(v) => (v <= 0.0001 ? "Indet." : `${v}%`)}
              tick={{ fontSize: 11 }}
              width={65}
            />
            <Tooltip
              formatter={(_, __, item) => [item.payload.displayValue, "MRD"]}
              labelFormatter={(label, payload) => {
                const p = payload?.[0]?.payload;
                return p ? `${label} (${p.timepoint} • ${p.tissue})` : label;
              }}
            />
            <ReferenceLine y={0.1} stroke="#dc2626" strokeDasharray="4 4" label={{ value: "0.1% (MFC)", position: "insideTopRight", fill: "#dc2626", fontSize: 10 }} />
            <ReferenceLine y={0.01} stroke="#d97706" strokeDasharray="4 4" label={{ value: "0.01% (FLT3-ITD)", position: "insideTopRight", fill: "#d97706", fontSize: 10 }} />
            <ReferenceLine y={0.001} stroke="#0284c7" strokeDasharray="4 4" label={{ value: "0.001% (qPCR)", position: "insideTopRight", fill: "#0284c7", fontSize: 10 }} />
            <Line
              type="monotone"
              dataKey="plotValue"
              stroke="#0f766e"
              strokeWidth={2.5}
              dot={{ r: 5, fill: "#0f766e" }}
              activeDot={{ r: 7 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
})()}

      {chartPts.length > 0 && (
        <div className="sub-card">
          <h3>Gráfico de Cinética MRD (escala log₁₀)</h3>
          <div style={{ overflowX: "auto" }}>
            <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", maxWidth: 720, height: "auto" }}>
              {yTicks.map((t) => {
                const y = yFor(t);
                const lbl = t === -4 ? "≤10⁻⁴%" : `${Math.pow(10, t)}%`;
                return (
                  <g key={t}>
                    <line x1={padL} x2={W - padR} y1={y} y2={y} stroke="var(--border)" strokeDasharray="3,3" />
                    <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10" fill="var(--text-muted)">{lbl}</text>
                  </g>
                );
              })}

              {chartPts.length > 1 && (
                <polyline fill="none" stroke="var(--primary)" strokeWidth="2.5" points={polyline} />
              )}

              {chartPts.map((p, i) => {
                const cx = xFor(i);
                const cy = yFor(getLog10(p.num));
                return (
                  <g key={p.id}>
                    <circle cx={cx} cy={cy} r="5" fill="var(--primary)" />
                    <text x={cx} y={H - 10} textAnchor="middle" fontSize="10" fill="var(--text-muted)">
                      {p.timepoint || p.date}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
          <span className="field-note">Los valores indetectables (0) se grafican en el piso visual de ≤10⁻⁴%.</span>
        </div>
      )}

      {sorted.length === 0 ? (
        <p className="field-note">Sin registros cargados aún. Agrega un punto aquí o envíalo desde el Módulo 4.</p>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table>
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Momento</th>
                <th>Tejido</th>
                <th>Resp. Hem.</th>
                <th>Valor</th>
                <th>Categoría</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((pt) => (
                <tr key={pt.id}>
                  <td>{pt.date}</td>
                  <td>{pt.timepoint || "—"}</td>
                  <td>{pt.tissue || "MO"}</td>
                  <td>{pt.hemaResponse || "RC"}</td>
                  <td><strong>{pt.value}</strong></td>
                  <td>{pt.category || "—"}</td>
                  <td>
                    <button type="button" className="btn" onClick={() => handleDelete(pt.id)} title="Eliminar">
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}