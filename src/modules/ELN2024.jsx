export function evaluateELN2024(data) {
  const { tp53, flt3Itd, nras, kras, npm1, idh1, idh2, ddx41 } = data;

  if (tp53) {
    return {
      category: "Adverso (Beneficio bajo)",
      short: "Adverso",
      cls: "alert-danger",
      detail: "Mutación en TP53 asigna al grupo adverso / de bajo beneficio con terapias menos intensivas.",
    };
  }

  if (flt3Itd || nras || kras) {
    const hits = [flt3Itd && "FLT3-ITD", nras && "NRAS", kras && "KRAS"].filter(Boolean);
    return {
      category: "Intermedio (Beneficio intermedio)",
      short: "Intermedio",
      cls: "alert-warn",
      detail: `Presencia de ${hits.join(", ")} (TP53wt): grupo de beneficio intermedio.`,
    };
  }

  const favs = [npm1 && "NPM1", idh2 && "IDH2", idh1 && "IDH1", ddx41 && "DDX41"].filter(Boolean);
  return {
    category: "Favorable (Beneficio alto)",
    short: "Favorable",
    cls: "alert-ok",
    detail: favs.length > 0
      ? `Favorable por ${favs.join(", ")} sin TP53, FLT3-ITD, NRAS ni KRAS.`
      : "Ausencia de TP53, FLT3-ITD, NRAS y KRAS (incluye otras anomalías citogenéticas/moleculares wt).",
  };
}

export function evaluateELN2022(data) {
  const {
    tp53,
    e22_adverse_cyto,
    e22_mr_genes,
    e22_adverse_fusions,
    e22_flt3_itd,
    e22_kmt2a_mllt3,
    e22_npm1,
    e22_cebpa_bzip,
    e22_cbf,
  } = data;

  // Adverso tiene prioridad (salvo regla específica de MR con subtipos favorables)
  if (tp53 || e22_adverse_cyto || e22_adverse_fusions) {
    return { category: "Adverso", cls: "alert-danger" };
  }
  if (e22_npm1 && !e22_flt3_itd && !e22_adverse_cyto) {
    return { category: "Favorable", cls: "alert-ok" };
  }
  if ((e22_cebpa_bzip || e22_cbf) && !e22_adverse_cyto) {
    return { category: "Favorable", cls: "alert-ok" };
  }
  if (e22_mr_genes) {
    return { category: "Adverso", cls: "alert-danger" };
  }
  if (e22_flt3_itd || e22_kmt2a_mllt3) {
    return { category: "Intermedio", cls: "alert-warn" };
  }
  return { category: "Intermedio", cls: "alert-warn" };
}

