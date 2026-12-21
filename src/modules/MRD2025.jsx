import { useState } from "react";
const MFC_QUALITY_CRITERIA = [
  {
    id: "B6_time",
    label: "Muestra procesada en ≤3 días, sin diluir y a temperatura ambiente controlada (viabilidad documentada).",
    ref: "B6",
  },
  {
    id: "B7_hemodilution",
    label: "Evaluación de hemodilución incluida para calificar el resultado de médula ósea.",
    ref: "B7",
  },
  {
    id: "B10_cells",
    label: "Adquisición de ≥500 000 células CD45+ de MO (estándar para definir negatividad <0.01%).",
    ref: "B10",
  },
  {
    id: "B3_panel",
    label: "Estrategia integrada LAIP + DfN con marcadores núcleo (CD34, CD117, CD45, CD33, CD13, CD56, CD7, HLA-DR).",
    ref: "B3",
  },
  {
    id: "B8_validation",
    label: "Ensayo validado con cálculo de LOD/LOQ y participación en control de calidad externo.",
    ref: "B8",
  },
  {
    id: "B9_reporting",
    label: "Reportado como % de células LAIP-/DfN+ sobre el total de células CD45+ (con exclusión de dobletes y control temporal).",
    ref: "B9",
  },
  {
    id: "B5_chip",
    label: "Considerados controles de médula en regeneración y posibles falsos positivos por CHIP/SMD de bajo riesgo.",
    ref: "B4/B5",
  },
  {
    id: "B11_lsc",
    label: "(Opcional) Tubo separado para LSC (CD45, CD34, CD38, CD45RA, CD123, CLEC12A) con ≥1 millón de células CD45+.",
    ref: "B11",
  },
];
const SUBTYPES = [
  {
    id: "npm1_wt",
    label: "mutNPM1 (qPCR cDNA mutNPM1/ABL1)",
    assay: "qPCR",
    tissue: "SP tras 2 ciclos / pre-AloTPH; MO al EOT",
    followUp: "SP cada 4–6 semanas por 24 meses o MO cada 3 meses por ≥24 meses",
  },
  {
    id: "runx1",
    label: "RUNX1::RUNX1T1 (CBF-AML, qPCR)",
    assay: "qPCR",
    tissue: "MO basal obligatorio; MO tras 2 ciclos y EOT",
    followUp: "SP cada 4–6 semanas preferido durante los primeros 12 meses",
  },
  {
    id: "cbfb",
    label: "CBFB::MYH11 (CBF-AML, qPCR)",
    assay: "qPCR",
    tissue: "MO basal obligatorio; MO tras 2 ciclos y EOT",
    followUp: "SP cada 4–6 semanas preferido durante los primeros 12 meses",
  },
  {
    id: "pml_rara",
    label: "PML::RARA (APL, qPCR)",
    assay: "qPCR",
    tissue: "MO al EOT (no se recomienda SP en seguimiento)",
    followUp: "Solo si MRD+ al EOT o LPA de alto riesgo tratada con quimioterapia",
  },
  {
    id: "flt3_itd",
    label: "FLT3-ITD (UHS-NGS, LOD 10⁻⁴–10⁻⁵ VAF)",
    assay: "UHS-NGS",
    tissue: "MO > SP (tras 2 ciclos, pre-AloTPH, EOT y seguimiento)",
    followUp: "SP o MO (considerar mantenimiento post-AloTPH con inhibidor FLT3)",
  },
  {
    id: "cebpa",
    label: "CEBPA bZIP in-frame (MFC-MRD)",
    assay: "MFC",
    tissue: "MO tras 2 ciclos de quimioterapia intensiva",
    followUp: "En evaluación (recomendación B13)",
  },
  {
    id: "other_mfc",
    label: "Otros subtipos con LAIP / DfN (MFC-MRD)",
    assay: "MFC",
    tissue: "MO (primer aspirado ≤5 mL)",
    followUp: "MO cada 3 meses por 12 meses post-AloTPH o en seguimiento",
  },
];

