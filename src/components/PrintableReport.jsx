import { evaluateICC2022 } from "../modules/ICC2022.jsx";
import { evaluateELN2024 } from "../modules/ELN2024.jsx";
import { evaluateTherapy } from "../modules/TherapyVen.jsx";
import { evaluateMRD } from "../modules/MRD2025.jsx";
import { evaluateKinetics } from "../modules/MRDKinetics.jsx";
import { evaluateTPH } from "../modules/AlloTPH.jsx";

export default function PrintableReport({
  patient,
  iccData,
  eln2024,
  therapyData,
  mrdData,
  mrdPoints,
  tphData,
}) {
  const icc = evaluateICC2022(iccData);
  const eln = evaluateELN2024(eln2024);
  const therapy = evaluateTherapy ? evaluateTherapy(therapyData) : null;
  const mrd = evaluateMRD(mrdData);
  const kinetics = evaluateKinetics(mrdPoints);
  const tph = evaluateTPH(tphData);

  const today = new Date().toLocaleDateString("es-PE", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="print-only">
      <div className="print-header">
        <div>
          <h1 style={{ margin: 0, fontSize: "18pt", color: "#0f172a" }}>
            Informe Clínico Integrado — LMA
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: "9.5pt", color: "#475569" }}>
            ICC 2022 • ELN 2024/2022 • Fitness/Venetoclax • MRD ELN 2025 • Alo-TPH
          </p>
        </div>
        <div style={{ textAlign: "right", fontSize: "9pt", color: "#475569" }}>
          <div><strong>Fecha:</strong> {today}</div>
          <div><strong>ID / HC:</strong> {patient.id || "—"}</div>
        </div>
      </div>

      <section className="print-section">
        <h2>Datos del Paciente</h2>
        <div className="print-grid">
          <div><strong>Nombre:</strong> {patient.name || "—"}</div>
          <div><strong>Edad:</strong> {patient.age ? `${patient.age} años` : "—"}</div>
          <div><strong>Sexo:</strong> {patient.sex || "—"}</div>
          <div><strong>ECOG:</strong> {patient.ecog ?? "—"}</div>
        </div>
      </section>

      <section className="print-section">
        <h2>1. Clasificación Diagnóstica (ICC 2022)</h2>
        <div className="print-grid">
          <div><strong>Blastos:</strong> {iccData.blasts !== "" ? `${iccData.blasts}%` : "—"}</div>
          <div><strong>Subtipo / Entidad:</strong> {icc?.diagnosis || icc?.category || iccData.entity || "Revisar módulo"}</div>
          {iccData.germlineGenes?.length > 0 && (
            <div><strong>Predisposición germinal:</strong> {iccData.germlineGenes.join(", ")}</div>
          )}
        </div>
      </section>

      <section className="print-section">
        <h2>2. Estratificación de Riesgo (ELN 2024 / 2022)</h2>
        <div className="print-grid">
          <div><strong>Categoría de riesgo:</strong> {eln?.risk || eln?.category || "—"}</div>
          <div><strong>Detalle:</strong> {eln?.summary || eln?.note || "—"}</div>
        </div>
      </section>

      <section className="print-section">
        <h2>3. Terapia, Fitness y Venetoclax</h2>
        <div className="print-grid">
          <div><strong>Condición / Fitness:</strong> {therapy?.fitness || "—"}</div>
          <div><strong>Esquema sugerido:</strong> {therapy?.regimen || "—"}</div>
          <div><strong>Dosis Venetoclax (CYP3A4):</strong> {therapy?.venDose || "—"}</div>
          <div><strong>Nota CYP3A4:</strong> {therapy?.venNote || "—"}</div>
        </div>
      </section>

      <section className="print-section">
        <h2>4. Evaluación MRD Actual (ELN 2025)</h2>
        <div className="print-grid">
          <div><strong>Subtipo / Técnica:</strong> {mrd.subtype.label} ({mrd.subtype.assay})</div>
          <div><strong>Momento:</strong> {mrdData.timepoint}</div>
          <div><strong>Tejido:</strong> {mrdData.tissue === "PB" ? "Sangre periférica (SP)" : "Médula ósea (MO)"}</div>
          <div><strong>Valor:</strong> {mrdData.detectable === "undetectable" ? "Indetectable" : (mrdData.value || "—")}</div>
          <div><strong>Categoría cualitativa:</strong> {mrd.category}</div>
          <div><strong>Conducta sugerida:</strong> {mrd.action}</div>
        </div>
        {mrd.qualityAlert && (
          <p className="print-alert"><strong>Calidad preanalítica:</strong> {mrd.qualityAlert}</p>
        )}
      </section>

      <section className="print-section">
        <h2>5. Cinética Longitudinal MRD</h2>
        <p style={{ margin: "0 0 6px", fontSize: "9.5pt" }}>
          <strong>Estado cinético:</strong> {kinetics.status} — {kinetics.detail}
        </p>
        {mrdPoints.length === 0 ? (
          <p style={{ fontSize: "9pt", color: "#64748b" }}>Sin registros longitudinales cargados.</p>
        ) : (
          <table className="print-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Momento</th>
                <th>Tejido</th>
                <th>Resp. Hem.</th>
                <th>Valor</th>
                <th>Categoría</th>
              </tr>
            </thead>
            <tbody>
              {[...mrdPoints]
                .sort((a, b) => (a.date || "").localeCompare(b.date || ""))
                .map((pt) => (
                  <tr key={pt.id}>
                    <td>{pt.date}</td>
                    <td>{pt.timepoint || "—"}</td>
                    <td>{pt.tissue || "MO"}</td>
                    <td>{pt.hemaResponse || "RC"}</td>
                    <td><strong>{pt.value}</strong></td>
                    <td>{pt.category || "—"}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="print-section">
        <h2>6. Elegibilidad para Alo-TPH (Ferrara / Sorror)</h2>
        <div className="print-grid">
          <div><strong>Ferrara:</strong> {tph.ferraraCount} criterios ({tph.ferraraStatus})</div>
          <div><strong>Sorror (HCT-CI):</strong> {tph.sorrorScore} pts — Riesgo {tph.riskGroup}</div>
          <div><strong>Acondicionamiento sugerido:</strong> {tph.conditioning}</div>
          <div><strong>MRD+ pre-AloTPH:</strong> {tphData.mrdPositivePreHct ? "Sí" : "No"}</div>
          <div><strong>Riesgo germinal:</strong> {tphData.germlineRisk ? "Sí" : "No"}</div>
          <div><strong>Mutación FLT3:</strong> {tphData.flt3Mutated ? "Sí" : "No"}</div>
        </div>
      </section>
    </div>
  );
}