import { useState, useEffect, useRef } from "react";
import ICC2022, { evaluateICC2022 } from "./modules/ICC2022.jsx";
import ELN2024, { evaluateELN2024 } from "./modules/ELN2024.jsx";
import TherapyVen, { evaluateTherapy } from "./modules/TherapyVen.jsx";
import MRD2025 from "./modules/MRD2025.jsx";
import MRDKinetics from "./modules/MRDKinetics.jsx";
import AlloTPH, { evaluateTPH } from "./modules/AlloTPH.jsx";
import {
  collection,
  addDoc,
  updateDoc,
  getDocs,
  deleteDoc,
  doc,
  serverTimestamp,
  query,
  orderBy,
} from "firebase/firestore";
import { db, ensureAuth } from "./firebase.js";
import PrintableReport from "./components/PrintableReport.jsx";

const THEME_STORAGE_KEY = "themeMode"; // "system" | "light" | "dark"

const THEMES = [
  { id: "blue", color: "#1d4ed8", label: "Azul" },
  { id: "teal", color: "#0f766e", label: "Verde azulado" },
  { id: "indigo", color: "#4338ca", label: "Índigo" },
  { id: "crimson", color: "#be123c", label: "Carmesí" },
  { id: "slate", color: "#0f172a", label: "Pizarra" },
];

const MODULES = [
  { id: "icc", nav: "1. Diagnóstico ICC 2022", title: "1. Diagnóstico y Clasificación Jerárquica (ICC 2022)", sub: "Integración morfológica, citogenética y molecular." },
  { id: "eln", nav: "2. Riesgo ELN 2024 / 2022", title: "2. Estratificación de Riesgo ELN 2024 / 2022", sub: "Clasificación para esquemas no intensivos (ELN 2024) e intensivos." },
  { id: "therapy", nav: "3. Terapia, Fitness & Venetoclax", title: "3. Terapia, Fitness, Riesgo Infeccioso y Venetoclax", sub: "Definición FIT vs. UNFIT, riesgo infeccioso y ajuste por inhibidores CYP3A4." },
  { id: "mrd", nav: "4. Evaluación MRD (ELN 2025)", title: "4. Evaluación y Seguimiento de MRD (ELN 2025)", sub: "Técnica recomendada, tejido óptimo y cronograma de vigilancia." },
  { id: "kinetics", nav: "5. Cinética Longitudinal MRD", title: "5. Historial Longitudinal de Cinética MRD", sub: "Registro secuencial por paciente (inicia sin datos precargados)." },
  { id: "tph", nav: "6. Elegibilidad Alo-TPH", title: "6. Elegibilidad para Trasplante Alogénico (Alo-TPH)", sub: "Criterios de Ferrara e índice de comorbilidad de Sorror (HCT-CI)." },
];

const emptyPatient = { id: "", name: "", age: "" };
const emptyICC = {
  blasts: "",
  recurrent: "",
  tp53: false,
  mrGene: false,
  mrCyto: false,
  qualTherapy: false,
  qualMds: false,
  qualMdsMpn: false,
  germlineGenes: [],
};
const emptyELN = {
  tp53: false, flt3Itd: false, nras: false, kras: false,
  npm1: false, idh1: false, idh2: false, ddx41: false,
  e22_cbf: false, e22_npm1: false, e22_cebpa_bzip: false, e22_kmt2a_mllt3: false,
  e22_mr_genes: false, e22_adverse_fusions: false, e22_adverse_cyto: false, e22_flt3_itd: false,
};
const emptyTherapy = {
  fitnessChecks: [],
  infChecks: [],
  infRiskOverride: "auto",
  venCyp: "none",
  venSchedule: "standard",
};
const emptyMRD = {
  subtype: "npm1_wt",
  timepoint: "post_c2",
  tissue: "BM",
  detectable: "",
  value: "",
  ablCopies: "",
  cd45Cells: "",
  hemodilution: false,
};
const emptyTPH = {
  ferraraIds: [],
  sorrorIds: [],
  mrdPositivePreHct: false,
  germlineRisk: false,
  flt3Mutated: false,
};