export default function ELN2024({ data, onChange }) {
  const update = (patch) => onChange({ ...data, ...patch });

  const r24 = evaluateELN2024(data);
  const r22 = evaluateELN2022(data);

  return (
    <>
      <div className="sub-card">
        <h3>ELN 2024 — Terapias Menos Intensivas (Modelo de 4 genes + Favorable)</h3>
        <span className="field-note">
          Döhner et al., Blood 2024: estratifica en Beneficio alto (Favorable), Intermedio y Bajo (Adverso) para HMA/VEN y esquemas no intensivos.
        </span>

        <div className="grid-2" style={{ marginTop: 8 }}>
          <label className="check-row">
            <input type="checkbox" checked={!!data.tp53} onChange={(e) => update({ tp53: e.target.checked })} />
            <span><strong>TP53 mutado</strong> (Beneficio bajo / Adverso)</span>
          </label>
          <label className="check-row">
            <input type="checkbox" checked={!!data.flt3Itd} onChange={(e) => update({ flt3Itd: e.target.checked })} />
            <span><strong>FLT3-ITD</strong> (Beneficio intermedio)</span>
          </label>
          <label className="check-row">
            <input type="checkbox" checked={!!data.nras} onChange={(e) => update({ nras: e.target.checked })} />
            <span><strong>NRAS mutado</strong> (Beneficio intermedio)</span>
          </label>
          <label className="check-row">
            <input type="checkbox" checked={!!data.kras} onChange={(e) => update({ kras: e.target.checked })} />
            <span><strong>KRAS mutado</strong> (Beneficio intermedio)</span>
          </label>
        </div>

        <div style={{ marginTop: 10 }}>
          <strong style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
            Subtipos favorables adicionales (si son TP53wt y sin FLT3-ITD/NRAS/KRAS):
          </strong>
          <div className="grid-2" style={{ marginTop: 6 }}>
            <label className="check-row">
              <input type="checkbox" checked={!!data.npm1} onChange={(e) => update({ npm1: e.target.checked })} />
              <span>NPM1 mutado</span>
            </label>
            <label className="check-row">
              <input type="checkbox" checked={!!data.idh2} onChange={(e) => update({ idh2: e.target.checked })} />
              <span>IDH2 mutado</span>
            </label>
            <label className="check-row">
              <input type="checkbox" checked={!!data.idh1} onChange={(e) => update({ idh1: e.target.checked })} />
              <span>IDH1 mutado (considerar AZA + Ivosidenib)</span>
            </label>
            <label className="check-row">
              <input type="checkbox" checked={!!data.ddx41} onChange={(e) => update({ ddx41: e.target.checked })} />
              <span>DDX41 mutado</span>
            </label>
          </div>
        </div>
      </div>

      <div className={r24.cls}>
        <strong>Riesgo ELN 2024 (No-Intensivo): {r24.category}</strong>
        <div style={{ fontSize: "0.82rem", marginTop: 3 }}>{r24.detail}</div>
      </div>

      {data.idh1 && !data.tp53 && (
        <div className="result-box">
          <div className="result-label">Nota Terapéutica IDH1mut (ELN 2024)</div>
          <div style={{ fontSize: "0.86rem" }}>
            En pacientes con <strong>IDH1 mutado</strong> no candidatos a quimioterapia intensiva, <strong>Azacitidina + Ivosidenib (AZA/IVO)</strong> es un estándar de tratamiento con mejora en supervivencia global frente a AZA sola.
          </div>
        </div>
      )}

      <div className="sub-card">
        <h3>ELN 2022 — Referencia para Quimioterapia Intensiva</h3>
        <div className="grid-2">
          <label className="check-row">
            <input type="checkbox" checked={!!data.e22_cbf} onChange={(e) => update({ e22_cbf: e.target.checked })} />
            <span>t(8;21) / RUNX1::RUNX1T1 o inv(16)/t(16;16) / CBFB::MYH11</span>
          </label>
          <label className="check-row">
            <input type="checkbox" checked={!!data.e22_npm1} onChange={(e) => update({ e22_npm1: e.target.checked })} />
            <span>NPM1 mutado (sin FLT3-ITD = Favorable)</span>
          </label>
          <label className="check-row">
            <input type="checkbox" checked={!!data.e22_cebpa_bzip} onChange={(e) => update({ e22_cebpa_bzip: e.target.checked })} />
            <span>CEBPA bZIP in-frame (mono o bialélico)</span>
          </label>
          <label className="check-row">
            <input type="checkbox" checked={!!data.e22_kmt2a_mllt3} onChange={(e) => update({ e22_kmt2a_mllt3: e.target.checked })} />
            <span>t(9;11) / MLLT3::KMT2A</span>
          </label>
          <label className="check-row">
            <input type="checkbox" checked={!!data.e22_mr_genes} onChange={(e) => update({ e22_mr_genes: e.target.checked })} />
            <span>Genes MR (ASXL1, BCOR, EZH2, RUNX1, SF3B1, SRSF2, STAG2, U2AF1, ZRSR2)</span>
          </label>
          <label className="check-row">
            <input type="checkbox" checked={!!data.e22_adverse_fusions} onChange={(e) => update({ e22_adverse_fusions: e.target.checked })} />
            <span>Fusiones adversas (t(6;9), KMT2A-r no 9;11, BCR::ABL1, MECOM/inv(3), KAT6A::CREBBP)</span>
          </label>
          <label className="check-row">
            <input type="checkbox" checked={!!data.e22_adverse_cyto} onChange={(e) => update({ e22_adverse_cyto: e.target.checked })} />
            <span>Citogenética adversa (-5/del(5q), -7, -17/abn(17p), cariotipo complejo o monosomal)</span>
          </label>
          <label className="check-row">
            <input type="checkbox" checked={!!data.e22_flt3_itd} onChange={(e) => update({ e22_flt3_itd: e.target.checked })} />
            <span>FLT3-ITD (Intermedio en ELN 2022)</span>
          </label>
        </div>
      </div>

      <div className={r22.cls}>
        <strong>Riesgo ELN 2022 (Intensivo): {r22.category}</strong>
      </div>
    </>
  );
}