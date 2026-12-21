import { useState } from "react";
const FITNESS_CRITERIA = [
  { id: "age75", label: "Edad ≥75 años" },
  { id: "ecog2", label: "Estado funcional ECOG ≥2" },
  { id: "cardio", label: "Comorbilidad cardíaca o pulmonar severa" },
  { id: "organ", label: "Disfunción renal o hepática significativa" },
  { id: "comorbid", label: "Múltiples comorbilidades / fragilidad geriátrica" },
];

const INFECTIOUS_CRITERIA = [
  { id: "ic", label: "Quimioterapia intensiva (7+3, FLAG-IDA, CPX-351)" },
  { id: "neutro", label: "Neutropenia profunda prolongada esperada (>7–10 días)" },
  { id: "prior_inf", label: "Infección fúngica/bacteriana grave previa o actual" },
  { id: "mucositis", label: "Mucositis severa o catéter venoso central de larga duración" },
];

export function evaluateTherapy(data) {
  const fitnessChecks = data.fitnessChecks || [];
  const infChecks = data.infChecks || [];
  const fitness = fitnessChecks.length > 0 ? "UNFIT" : "FIT";
  const infRisk = infChecks.length >= 1 || data.infRiskOverride === "alto" ? "Alto" : "Estándar";

  let venDose = "400 mg VO c/24 h (ramp-up: D1: 100 mg → D2: 200 mg → D3+: 400 mg).";
  let venNote = "Sin inhibidor de CYP3A4 concomitante.";

  if (data.venCyp === "moderate") {
    venDose = "200 mg VO c/24 h (ramp-up: D1: 50 mg → D2: 100 mg → D3+: 200 mg).";
    venNote = "Inhibidor moderado de CYP3A4 (ej. fluconazol, isavuconazol, ciprofloxacino): reducir 50%.";
  } else if (data.venCyp === "strong_other") {
    venDose = "100 mg VO c/24 h (ramp-up: D1: 10 mg → D2: 20 mg → D3: 50 mg → D4+: 100 mg/día).";
    venNote = "Inhibidor fuerte de CYP3A4 (ej. voriconazol): reducir 75%.";
  } else if (data.venCyp === "strong_posa") {
    venDose = "70 mg VO c/24 h (ramp-up: D1: 10 mg → D2: 20 mg → D3: 50 mg → D4+: 70 mg/día).";
    venNote = "Posaconazol (inhibidor fuerte de CYP3A4): usar 70 mg/día desde el D4 en adelante.";
  }

  return { fitness, infRisk, venDose, venNote };
}