export default function App() {
  const fileInputRef = useRef(null);
  const [activeTab, setActiveTab] = useState("icc");
  const [theme, setTheme] = useState("blue");
  const [themeMode, setThemeMode] = useState(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) || "system";
    } catch {
      return "system";
    }
  });

  const [patient, setPatient] = useState(emptyPatient);
  const [iccData, setIccData] = useState(emptyICC);
  const [eln2024, setEln2024] = useState(emptyELN);
  const [therapyData, setTherapyData] = useState(emptyTherapy);
  const [mrdData, setMrdData] = useState(emptyMRD);
  const [mrdPoints, setMrdPoints] = useState([]);
  const [tphData, setTphData] = useState(emptyTPH);

  const tphResult = evaluateTPH(tphData);
  const ferraraCount = tphResult.ferraraCount;
  const ferraraLabel = tphResult.ferraraStatus;
  const sorrorScore = tphResult.sorrorScore;

  const [uid, setUid] = useState("Modo local");
  const [cloudCases, setCloudCases] = useState([]);
  const [showCloudModal, setShowCloudModal] = useState(false);
  const [cloudBusy, setCloudBusy] = useState(false);
  const [currentDocId, setCurrentDocId] = useState(null);

  const [caseSearch, setCaseSearch] = useState("");
  const [caseAgeFilter, setCaseAgeFilter] = useState("all"); // "all" | "60plus" | "75plus"
  const [caseMrdFilter, setCaseMrdFilter] = useState("all"); // "all" | "with_mrd" | "no_mrd"
  const [caseSort, setCaseSort] = useState("recent"); // "recent" | "id" | "name"

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const applyTheme = () => {
      const isDark = themeMode === "dark" || (themeMode === "system" && media.matches);
      document.documentElement.classList.toggle("dark", isDark);
      document.documentElement.dataset.themeMode = themeMode;
    };
    applyTheme();
    try {
      localStorage.setItem(THEME_STORAGE_KEY, themeMode);
    } catch {}
    media.addEventListener("change", applyTheme);
    return () => media.removeEventListener("change", applyTheme);
  }, [themeMode]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  const cycleTheme = () => {
    setThemeMode((prev) =>
      prev === "system" ? "dark" : prev === "dark" ? "light" : "system"
    );
  };

  const iccResult = evaluateICC2022(iccData);
  const elnLabel = evaluateELN2024(eln2024).short;
  const therapyResult = evaluateTherapy(therapyData);
  const fitnessLabel = therapyResult.fitness;
  const infLabel = `Inf. ${therapyResult.infRisk}`;
  const lastMrd =
    mrdPoints.length > 0
      ? `${mrdPoints[mrdPoints.length - 1].value} (${mrdPoints[mrdPoints.length - 1].timepoint || mrdPoints[mrdPoints.length - 1].date})`
      : "Sin registros";

  const currentIndex = MODULES.findIndex((m) => m.id === activeTab);
  const currentModule = MODULES[currentIndex];
  const nextModule = MODULES[currentIndex + 1];

  const clearCase = () => {
    setCurrentDocId(null);
    setPatient({ ...emptyPatient });
    setIccData({ ...emptyICC, germlineGenes: [] });
    setEln2024({ ...emptyELN });
    setTherapyData({ ...emptyTherapy, fitnessChecks: [], infChecks: [] });
    setMrdData({ ...emptyMRD });
    setMrdPoints([]);
    setTphData({ ...emptyTPH, ferraraIds: [], sorrorIds: [] });
  };

  const handleSaveCloud = async () => {
    setCloudBusy(true);
    try {
      const user = await ensureAuth();
      setUid(user.uid.slice(0, 10) + "...");

      const payload = {
        uid: user.uid,
        updatedAt: serverTimestamp(),
        patient,
        iccData,
        eln2024,
        therapyData,
        mrdData,
        mrdPoints,
        tphData,
      };

      if (currentDocId) {
        await updateDoc(doc(db, "cases", currentDocId), payload);
        alert("Cambios guardados en el caso existente.");
      } else {
        const ref = await addDoc(collection(db, "cases"), payload);
        setCurrentDocId(ref.id);
        alert("Nuevo caso guardado en la nube.");
      }
    } catch (err) {
      alert("Error al guardar en la nube: " + err.message);
    } finally {
      setCloudBusy(false);
    }
  };

  const handleLoadCloudCase = (c) => {
    setCurrentDocId(c.docId);
    if (c.patient) setPatient(c.patient);
    if (c.iccData) setIccData(c.iccData);
    if (c.eln2024) setEln2024(c.eln2024);
    if (c.therapyData) setTherapyData(c.therapyData);
    if (c.mrdData) setMrdData(c.mrdData);
    if (c.mrdPoints) setMrdPoints(c.mrdPoints);
    if (c.tphData) setTphData(c.tphData);
    setShowCloudModal(false);
  };

  const handleDeleteCloudCase = async (docId) => {
    if (!confirm("¿Eliminar este caso de la nube?")) return;
    setCloudBusy(true);
    try {
      await deleteDoc(doc(db, "cases", docId));
      setCloudCases((prev) => prev.filter((x) => x.docId !== docId));
      if (currentDocId === docId) setCurrentDocId(null);
    } catch (err) {
      alert("Error al eliminar el caso: " + err.message);
    } finally {
      setCloudBusy(false);
    }
  };

  const handleOpenCloud = async () => {
    setCloudBusy(true);
    try {
      const user = await ensureAuth();
      setUid(user.uid.slice(0, 10) + "...");
      const q = query(collection(db, "cases"), orderBy("updatedAt", "desc"));
      const snap = await getDocs(q);
      setCloudCases(snap.docs.map((d) => ({ docId: d.id, ...d.data() })));
      setShowCloudModal(true);
    } catch (err) {
      alert("Error al cargar casos: " + err.message);
    } finally {
      setCloudBusy(false);
    }
  };

  const handleBackupJSON = () => {
    const data = {
      patient,
      iccData,
      eln2024,
      therapyData,
      mrdData,
      mrdPoints,
      tphData,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `LMA_${patient.id || "caso"}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleLoadJSON = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const d = JSON.parse(reader.result);
        setCurrentDocId(null);
        if (d.patient) setPatient({ ...emptyPatient, ...d.patient });
        if (d.iccData) setIccData({ ...emptyICC, ...d.iccData });
        if (d.eln2024) setEln2024({ ...emptyELN, ...d.eln2024 });
        if (d.therapyData) setTherapyData({ ...emptyTherapy, ...d.therapyData });
        if (d.mrdData) setMrdData({ ...emptyMRD, ...d.mrdData });
        if (Array.isArray(d.mrdPoints)) setMrdPoints(d.mrdPoints);
        if (d.tphData) setTphData({ ...emptyTPH, ...d.tphData });
      } catch {
        alert("El archivo JSON no tiene un formato válido.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const filteredCloudCases = [...cloudCases]
  .filter((c) => {
    const q = caseSearch.trim().toLowerCase();
    const id = String(c.patient?.id || "").toLowerCase();
    const name = String(c.patient?.name || "").toLowerCase();
    const age = Number(c.patient?.age);
    const hasMrd =
      (Array.isArray(c.mrdPoints) && c.mrdPoints.length > 0) ||
      Boolean(c.mrdData?.value) ||
      c.mrdData?.detectable === "undetectable";

    if (q && !id.includes(q) && !name.includes(q)) return false;

    if (caseAgeFilter === "60plus" && (Number.isNaN(age) || age < 60)) return false;
    if (caseAgeFilter === "75plus" && (Number.isNaN(age) || age < 75)) return false;

    if (caseMrdFilter === "with_mrd" && !hasMrd) return false;
    if (caseMrdFilter === "no_mrd" && hasMrd) return false;

    return true;
  })
  .sort((a, b) => {
    if (caseSort === "id") {
      return String(a.patient?.id || "").localeCompare(String(b.patient?.id || ""));
    }
    if (caseSort === "name") {
      return String(a.patient?.name || "").localeCompare(String(b.patient?.name || ""));
    }
    const ta = a.updatedAt?.seconds ?? 0;
    const tb = b.updatedAt?.seconds ?? 0;
    return tb - ta;
  });
  return (
    <div className="app-shell">
      <header className="top-header">
        <div className="brand-row">
          <div className="brand-badge">LMA</div>
          <div>
            <h1>Guía Clínica de LMA</h1>
            <p>ICC 2022 • ELN 2024 • Venetoclax • MRD 2025 • Alo-TPH (Ferrara/Sorror)</p>
          </div>
        </div>

        <div className="toolbar-row">
          <div className="theme-pill" title="Cambiar color de la plantilla">
            {THEMES.map((t) => (
              <button
                key={t.id}
                className={`color-dot ${theme === t.id ? "active" : ""}`}
                style={{ backgroundColor: t.color }}
                aria-label={t.label}
                onClick={() => setTheme(t.id)}
              />
            ))}
          </div>

          <button type="button" className="btn" onClick={cycleTheme}>
            Tema:{" "}
            {themeMode === "system"
              ? "Auto (dispositivo)"
              : themeMode === "dark"
              ? "Oscuro"
              : "Claro"}
          </button>

          <button type="button" className="btn" onClick={handleSaveCloud} disabled={cloudBusy}>
            <span className="status-dot" />{" "}
            {currentDocId ? "Actualizar Caso" : "Guardar en Nube"}
          </button>
          <button type="button" className="btn" onClick={handleBackupJSON}>
            Backup JSON
          </button>
          <button type="button" className="btn" onClick={() => fileInputRef.current?.click()}>
            Cargar JSON
          </button>
          <input ref={fileInputRef} type="file" accept=".json" hidden onChange={handleLoadJSON} />
          <button type="button" className="btn btn-primary" onClick={() => window.print()}>
            Imprimir PDF Resumen
          </button>
        </div>
      </header>

      <section className="patient-card">
        <div className="patient-fields">
          <div className="field" style={{ minWidth: 180 }}>
            <label>ID / Historia Paciente</label>
            <input
              placeholder="Ej. HC-001234"
              value={patient.id}
              onChange={(e) => setPatient({ ...patient, id: e.target.value })}
            />
          </div>
          <div className="field" style={{ minWidth: 220, flex: 1 }}>
            <label>Nombre / Iniciales</label>
            <input
              placeholder="Sin datos precargados"
              value={patient.name}
              onChange={(e) => setPatient({ ...patient, name: e.target.value })}
            />
          </div>
          <div className="field" style={{ width: 110 }}>
            <label>Edad (años)</label>
            <input
              type="number"
              placeholder="--"
              value={patient.age}
              onChange={(e) => setPatient({ ...patient, age: e.target.value })}
            />
          </div>
        </div>
        <div className="patient-actions">
          <button type="button" className="btn" onClick={handleOpenCloud} disabled={cloudBusy}>
            Ver Casos Nube
          </button>
          <button type="button" className="btn btn-danger-outline" onClick={clearCase}>
            Limpiar Caso
          </button>
        </div>
      </section>

      <div className="layout-grid">
        <aside className="sidebar">
          <nav className="side-card">
            {MODULES.map((m) => (
              <button
                key={m.id}
                type="button"
                className={`nav-item ${activeTab === m.id ? "active" : ""}`}
                onClick={() => setActiveTab(m.id)}
              >
                {m.nav}
              </button>
            ))}
          </nav>

          <section className="side-card">
            <div className="summary-title">Resumen del Caso</div>
            <div className="summary-row">
              <span>Clasificación ICC 2022:</span>
              <strong>{iccResult}</strong>
            </div>
            <div className="summary-row">
              <span>Riesgo ELN 2024 (No-Int.):</span>
              <strong>{elnLabel}</strong>
            </div>
            <div className="summary-row">
              <span>Fitness / Riesgo Infeccioso:</span>
              <strong>{fitnessLabel} / {infLabel}</strong>
            </div>
            <div className="summary-row">
              <span>Último MRD:</span>
              <strong>{lastMrd}</strong>
            </div>
            <div className="summary-row">
              <span>Ferrara / Sorror (HCT-CI):</span>
              <strong>{ferraraCount} crit. ({ferraraLabel}) | HCT-CI: {sorrorScore} pts</strong>
            </div>
            <div className="summary-uid">UID Sesión: {uid}</div>
          </section>
        </aside>

        <main className="module-panel">
          <div className="module-head">
            <div>
              <h2>{currentModule.title}</h2>
              <p>{currentModule.sub}</p>
            </div>
            <span className="module-pill">Módulo {currentIndex + 1} / {MODULES.length}</span>
          </div>

          {activeTab === "icc" && <ICC2022 data={iccData} onChange={setIccData} />}
          {activeTab === "eln" && <ELN2024 data={eln2024} onChange={setEln2024} />}
          {activeTab === "therapy" && <TherapyVen data={therapyData} onChange={setTherapyData} />}
          {activeTab === "mrd" && (
            <MRD2025
              data={mrdData}
              onChange={setMrdData}
              onAddToKinetics={(newPoint) =>
                setMrdPoints((prev) => [...prev, newPoint])
              }
            />
          )}
          {activeTab === "kinetics" && <MRDKinetics points={mrdPoints} onChange={setMrdPoints} />}
          {activeTab === "tph" && <AlloTPH data={tphData} onChange={setTphData} />}

          {nextModule && (
            <div className="panel-footer">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setActiveTab(nextModule.id)}
              >
                Siguiente: {nextModule.nav.replace(/^\d+\.\s*/, "")} →
              </button>
            </div>
          )}
        </main>
      </div>

      {showCloudModal && (
  <div
    style={{
      position: "fixed",
      inset: 0,
      background: "rgba(0,0,0,0.45)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      zIndex: 50,
      padding: 16,
    }}
  >
    <div
      className="module-panel"
      style={{ width: "100%", maxWidth: 680, maxHeight: "82vh", overflowY: "auto" }}
    >
      <div className="module-head">
        <h3>
          Casos Guardados en la Nube ({filteredCloudCases.length}/{cloudCases.length})
        </h3>
        <button type="button" className="btn" onClick={() => setShowCloudModal(false)}>
          Cerrar
        </button>
      </div>

      <div className="grid-2" style={{ marginBottom: 12 }}>
        <div className="field">
          <label>Buscar por ID / HC o nombre</label>
          <input
            placeholder="Ej. HC-001234 o iniciales..."
            value={caseSearch}
            onChange={(e) => setCaseSearch(e.target.value)}
          />
        </div>

        <div className="field">
          <label>Ordenar por</label>
          <select value={caseSort} onChange={(e) => setCaseSort(e.target.value)}>
            <option value="recent">Más recientes</option>
            <option value="id">ID / Historia (A–Z)</option>
            <option value="name">Nombre (A–Z)</option>
          </select>
        </div>

        <div className="field">
          <label>Edad</label>
          <select value={caseAgeFilter} onChange={(e) => setCaseAgeFilter(e.target.value)}>
            <option value="all">Todas las edades</option>
            <option value="60plus">≥ 60 años</option>
            <option value="75plus">≥ 75 años</option>
          </select>
        </div>

        <div className="field">
          <label>Seguimiento MRD</label>
          <select value={caseMrdFilter} onChange={(e) => setCaseMrdFilter(e.target.value)}>
            <option value="all">Todos</option>
            <option value="with_mrd">Con registro MRD</option>
            <option value="no_mrd">Sin registro MRD</option>
          </select>
        </div>
      </div>

      {(caseSearch || caseAgeFilter !== "all" || caseMrdFilter !== "all") && (
        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 10 }}>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setCaseSearch("");
              setCaseAgeFilter("all");
              setCaseMrdFilter("all");
            }}
          >
            Limpiar filtros
          </button>
        </div>
      )}

      {filteredCloudCases.length === 0 ? (
        <p className="field-note">
          {cloudCases.length === 0
            ? "Aún no hay casos guardados."
            : "No hay casos que coincidan con los filtros seleccionados."}
        </p>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table>
            <thead>
              <tr>
                <th>ID / Historia</th>
                <th>Nombre</th>
                <th>Edad</th>
                <th>MRD</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filteredCloudCases.map((c) => {
                const ptsCount = Array.isArray(c.mrdPoints) ? c.mrdPoints.length : 0;
                const mrdTag =
                  ptsCount > 0
                    ? `${ptsCount} reg.`
                    : c.mrdData?.detectable === "undetectable"
                    ? "Neg."
                    : c.mrdData?.value
                    ? c.mrdData.value
                    : "—";

                return (
                  <tr key={c.docId}>
                    <td><strong>{c.patient?.id || "—"}</strong></td>
                    <td>{c.patient?.name || "Sin nombre"}</td>
                    <td>{c.patient?.age || "—"}</td>
                    <td>{mrdTag}</td>
                    <td style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => handleLoadCloudCase(c)}
                      >
                        Cargar
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger-outline"
                        disabled={cloudBusy}
                        onClick={() => handleDeleteCloudCase(c.docId)}
                      >
                        Eliminar
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  </div>
)}

{(caseSearch || caseAgeFilter !== "all" || caseMrdFilter !== "all") && (
  <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 10 }}>
    <button
      type="button"
      className="btn"
      onClick={() => {
        setCaseSearch("");
        setCaseAgeFilter("all");
        setCaseMrdFilter("all");
      }}
    >
      Limpiar filtros
    </button>
  </div>
)}

{filteredCloudCases.length === 0 ? (
  <p className="field-note">
    {cloudCases.length === 0
      ? "Aún no hay casos guardados."
      : "No hay casos que coincidan con los filtros seleccionados."}
  </p>
) : (
  <div style={{ overflowX: "auto" }}>
    <table>
      <thead>
        <tr>
          <th>ID / Historia</th>
          <th>Nombre</th>
          <th>Edad</th>
          <th>MRD</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        {filteredCloudCases.map((c) => {
          const ptsCount = Array.isArray(c.mrdPoints) ? c.mrdPoints.length : 0;
          const mrdTag =
            ptsCount > 0
              ? `${ptsCount} reg.`
              : c.mrdData?.detectable === "undetectable"
              ? "Neg."
              : c.mrdData?.value
              ? c.mrdData.value
              : "—";

          return (
            <tr key={c.docId}>
              <td><strong>{c.patient?.id || "—"}</strong></td>
              <td>{c.patient?.name || "Sin nombre"}</td>
              <td>{c.patient?.age || "—"}</td>
              <td>{mrdTag}</td>
              <td style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => handleLoadCloudCase(c)}
                >
                  Cargar
                </button>
                <button
                  type="button"
                  className="btn btn-danger-outline"
                  disabled={cloudBusy}
                  onClick={() => handleDeleteCloudCase(c.docId)}
                >
                  Eliminar
                </button>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  </div>
)}
    </div>
  );
}