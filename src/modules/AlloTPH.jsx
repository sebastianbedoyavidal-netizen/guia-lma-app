const FERRARA_CRITERIA = [
  { id: "age75", label: "Edad > 75 años" },
  { id: "cardiac", label: "Comorbilidad cardíaca severa (FEVI < 50% o insuficiencia cardíaca grave)" },
  { id: "pulm", label: "Comorbilidad pulmonar severa (DLCO ≤ 65%, VEF1 ≤ 65% o disnea en reposo)" },
  { id: "renal", label: "Comorbilidad renal (diálisis o creatinina > 2.0 mg/dL / depuración reducida)" },
  { id: "hepatic", label: "Comorbilidad hepática (cirrosis o bilirrubina/transaminasas muy elevadas)" },
  { id: "infection", label: "Infección activa resistente a tratamiento antiinfeccioso" },
  { id: "cognitive", label: "Deterioro cognitivo severo" },
  { id: "ecog", label: "Estado funcional ECOG ≥ 3 (no relacionado con la leucemia)" },
  { id: "other", label: "Otra comorbilidad incompatible con quimioterapia intensiva / Alo-TPH" },
];

const SORROR_ITEMS = [
  { id: "arrhythmia", label: "Arritmia (FA/flutter, síndrome del seno enfermo, arritmia ventricular)", pts: 1 },
  { id: "cardiac", label: "Cardiopatía (coronariopatía, ICC, IAM, FEVI ≤ 50%)", pts: 1 },
  { id: "ibd", label: "Enfermedad inflamatoria intestinal (Crohn o colitis ulcerosa)", pts: 1 },
  { id: "dm", label: "Diabetes mellitus (con tratamiento activo)", pts: 1 },
  { id: "cvd", label: "Enfermedad cerebrovascular (AIT o ACV previo)", pts: 1 },
  { id: "psych", label: "Trastorno psiquiátrico (depresión o ansiedad en tratamiento)", pts: 1 },
  { id: "mild_hep", label: "Hepatopatía leve (hepatitis crónica, bilirrubina > LSN–1.5× o AST/ALT > LSN–2.5×)", pts: 1 },
  { id: "obesity", label: "Obesidad (IMC > 35 kg/m²)", pts: 1 },
  { id: "infection", label: "Infección activa al ingreso que requiere tratamiento", pts: 1 },
  { id: "rheum", label: "Enfermedad reumatológica (LES, AR, polimiositis, etc.)", pts: 2 },
  { id: "pud", label: "Úlcera péptica que requirió tratamiento", pts: 2 },
  { id: "mod_renal", label: "Insuficiencia renal moderada/severa (Cr > 2 mg/dL, diálisis o trasplante previo)", pts: 2 },
  { id: "mod_pulm", label: "Compromiso pulmonar moderado (DLCO y/o VEF1 66–80% o disnea con esfuerzo leve)", pts: 2 },
  { id: "solid_tumor", label: "Tumor sólido previo (excluye cáncer de piel no melanoma)", pts: 3 },
  { id: "heart_valve", label: "Valvulopatía (excepto prolapso mitral)", pts: 3 },
  { id: "sev_pulm", label: "Compromiso pulmonar severo (DLCO y/o VEF1 ≤ 65% o disnea en reposo)", pts: 3 },
  { id: "sev_hep", label: "Hepatopatía moderada/severa (cirrosis, bilirrubina > 1.5× LSN o AST/ALT > 2.5× LSN)", pts: 3 },
];

export function evaluateTPH(data) {
  const ferraraIds = data.ferraraIds || [];
  const sorrorIds = data.sorrorIds || [];

  const ferraraCount = ferraraIds.length;
  const ferraraStatus = ferraraCount === 0 ? "FIT" : ferraraCount <= 2 ? "UNFIT" : "FRAIL";

  const sorrorScore = SORROR_ITEMS
    .filter((item) => sorrorIds.includes(item.id))
    .reduce((acc, item) => acc + item.pts, 0);

  let conditioning = "Evaluar mieloablativo (MAC) según edad (18–65 años) y estado de MRD pre-trasplante.";
  let riskGroup = "Bajo (0 pts)";
  let cls = "alert-ok";

  if (sorrorScore >= 3) {
    riskGroup = "Alto (≥3 pts)";
    conditioning = "Considerar acondicionamiento de intensidad reducida (RIC) o no mieloablativo para reducir mortalidad no relacionada con recaída (NRM).";
    cls = "alert-danger";
  } else if (sorrorScore >= 1) {
    riskGroup = "Intermedio (1–2 pts)";
    conditioning = "Evaluar MAC vs. RIC balanceando edad, comorbilidades y positividad de MRD pre-TPH.";
    cls = "alert-warn";
  }

  return { ferraraCount, ferraraStatus, sorrorScore, riskGroup, conditioning, cls };
}

