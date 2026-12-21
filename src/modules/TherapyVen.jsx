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

      <div className="result-box">
        <div className="result-label">Dosis Recomendada de Venetoclax</div>
        <div className="result-value">{result.venDose}</div>
        <div style={{ fontSize: "0.84rem", marginTop: 4 }}>{result.venNote}</div>
      </div>
    </>
  );
}