export default function TherapyVen({ data, onChange }) {
  const update = (patch) => onChange({ ...data, ...patch });

  const toggleItem = (field, id) => {
    const current = data[field] || [];
    const next = current.includes(id)
      ? current.filter((x) => x !== id)
      : [...current, id];
    update({ [field]: next });
  };

  const result = evaluateTherapy(data);
  const TARGETED_THERAPIES = {
  "FLT3-ITD": {
    label: "FLT3-ITD mutado",
    fit: "7+3 + quizartinib (QuANTUM-First: mOS 32 vs 15 meses) o midostaurina (RATIFY: mOS 75 vs 26 meses), seguido de consolidación y mantenimiento.",
    unfit: "HMA + venetoclax (evaluar riesgo molecular) o en recaída/refractario (R/R): gilteritinib 120 mg VO/día.",
    note: "En post-AloTPH, mantenimiento con sorafenib (independiente de MRD) o gilteritinib (beneficio si MRD+ FLT3-ITD por UHS-NGS pre o día +30 post-AloTPH, MORPHO). Quizartinib también aprobado en mantenimiento post-quimio intensiva.",
  },
  "FLT3-TKD": {
    label: "FLT3-TKD mutado",
    fit: "7+3 + midostaurina (RATIFY: incluye FLT3-ITD y FLT3-TKD). Quizartinib solo aplica para FLT3-ITD.",
    unfit: "HMA + venetoclax; en R/R considerar gilteritinib 120 mg VO/día.",
    note: "Verificar subtipo exacto (ITD vs TKD) antes de elegir el inhibidor de FLT3.",
  },
  IDH1: {
    label: "IDH1 mutado",
    fit: "7+3 estándar; en R/R o no candidatos a intensiva: ivosidenib 500 mg VO/día.",
    unfit: "Azacitidina + ivosidenib (AGILE: mOS 24.0–29.3 meses vs 7.9 meses con AZA/placebo; favorable si TP53wt).",
    note: "Vigilar síndrome de diferenciación y prolongación de QT con ivosidenib.",
  },
  IDH2: {
    label: "IDH2 mutado",
    fit: "7+3 estándar; en R/R considerar enasidenib 100 mg VO/día.",
    unfit: "Azacitidina + venetoclax (perfil favorable en ELN 2024 menos intensivo si FLT3-ITDneg, NRAS/KRASwt y TP53wt).",
    note: "Enasidenib puede provocar síndrome de diferenciación; vigilar leucocitosis e hiperbilirrubinemia.",
  },
  NPM1: {
    label: "NPM1 mutado",
    fit: "7+3 estándar (riesgo favorable si FLT3-ITDneg). Monitoreo estrecho de MRD por RT-qPCR/dPCR.",
    unfit: "Azacitidina + venetoclax (riesgo favorable en ELN 2024 si FLT3-ITDneg, NRAS/KRASwt y TP53wt).",
    note: "Si hay recaída molecular persistente, valorar rescate/puente a Alo-TPH (ej. AZA+VEN).",
  },
  "sAML / t-AML / MR": {
    label: "sAML, t-AML o cambios relacionados a mielodisplasia",
    fit: "CPX-351 (citarabina/daunorrubicina liposomal 5:1): superior a 7+3 en mOS (9 vs 6 meses; SG 5 años 18% vs 10%) y mejor RFS que FLAG-IDA (22.1 vs 8.4 meses).",
    unfit: "HMA + venetoclax.",
    note: "No demostró beneficio frente a 7+3 en SMD previo expuesto a HMA; datos limitados en <60 años.",
  },
  TP53: {
    label: "TP53 mutado",
    fit: "Pronóstico adverso universal. Priorizar ensayos clínicos y evaluar elegibilidad para Alo-TPH.",
    unfit: "Resultados pobres tanto con HMA solo como con HMA + venetoclax; priorizar ensayos clínicos.",
    note: "Presente en el 80–90% de los casos con cariotipo complejo.",
  },
};
const [selectedMutation, setSelectedMutation] = useState("FLT3-ITD");
const targetInfo = TARGETED_THERAPIES[selectedMutation];

  return (
    <>
      <div className="grid-2">
        <div className="sub-card">
          <h3>Calculadora FIT vs. UNFIT</h3>
          <span className="field-note">
            Marca si el paciente presenta alguno de estos criterios para inducción intensiva.
          </span>
          {FITNESS_CRITERIA.map((c) => (
            <label key={c.id} className="check-row">
              <input
                type="checkbox"
                checked={(data.fitnessChecks || []).includes(c.id)}
                onChange={() => toggleItem("fitnessChecks", c.id)}
              />
              <span>{c.label}</span>
            </label>
          ))}
        </div>

        <div className="sub-card">
          <h3>Riesgo Infeccioso (Estándar vs. Alto)</h3>
          <span className="field-note">
            Define la necesidad de profilaxis antifúngica/antibacteriana intensificada.
          </span>
          {INFECTIOUS_CRITERIA.map((c) => (
            <label key={c.id} className="check-row">
              <input
                type="checkbox"
                checked={(data.infChecks || []).includes(c.id)}
                onChange={() => toggleItem("infChecks", c.id)}
              />
              <span>{c.label}</span>
            </label>
          ))}
          <div className="field" style={{ marginTop: 6 }}>
            <label>Ajuste manual de riesgo infeccioso</label>
            <select
              value={data.infRiskOverride || "auto"}
              onChange={(e) => update({ infRiskOverride: e.target.value })}
            >
              <option value="auto">Automático según criterios</option>
              <option value="alto">Forzar Riesgo Alto</option>
            </select>
          </div>
        </div>
      </div>

      <div className={result.fitness === "UNFIT" ? "alert-warn" : "alert-ok"}>
        <strong>Perfil clínico estimado: {result.fitness}</strong>{" | "}
        <strong>Riesgo infeccioso: {result.infRisk}</strong>
        <div style={{ fontSize: "0.83rem", marginTop: 4 }}>
          {result.fitness === "UNFIT"
            ? "Candidato a esquema menos intensivo: HMA (azacitidina o decitabina) + Venetoclax (estándar VIALE-A) o AZA + Ivosidenib si IDH1 mutado."
            : "Candidato a inducción intensiva (ej. 7+3 + midostaurina/quizartinib si FLT3+, o 7+3 + GO en CBF-AML). Considerar esquemas investigacionales VEN + IC o HMA/VEN en grupos seleccionados."}
        </div>
      </div>

      <div className="sub-card">
        <h3>Calculadora de Dosificación e Interacciones de Venetoclax (CYP3A4)</h3>
        <div className="grid-2">
          <div className="field">
            <label>Inhibidor CYP3A4 concomitante</label>
            <select
              value={data.venCyp || "none"}
              onChange={(e) => update({ venCyp: e.target.value })}
            >
              <option value="none">Ninguno</option>
              <option value="moderate">Moderado (fluconazol, isavuconazol, ciprofloxacino)</option>
              <option value="strong_other">Fuerte (voriconazol)</option>
              <option value="strong_posa">Fuerte (posaconazol)</option>
            </select>
          </div>
          <div className="field">
            <label>Esquema de duración de Venetoclax</label>
            <select
              value={data.venSchedule || "standard"}
              onChange={(e) => update({ venSchedule: e.target.value })}
            >
              <option value="standard">Estándar HMA + VEN (ciclo 28 días)</option>
              <option value="7plus7">Abreviado 7+7 (AZA 7d + VEN 7d, menor toxicidad)</option>
              <option value="ic_7d">VEN + Quimioterapia intensiva (rampa 7 días)</option>
            </select>
          </div>
        </div>
      </div>
      <div
  style={{
    marginTop: "16px",
    padding: "14px 16px",
    borderRadius: "10px",
    border: "1px solid #cbd5e1",
    background: "#f8fafc",
  }}
>
  <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "8px", marginBottom: "10px" }}>
    <strong style={{ color: "#0f172a", fontSize: "0.96rem" }}>
      Selector de terapia dirigida por mutación
    </strong>
    <select
      value={selectedMutation}
      onChange={(e) => setSelectedMutation(e.target.value)}
      style={{ padding: "6px 10px", borderRadius: "8px", border: "1px solid #94a3b8", fontSize: "0.9rem" }}
    >
      {Object.entries(TARGETED_THERAPIES).map(([key, item]) => (
        <option key={key} value={key}>
          {item.label}
        </option>
      ))}
    </select>
  </div>

  <div style={{ display: "grid", gap: "8px", fontSize: "0.88rem", color: "#1e293b" }}>
    <div><strong>Candidato a intensiva (Fit):</strong> {targetInfo.fit}</div>
    <div><strong>No intensiva (Unfit) / R/R:</strong> {targetInfo.unfit}</div>
    <div style={{ color: "#475569" }}><strong>Nota clínica:</strong> {targetInfo.note}</div>
  </div>
