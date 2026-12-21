const RECURRENT_OPTIONS = [
  { value: "", label: "Ninguna anomalía recurrente definitoria" },
  { value: "t(15;17)(q24.1;q21.2)/PML::RARA", label: "t(15;17)(q24.1;q21.2) / PML::RARA (o variante RARA)" },
  { value: "t(8;21)(q22;q22.1)/RUNX1::RUNX1T1", label: "t(8;21)(q22;q22.1) / RUNX1::RUNX1T1" },
  { value: "inv(16)/t(16;16)/CBFB::MYH11", label: "inv(16)(p13.1q22) o t(16;16) / CBFB::MYH11" },
  { value: "t(9;11)(p21.3;q23.3)/MLLT3::KMT2A", label: "t(9;11)(p21.3;q23.3) / MLLT3::KMT2A (u otro KMT2A-r)" },
  { value: "t(6;9)(p22.3;q34.1)/DEK::NUP214", label: "t(6;9)(p22.3;q34.1) / DEK::NUP214" },
  { value: "inv(3)/t(3;3)/GATA2, MECOM(EVI1)", label: "inv(3)/t(3;3) / GATA2, MECOM(EVI1) (u otro MECOM-r)" },
  { value: "NPM1 mutado", label: "NPM1 mutado" },
  { value: "CEBPA bZIP in-frame", label: "CEBPA con mutación bZIP in-frame (mono o bialélica)" },
  { value: "bcr_abl1", label: "t(9;22)(q34.1;q11.2) / BCR::ABL1 (requiere ≥20% blastos)" },
  { value: "Otra translocación rara recurrente", label: "Otra rara (ej. KAT6A::CREBBP, NUP98, PRDM16::RPN1)" },
];

const GERMLINE_GENES = [
  { id: "DDX41", group: "Sin trastorno constitucional" },
  { id: "CEBPA", group: "Sin trastorno constitucional" },
  { id: "TP53", group: "Sin trastorno constitucional (Li-Fraumeni)" },
  { id: "RUNX1", group: "Con trastorno plaquetario constitucional" },
  { id: "ANKRD26", group: "Con trastorno plaquetario constitucional" },
  { id: "ETV6", group: "Con trastorno plaquetario constitucional" },
];

export function evaluateICC2022(data) {
  const { blasts, recurrent, tp53, mrGene, mrCyto, qualTherapy, qualMds, qualMdsMpn, germlineGenes = [] } = data;

  if (blasts === "" && !recurrent && !tp53 && !mrGene && !mrCyto) {
    return "Ingrese el porcentaje de blastos y hallazgos genéticos.";
  }

  const b = parseFloat(blasts);
  if (isNaN(b)) return "Ingrese un porcentaje de blastos válido.";

  if (b < 10) {
    return "No cumple umbral ICC 2022 de LMA (<10% blastos en MO o SP).";
  }

  let base = "";
  if (recurrent) {
    if (recurrent === "bcr_abl1") {
      if (b < 20) {
        return "LMC en fase acelerada (BCR::ABL1 con 10–19% de blastos; no aplica MDS/AML).";
      }
      base = "LMA con t(9;22)(q34.1;q11.2)/BCR::ABL1";
    } else {
      base = `LMA con ${recurrent}`;
    }
  } else {
    const prefix = b >= 20 ? "LMA" : "MDS/AML";
    if (tp53) {
      base = `${prefix} con TP53 mutado (VAF ≥10%)`;
    } else if (mrGene) {
      base = `${prefix} con mutaciones relacionadas con mielodisplasia (MR)`;
    } else if (mrCyto) {
      base = `${prefix} con anomalías citogenéticas relacionadas con mielodisplasia (MR)`;
    } else {
      base = `${prefix}, no especificada (NOS)`;
    }
  }

  const qualifiers = [];
  if (qualTherapy) qualifiers.push("relacionada con terapia previa");
  if (qualMds) qualifiers.push("progresión de SMD previo (>3 meses)");
  if (qualMdsMpn) qualifiers.push("progresión de SMD/NMP previo (>3 meses)");
  if (germlineGenes.length > 0) qualifiers.push(`predisposición germinal (${germlineGenes.join(", ")})`);

  return qualifiers.length > 0 ? `${base}, ${qualifiers.join(", ")}` : base;
}