export function evaluateMRD(data) {
  const subtype = SUBTYPES.find((s) => s.id === data.subtype) || SUBTYPES[0];
  const val = data.value === "" ? null : parseFloat(data.value);
  const timepoint = data.timepoint || "post_c2";
  const tissue = data.tissue || "BM";
  const ablCopies = data.ablCopies === "" ? null : Number(data.ablCopies);
  const cd45Cells = data.cd45Cells === "" ? null : Number(data.cd45Cells);

  let category = "Sin evaluar";
  let short = "Sin evaluar";
  let cls = "result-box";
  let action = "Ingresa los parámetros del ensayo para clasificar la respuesta MRD.";
  let qualityAlert = "";

  if (subtype.assay === "qPCR") {
    if (ablCopies !== null && ablCopies < 10000) {
      qualityAlert = "Calidad insuficiente: <10,000 copias de ABL1 (óptimo ≥30,000).";
    }

    if (data.detectable === "undetectable") {
      category = "Óptima (MRD Negativa)";
      short = "Óptima";
      cls = "alert-ok";
      action = "Continuar tratamiento/seguimiento planificado según riesgo ELN basal.";
    } else if (data.detectable === "detectable" && val !== null && !isNaN(val)) {
      if (subtype.id === "npm1_wt") {
        if (timepoint === "post_c2") {
          if (val < 0.001) {
            category = "Óptima (Negativa <0.001%)"; short = "Óptima"; cls = "alert-ok";
            action = "Bajo riesgo de recaída; continuar plan terapéutico.";
          } else {
            category = "Advertencia / Warning (MRD-LL o positiva)"; short = "Warning"; cls = "alert-warn";
            action = "Continuar plan (incluido Alo-TPH si indicado) y vigilar estrechamente.";
          }
        } else if (timepoint === "eot") {
          if (val < 0.001) {
            category = "Óptima (Negativa <0.001%)"; short = "Óptima"; cls = "alert-ok";
            action = "Continuar seguimiento habitual.";
          } else if (val < 0.1) {
            category = "Advertencia / Warning (MRD-LL 0.001–<0.1%)"; short = "Warning"; cls = "alert-warn";
            action = "Repetir MRD en ~4 semanas para vigilar cinética.";
          } else {
            category = "Alto riesgo de falla / Recaída MRD (≥0.1%)"; short = "Alto riesgo"; cls = "alert-danger";
            action = val >= 1
              ? "Riesgo inminente (≥1% en MO): considerar intervención urgente sin esperar confirmación."
              : "Confirmar en ≤4 semanas en SP y MO; considerar intervención temprana / Alo-TPH.";
          }
        } else {
          const threshold = tissue === "PB" ? 0.01 : 0.1;
          if (val < 0.001) {
            category = "Óptima (Negativa)"; short = "Óptima"; cls = "alert-ok";
            action = "Continuar seguimiento en intervalos regulares.";
          } else if (val < threshold) {
            category = "Advertencia / Warning (MRD-LL)"; short = "Warning"; cls = "alert-warn";
            action = "Repetir MRD en ~4 semanas.";
          } else {
            category = "Recaída MRD"; short = "Recaída MRD"; cls = "alert-danger";
            action = tissue === "BM" && val >= 1
              ? "Riesgo inminente (≥1% en MO): considerar intervención urgente."
              : "Confirmar en ≤4 semanas en SP y MO; valorar intervención temprana.";
          }
        }
      } else if (subtype.id === "runx1" || subtype.id === "cbfb") {
        if (val < 0.001) {
          category = "Óptima (Negativa <0.001%)"; short = "Óptima"; cls = "alert-ok";
          action = "Bajo riesgo de recaída; continuar seguimiento.";
        } else if (val >= 0.1) {
          category = "Alto riesgo de falla / Recaída MRD (≥0.1%)"; short = "Alto riesgo"; cls = "alert-danger";
          action = "Confirmar en ≤4 semanas en SP y MO (o verificar reducción <3-log desde basal).";
        } else {
          category = "Advertencia / Warning (MRD-LL)"; short = "Warning"; cls = "alert-warn";
          action = "Repetir MRD en ~4 semanas; comparar con nivel basal (objetivo ≥3-log de reducción).";
        }
      } else if (subtype.id === "pml_rara") {
        if (val < 0.001) {
          category = "Óptima (Negativa)"; short = "Óptima"; cls = "alert-ok";
          action = "No requiere seguimiento rutinario si fue tratado con ATO.";
        } else if (timepoint === "eot") {
          category = "Advertencia / Warning (MRD+ al EOT)"; short = "Warning"; cls = "alert-warn";
          action = "No es falla definitiva al EOT; repetir MO para documentar estabilidad o negativización.";
        } else {
          category = "Recaída MRD (PML::RARA)"; short = "Recaída MRD"; cls = "alert-danger";
          action = "No existe nivel seguro en seguimiento. Confirmar en ≤4 semanas y considerar intervención inmediata.";
        }
      }
    }
  } else if (subtype.assay === "UHS-NGS") {
    if (data.detectable === "undetectable" || (val !== null && val < 0.01)) {
      category = "Óptima (<LOD)"; short = "Óptima"; cls = "alert-ok";
      action = "Continuar plan terapéutico y seguimiento.";
    } else if (data.detectable === "detectable" || (val !== null && val >= 0.01)) {
      category = "Alto riesgo / Positiva (≥LOD)"; short = "Positiva"; cls = "alert-danger";
      action = "No hay categoría 'warning' para FLT3-ITD UHS-NGS. Riesgo alto de recaída; valorar Alo-TPH / inhibidor FLT3.";
    }
  } else if (subtype.assay === "MFC") {
    if (cd45Cells !== null && cd45Cells < 500000) {
      qualityAlert = "Muestra insuficiente para negatividad: se requieren ≥500,000 células CD45+ (LOQ 0.01% = 50 células; LOD 0.004% = 20 células).";
    }
    if (data.hemodilution) {
      qualityAlert = (qualityAlert ? qualityAlert + " " : "") + "Posible hemodilución o viabilidad comprometida (procesar ≤3 días).";
    }
    if (val !== null && !isNaN(val)) {
      if (val < 0.01) {
        category = "Óptima (Negativa <0.01%)"; short = "Óptima"; cls = "alert-ok";
        action = "Continuar tratamiento/seguimiento planificado.";
      } else if (val < 0.1) {
        category = "Advertencia / Warning (MRD-LL 0.01–<0.1%)"; short = "Warning"; cls = "alert-warn";
        action = "Vigilar estrechamente; considerar repetir en 2–4 semanas (descartar regeneración/CHIP).";
      } else {
        category = "Alto riesgo / Positiva (≥0.1%)"; short = "Positiva"; cls = "alert-danger";
        action = "Considerar intervención urgente o acondicionamiento mieloablativo (MAC) si es candidato a Alo-TPH.";
      }
    }
  }

  return { subtype, category, short, cls, action, qualityAlert };
}