export default function AlloTPH({ data, onChange }) {
  const update = (patch) => onChange({ ...data, ...patch });

  const toggleItem = (field, id) => {
    const current = data[field] || [];
    const next = current.includes(id)
      ? current.filter((x) => x !== id)
      : [...current, id];
    update({ [field]: next });
  };

  const r = evaluateTPH(data);

  return (
    <>
      <div className="sub-card">
        <h3>1. Criterios de Ferrara (Elegibilidad Funcional)</h3>
        <span className="field-note">
          0 criterios = FIT | 1–2 criterios = UNFIT | ≥3 criterios = FRAIL.
        </span>
        <div className="grid-2" style={{ marginTop: 8 }}>
          {FERRARA_CRITERIA.map((c) => (
            <label key={c.id} className="check-row">
              <input
                type="checkbox"
                checked={(data.ferraraIds || []).includes(c.id)}
                onChange={() => toggleItem("ferraraIds", c.id)}
              />
              <span>{c.label}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="sub-card">
        <h3>2. Índice de Comorbilidad de Sorror (HCT-CI)</h3>
        <span className="field-note">
          Selecciona las comorbilidades presentes para calcular el puntaje ponderado.
        </span>
        <div className="grid-2" style={{ marginTop: 8 }}>
          {SORROR_ITEMS.map((item) => (
            <label key={item.id} className="check-row">
              <input
                type="checkbox"
                checked={(data.sorrorIds || []).includes(item.id)}
                onChange={() => toggleItem("sorrorIds", item.id)}
              />
              <span>
                {item.label} <strong>(+{item.pts})</strong>
              </span>
            </label>
          ))}
        </div>
      </div>

      <div className="sub-card">
        <h3>3. Factores Pre-Trasplante y Donante</h3>
        <div className="grid-2">
          <label className="check-row">
            <input
              type="checkbox"
              checked={!!data.mrdPositivePreHct}
              onChange={(e) => update({ mrdPositivePreHct: e.target.checked })}
            />
            <span>MRD positiva pre-AloTPH</span>
          </label>
          <label className="check-row">
            <input
              type="checkbox"
              checked={!!data.germlineRisk}
              onChange={(e) => update({ germlineRisk: e.target.checked })}
            />
            <span>Sospecha/confirmación de predisposición germinal</span>
          </label>
          <label className="check-row">
            <input
              type="checkbox"
              checked={!!data.flt3Mutated}
              onChange={(e) => update({ flt3Mutated: e.target.checked })}
            />
            <span>LMA con mutación FLT3 (evaluar mantenimiento post-AloTPH)</span>
          </label>
        </div>
      </div>

      <div className={r.cls}>
        <strong>
          Ferrara: {r.ferraraCount} crit. ({r.ferraraStatus}) | Sorror (HCT-CI): {r.sorrorScore} pts — Riesgo {r.riskGroup}
        </strong>
        <div style={{ fontSize: "0.84rem", marginTop: 4 }}>
          <strong>Acondicionamiento sugerido:</strong> {r.conditioning}
        </div>
      </div>

      {data.mrdPositivePreHct && (
        <div className="result-box">
          <div className="result-label">Nota Clínica: MRD Positiva Pre-AloTPH</div>
          <div style={{ fontSize: "0.85rem" }}>
            La positividad de MRD pre-trasplante <strong>no contraindica</strong> el Alo-TPH. Si el paciente es elegible, considerar acondicionamiento <strong>mieloablativo (MAC)</strong>, dado que reduce el riesgo de recaída frente a RIC.
          </div>
        </div>
      )}

      {data.germlineRisk && (
        <div className="alert-warn">
          <strong>Selección de Donante (Predisposición Germinal):</strong> Evitar utilizar donantes familiares emparentados que porten la variante germinal deletérea.
        </div>
      )}

      {data.flt3Mutated && (
        <div className="alert-ok">
          <strong>Estrategia Post-AloTPH (FLT3+):</strong> Considerar terapia de mantenimiento con inhibidor de FLT3 (ej. <strong>sorafenib</strong> o <strong>gilteritinib</strong>) para reducir el riesgo de recaída.
        </div>
      )}
    </>
  );
}