</div>

            <div
  style={{
    marginTop: "16px",
    padding: "14px 16px",
    borderRadius: "10px",
    border: "1px solid #f59e0b",
    background: "#fffbeb",
    color: "#78350f",
    fontSize: "0.92rem",
  }}
>
  <strong style={{ display: "block", marginBottom: "6px", fontSize: "0.96rem" }}>
    Alerta de esquema Venetoclax: 28 vs 21 vs 14 días (ELN 2022)
  </strong>
  <ul style={{ margin: 0, paddingLeft: "18px", lineHeight: 1.5 }}>
    <li>
      <strong>Ciclo 1 (evaluación precoz D14–21):</strong> Si los blastos en médula ósea son{" "}
      <strong>&lt;5%</strong>, suspender venetoclax hasta por <strong>14 días</strong> para
      permitir recuperación hematológica (≥CRh). Si la neutropenia no recupera tras 7 días de
      suspensión, puede agregarse G-CSF.
    </li>
    <li>
      <strong>Ciclos siguientes (28 → 21 → 14 días):</strong> Ante recuperación tardía de
      recuentos o neutropenia/trombocitopenia grado 4 recurrente de duración{" "}
      <strong>≥7 días</strong>, reducir la duración de venetoclax de <strong>28 a 21 o 14 días</strong>{" "}
      (o incluso menos) y/o ajustar la dosis del HMA/LDAC si hay hipoplasia medular severa.
    </li>
    <li>
      <strong>Riesgo de SLT y rampa inicial:</strong> Realizar rampa de dosis en ciclo 1,
      hidratación, profilaxis hipouricemiante, control electrolítico estricto y citorreducción
      para mantener leucocitos <strong>&lt;25 × 10⁹/L</strong>.
    </li>
  </ul>
</div>

      <div className="result-box">
        <div className="result-label">Dosis Recomendada de Venetoclax</div>
        <div className="result-value">{result.venDose}</div>
        <div style={{ fontSize: "0.84rem", marginTop: 4 }}>{result.venNote}</div>
      </div>
    </>
  );
}