export default function MRD2025({ data, onChange, onAddToKinetics }) {
  const update = (patch) => onChange({ ...data, ...patch });
  const r = evaluateMRD(data);
  
  const [mfcChecks, setMfcChecks] = useState({});
  const toggleMfcCheck = (id) =>
  setMfcChecks((prev) => ({ ...prev, [id]: !prev[id] }));
  const coreCriteria = MFC_QUALITY_CRITERIA.filter((c) => c.id !== "B11_lsc");
  const checkedCoreCount = coreCriteria.filter((c) => mfcChecks[c.id]).length;
  const isQualityOptimal = checkedCoreCount === coreCriteria.length;

  return (
    <>
      <div className="grid-2">
        <div className="field">
          <label>Subtipo molecular / Técnica</label>
          <select value={data.subtype} onChange={(e) => update({ subtype: e.target.value })}>
            {SUBTYPES.map((s) => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </select>
        </div>

        <div className="field">
          <label>Momento de evaluación</label>
          <select value={data.timepoint} onChange={(e) => update({ timepoint: e.target.value })}>
            <option value="post_c2">Post-2 ciclos / Pre-AloTPH</option>
            <option value="eot">Fin de tratamiento (EOT)</option>
            <option value="followup">Seguimiento</option>
          </select>
        </div>
      </div>

      <div className="result-box">
        <div className="result-label">Guía de Tejido y Frecuencia ({r.subtype.assay})</div>
        <div style={{ fontSize: "0.88rem" }}>
          <div><strong>Tejido óptimo:</strong> {r.subtype.tissue}</div>
          <div><strong>Cronograma:</strong> {r.subtype.followUp}</div>
        </div>
      </div>

      <div className="sub-card">
        <h3>Interpretación Cuantitativa y Calidad de Muestra</h3>
        <div className="grid-2">
          <div className="field">
            <label>Tejido evaluado</label>
            <select value={data.tissue} onChange={(e) => update({ tissue: e.target.value })}>
              <option value="BM">Médula ósea (MO)</option>
              <option value="PB">Sangre periférica (SP)</option>
            </select>
          </div>

          <div className="field">
            <label>Valor MRD (% / ratio)</label>
            <input
              type="number"
              step="0.0001"
              min="0"
              placeholder="Ej. 0.05"
              value={data.value}
              onChange={(e) => update({ value: e.target.value })}
            />
          </div>

          {r.subtype.assay !== "MFC" && (
            <div className="field">
              <label>Resultado cualitativo</label>
              <select value={data.detectable} onChange={(e) => update({ detectable: e.target.value })}>
                <option value="">Seleccionar...</option>
                <option value="undetectable">
                  {r.subtype.assay === "qPCR" ? "Indetectable (CT ≥40 en ≥2/3 réplicas)" : "< LOD"}
                </option>
                <option value="detectable">
                  {r.subtype.assay === "qPCR" ? "Detectable (CT <40 en ≥2/3 réplicas)" : "≥ LOD"}
                </option>
              </select>
            </div>
          )}

          {r.subtype.assay === "qPCR" && (
            <div className="field">
              <label>Copias de ABL1 (mín. 10,000; óptimo ≥30,000)</label>
              <input
                type="number"
                placeholder="Ej. 35000"
                value={data.ablCopies}
                onChange={(e) => update({ ablCopies: e.target.value })}
              />
            </div>
          )}

          {r.subtype.assay === "MFC" && (
            <div className="field">
              <label>Células CD45+ adquiridas (mín. 500,000)</label>
              <input
                type="number"
                placeholder="Ej. 600000"
                value={data.cd45Cells}
                onChange={(e) => update({ cd45Cells: e.target.value })}
              />
            </div>
          )}
        </div>

        {r.subtype.assay === "MFC" && (
          <label className="check-row" style={{ marginTop: 6 }}>
            <input
              type="checkbox"
              checked={!!data.hemodilution}
              onChange={(e) => update({ hemodilution: e.target.checked })}
            />
            <span>Reportar posible hemodilución o viabilidad comprometida (procesamiento &gt;3 días)</span>
          </label>
        )}
      </div>

      {r.qualityAlert && (
        <div className="alert-warn">
          <strong>Alerta de Calidad Preanalítica:</strong> {r.qualityAlert}
        </div>
      )}

      <div className={r.cls}>
        <strong>Respuesta MRD Cualitativa (ELN 2025): {r.category}</strong>
        <div style={{ fontSize: "0.84rem", marginTop: 4 }}>{r.action}</div>
      </div>

      <button
  type="button"
  onClick={() => {
    if (!onAddToKinetics) return;
    onAddToKinetics({
      id: Date.now(),
      date: new Date().toISOString().slice(0, 10),
      timepoint: data?.timepoint || "Seguimiento",
      tissue: data?.tissue || "MO",
      technique: data?.technique || "qPCR",
      value: data?.value ?? "",
      qualitative: data?.qualitative || "",
    });
  }}
  style={{
    marginTop: "12px",
    padding: "9px 14px",
    borderRadius: "8px",
    border: "none",
    background: "#0f766e",
    color: "#ffffff",
    fontWeight: 600,
    fontSize: "0.88rem",
    cursor: "pointer",
  }}
>
  + Cargar resultado al historial (Cinética MRD)
</button>
    <div
  style={{
    marginTop: "16px",
    padding: "14px 16px",
    borderRadius: "10px",
    border: `1px solid ${isQualityOptimal ? "#16a34a" : "#cbd5e1"}`,
    background: isQualityOptimal ? "#f0fdf4" : "#f8fafc",
  }}
>
  <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "8px", marginBottom: "10px" }}>
    <strong style={{ fontSize: "0.96rem", color: "#0f172a" }}>
      Checklist de calidad preanalítica MFC-MRD (ELN-DAVID 2025)
    </strong>
    <span style={{ fontSize: "0.82rem", fontWeight: 600, padding: "3px 10px", borderRadius: "999px", background: isQualityOptimal ? "#dcfce7" : "#e2e8f0", color: isQualityOptimal ? "#166534" : "#334155" }}>
      {checkedCoreCount}/{coreCriteria.length} criterios clave {isQualityOptimal ? "✓ Óptimo" : "en revisión"}
    </span>
  </div>
  <div style={{ display: "grid", gap: "6px", fontSize: "0.86rem", color: "#1e293b" }}>
    {MFC_QUALITY_CRITERIA.map((item) => (
      <label key={item.id} style={{ display: "flex", alignItems: "flex-start", gap: "8px", cursor: "pointer", lineHeight: 1.4 }}>
        <input type="checkbox" checked={!!mfcChecks[item.id]} onChange={() => toggleMfcCheck(item.id)} style={{ marginTop: "3px" }} />
        <span><strong>[{item.ref}]</strong> {item.label}</span>
      </label>
    ))}
  </div>
</div>
      {onAddToHistory && (
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <button
            type="button"
            className="btn btn-primary"
            disabled={data.value === "" && data.detectable !== "undetectable"}
            onClick={() =>
              onAddToHistory({
                id: Date.now(),
                date: new Date().toISOString().slice(0, 10),
                timepoint: data.timepoint === "post_c2" ? "Post-C2 / Pre-AloTPH" : data.timepoint === "eot" ? "EOT" : "Seguimiento",
                tissue: data.tissue === "PB" ? "SP" : "MO",
                value: data.detectable === "undetectable" ? "0 (Indetectable)" : data.value,
                category: r.short,
                subtype: r.subtype.label,
              })
            }
          >
            + Cargar al Historial MRD
          </button>
          <div
  style={{
    marginTop: "20px",
    padding: "14px 16px",
    borderRadius: "10px",
    border: "1px solid #cbd5e1",
    background: "#f8fafc",
  }}
>
  <h3 style={{ margin: "0 0 10px", fontSize: "1rem", color: "#0f172a" }}>
    Comparación de técnicas MRD (ELN-DAVID 2025)
  </h3>
  <div style={{ overflowX: "auto" }}>
    <table
      style={{
        width: "100%",
        borderCollapse: "collapse",
        fontSize: "0.86rem",
        textAlign: "left",
      }}
    >
      <thead>
        <tr style={{ background: "#e2e8f0", color: "#0f172a" }}>
          <th style={{ padding: "8px", border: "1px solid #cbd5e1" }}>Técnica</th>
          <th style={{ padding: "8px", border: "1px solid #cbd5e1" }}>Sensibilidad / LOD</th>
          <th style={{ padding: "8px", border: "1px solid #cbd5e1" }}>Dianas / Uso principal</th>
          <th style={{ padding: "8px", border: "1px solid #cbd5e1" }}>Muestra y seguimiento</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td style={{ padding: "8px", border: "1px solid #cbd5e1" }}>
            <strong>MFC-MRD</strong><br />(LAIP / DfN)
          </td>
          <td style={{ padding: "8px", border: "1px solid #cbd5e1" }}>
            LOD 0.004% (20 cél.)<br />LOQ 0.01% (50 cél.)<br /><em>≥500 000 cél. CD45+</em>
          </td>
          <td style={{ padding: "8px", border: "1px solid #cbd5e1" }}>
            ~90% de las LMA; útil en <em>CEBPA</em> bZIP, <em>KMT2A</em>, riesgo intermedio/adverso sin marcador molecular.
          </td>
          <td style={{ padding: "8px", border: "1px solid #cbd5e1" }}>
            <strong>BM</strong> (1.er aspirado ≤5 mL). Seguimiento cada 3 meses por 12 meses post-AloTPH.
          </td>
        </tr>
        <tr>
          <td style={{ padding: "8px", border: "1px solid #cbd5e1" }}>
            <strong>RT-qPCR</strong>
          </td>
          <td style={{ padding: "8px", border: "1px solid #cbd5e1" }}>
            10⁻⁴ a 10⁻⁵<br />(<em>PML::RARA</em> puede no alcanzar 0.001%)
          </td>
          <td style={{ padding: "8px", border: "1px solid #cbd5e1" }}>
            <em>mutNPM1</em>, <em>RUNX1::RUNX1T1</em>, <em>CBFB::MYH11</em>, <em>PML::RARA</em>, <em>KMT2A</em>.
          </td>
          <td style={{ padding: "8px", border: "1px solid #cbd5e1" }}>
            <em>mutNPM1</em>: PB post-C2, BM al EOT.<br />CBF: BM preferido. Seguimiento hasta 24 meses.
          </td>
        </tr>
        <tr>
          <td style={{ padding: "8px", border: "1px solid #cbd5e1" }}>
            <strong>dPCR</strong>
          </td>
          <td style={{ padding: "8px", border: "1px solid #cbd5e1" }}>
            10⁻⁴ a 10⁻⁵
          </td>
          <td style={{ padding: "8px", border: "1px solid #cbd5e1" }}>
            Alternativa validada a qPCR para <em>mutNPM1</em> (reducción ≥4-log en cDNA PB o 0.01% en DNA PB post-C2).
          </td>
          <td style={{ padding: "8px", border: "1px solid #cbd5e1" }}>
            PB o BM (puntos de corte aún en validación adicional).
          </td>
        </tr>
        <tr>
          <td style={{ padding: "8px", border: "1px solid #cbd5e1" }}>
            <strong>UHS-NGS</strong>
          </td>
          <td style={{ padding: "8px", border: "1px solid #cbd5e1" }}>
            10⁻⁴ a 10⁻⁵ (VAF)<br /><em>LOD mínimo ≥0.01%</em>
          </td>
          <td style={{ padding: "8px", border: "1px solid #cbd5e1" }}>
            Recomendada para <strong>FLT3-ITD</strong> (post-C2, pre-AloTPH, EOT y seguimiento). Requiere ≥500 ng DNA.
          </td>
          <td style={{ padding: "8px", border: "1px solid #cbd5e1" }}>
            <strong>BM &gt; PB</strong> post-C2/pre-AloTPH y EOT. Seguimiento 24 meses post-AloTPH.
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</div>
<div
  style={{
    marginTop: "16px",
    padding: "14px 16px",
    borderRadius: "10px",
    border: `1px solid ${isQualityOptimal ? "#16a34a" : "#cbd5e1"}`,
    background: isQualityOptimal ? "#f0fdf4" : "#f8fafc",
  }}
>
  <div
    style={{
      display: "flex",
      flexWrap: "wrap",
      justifyContent: "space-between",
      alignItems: "center",
      gap: "8px",
      marginBottom: "10px",
    }}
  >
    <strong style={{ fontSize: "0.96rem", color: "#0f172a" }}>
      Checklist de calidad preanalítica MFC-MRD (ELN-DAVID 2025)
    </strong>
    <span
      style={{
        fontSize: "0.82rem",
        fontWeight: 600,
        padding: "3px 10px",
        borderRadius: "999px",
        background: isQualityOptimal ? "#dcfce7" : "#e2e8f0",
        color: isQualityOptimal ? "#166534" : "#334155",
      }}
    >
      {checkedCoreCount}/{coreCriteria.length} criterios clave{" "}
      {isQualityOptimal ? "✓ Óptimo" : "en revisión"}
    </span>
  </div>

  <div style={{ display: "grid", gap: "6px", fontSize: "0.86rem", color: "#1e293b" }}>
    {MFC_QUALITY_CRITERIA.map((item) => (
      <label
        key={item.id}
        style={{
          display: "flex",
          alignItems: "flex-start",
          gap: "8px",
          cursor: "pointer",
          lineHeight: 1.4,
        }}
      >
        <input
          type="checkbox"
          checked={!!mfcChecks[item.id]}
          onChange={() => toggleMfcCheck(item.id)}
          style={{ marginTop: "3px" }}
        />
        <span>
          <strong>[{item.ref}]</strong> {item.label}
        </span>
      </label>
    ))}
  </div>
</div>
        </div>
      )}
    </>
  );
}