export default function ICC2022({ data, onChange }) {
  const update = (patch) => onChange({ ...data, ...patch });

  const toggleGermline = (gene) => {
    const current = data.germlineGenes || [];
    const next = current.includes(gene)
      ? current.filter((g) => g !== gene)
      : [...current, gene];
    update({ germlineGenes: next });
  };

  const diagnosis = evaluateICC2022(data);
  const showGermlineAlert = (data.germlineGenes || []).length > 0 || data.tp53 || data.recurrent === "CEBPA bZIP in-frame";

  return (
    <>
      <div className="grid-2">
        <div className="field">
          <label style={{ textTransform: "none", fontSize: "0.85rem", color: "var(--text)" }}>
            Porcentaje de blastos en MO o SP (%)
          </label>
          <input
            type="number"
            min="0"
            max="100"
            placeholder="Ej. 25"
            value={data.blasts}
            onChange={(e) => update({ blasts: e.target.value })}
          />
          <span className="field-note">
            Incluye mieloblastos, monoblastos, megacarioblastos, promonocitos (en LMA monocítica/mielomonocítica) y promielocitos en PML::RARA.
          </span>
        </div>

        <div className="field">
          <label style={{ textTransform: "none", fontSize: "0.85rem", color: "var(--text)" }}>
            Anomalía Genética Recurrente (Prioridad Jerárquica 1)
          </label>
          <select
            value={data.recurrent}
            onChange={(e) => update({ recurrent: e.target.value })}
          >
            {RECURRENT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          <span className="field-note">
            Si coexiste con TP53 o genes/citogenética MR, prevalece la anomalía recurrente.
          </span>
        </div>
      </div>

      <div className="grid-2">
        <div className="sub-card">
          <h3>Prioridad Jerárquica 2 a 4</h3>
          <label className="check-row">
            <input
              type="checkbox"
              checked={data.tp53}
              onChange={(e) => update({ tp53: e.target.checked })}
            />
            <span>
              <strong>Mutación somática TP53</strong> (VAF ≥10%, con o sin pérdida del alelo wt).
            </span>
          </label>

          <label className="check-row">
            <input
              type="checkbox"
              checked={data.mrGene}
              onChange={(e) => update({ mrGene: e.target.checked })}
            />
            <span>
              <strong>Mutaciones relacionadas con mielodisplasia (MR):</strong> ASXL1, BCOR, EZH2, RUNX1, SF3B1, SRSF2, STAG2, U2AF1 y/o ZRSR2.
            </span>
          </label>

          <label className="check-row">
            <input
              type="checkbox"
              checked={data.mrCyto}
              onChange={(e) => update({ mrCyto: e.target.checked })}
            />
            <span>
              <strong>Citogenética relacionada con mielodisplasia (MR):</strong> cariotipo complejo (≥3 anomalías no relacionadas; excluye hiperdiploidía con ≥3 trisomías/polisomías sin anomalías estructurales), del(5q)/t(5q)/add(5q), -7/del(7q), +8, del(12p)/t(12p)/add(12p), i(17q), -17/add(17p)/del(17p), del(20q) o idic(X)(q13).
            </span>
          </label>
        </div>

        <div className="sub-card">
          <h3>Calificadores Diagnósticos Adicionales</h3>
          <label className="check-row">
            <input
              type="checkbox"
              checked={data.qualTherapy}
              onChange={(e) => update({ qualTherapy: e.target.checked })}
            />
            <span>Relacionada con terapia previa (quimioterapia, radioterapia o inmunoterapia por neoplasia no mieloide).</span>
          </label>

          <label className="check-row">
            <input
              type="checkbox"
              checked={data.qualMds}
              onChange={(e) => update({ qualMds: e.target.checked })}
            />
            <span>Progresión de SMD previo (confirmado &gt;3 meses antes).</span>
          </label>

          <label className="check-row">
            <input
              type="checkbox"
              checked={data.qualMdsMpn}
              onChange={(e) => update({ qualMdsMpn: e.target.checked })}
            />
            <span>Progresión de SMD/NMP previo (confirmado &gt;3 meses antes).</span>
          </label>

          <div style={{ marginTop: 6 }}>
            <strong style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
              Predisposición germinal (ICC 2022):
            </strong>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginTop: 6 }}>
              {GERMLINE_GENES.map((g) => (
                <label key={g.id} className="check-row" title={g.group}>
                  <input
                    type="checkbox"
                    checked={(data.germlineGenes || []).includes(g.id)}
                    onChange={() => toggleGermline(g.id)}
                  />
                  <span>{g.id}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="result-box">
        <div className="result-label">Diagnóstico ICC 2022 Sugerido</div>
        <div className="result-value">{diagnosis}</div>
      </div>

      {showGermlineAlert && (
        <div className="alert-warn">
          <strong>Alerta de Predisposición Germinal (ICC 2022 / ELN 2025):</strong> Las variantes germinales deben confirmarse en tejido no hematopoyético (ej. cultivo de fibroblastos de piel o folículos pilosos). No usar mutaciones germinales ni CHIP (DNMT3A, TET2, ASXL1) como marcadores de MRD en remisión ni pre-AloTPH.
        </div>
      )}
    </>
  );
}