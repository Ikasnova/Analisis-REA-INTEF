import React, { useState } from 'react';
import FileUploader from './components/FileUploader';
import AuditResultCard from './components/AuditResultCard';
import { parseElpFile } from './utils/elpParser';
import { auditContent } from './services/geminiService';
import { AuditReport, UploadState, Language } from './types';
import { translations } from './utils/translations';

function App() {
  const [language, setLanguage] = useState<Language | null>(null);
  const [auditReport, setAuditReport] = useState<AuditReport | null>(null);
  const [xmlCache, setXmlCache] = useState<string | null>(null);
  const [appState, setAppState] = useState<UploadState>({
    isUploading: false,
    isProcessing: false,
    progress: 0,
    error: null,
  });
  const [isPrinting, setPrinting] = useState(false);

  // Palette
  const colors = {
    dark: '#2C3E50',
    blueGrey: '#6080a3',
    turquoise: '#3eb7ae',
    cat1: '#277cd4', 
    cat2: '#e67e22', 
    cat3: '#8e44ad',
    deepPurple: '#6b46c1'
  };

  const CATEGORIES = [
    {
      id: 'cat1',
      titleEs: 'CATEGORÍA 1: ASPECTOS PEDAGÓGICOS (3 Criterios / 20 Ítems)',
      titleEu: '1. KATEGORIA: ALDERDI PEDAGOGIKOAK (3 Irizpide / 20 Item)',
      color: colors.cat1,
      range: [1, 2, 3] 
    },
    {
      id: 'cat2',
      titleEs: 'CATEGORÍA 2: ASPECTOS DE DISEÑO (4 Criterios / 17 Ítems)',
      titleEu: '2. KATEGORIA: DISEINU ALDERDIAK (4 Irizpide / 17 Item)',
      color: colors.cat2,
      range: [4, 5, 6, 7]
    },
    {
      id: 'cat3',
      titleEs: 'CATEGORÍA 3: ASPECTOS TÉCNICOS (3 Criterios / 12 Ítems)',
      titleEu: '3. KATEGORIA: ALDERDI TEKNIKOAK (3 Irizpide / 12 Item)',
      color: colors.cat3,
      range: [8, 9, 10]
    }
  ];

  const handleFileProcessing = async (file: File) => {
    if (!language) return;

    setAppState({ isUploading: true, isProcessing: true, progress: 10, error: null });
    setAuditReport(null);
    setXmlCache(null);

    try {
      setAppState(prev => ({ ...prev, progress: 30 }));
      const xmlContent = await parseElpFile(file);
      setXmlCache(xmlContent);
      
      setAppState(prev => ({ ...prev, progress: 60 }));
      // Standard analysis initially
      const report = await auditContent(file.name, xmlContent, language, false);
      
      setAuditReport(report);
      setAppState({ isUploading: false, isProcessing: false, progress: 100, error: null });

    } catch (err: any) {
      console.error(err);
      setAppState({ 
        isUploading: false, 
        isProcessing: false, 
        progress: 0, 
        error: err.message || "Error desconocido." 
      });
    }
  };

  const handleDeepAnalysis = async () => {
    if (!language || !xmlCache || !auditReport) return;

    setAppState({ isUploading: false, isProcessing: true, progress: 20, error: null });
    
    try {
      // Re-run with Deep Thinking enabled
      const report = await auditContent(auditReport.analyzedFileName, xmlCache, language, true);
      
      setAuditReport(report);
      setAppState({ isUploading: false, isProcessing: false, progress: 100, error: null });
    } catch (err: any) {
      console.error(err);
      setAppState({ 
        isUploading: false, 
        isProcessing: false, 
        progress: 0, 
        error: err.message || "Error en análisis profundo." 
      });
    }
  };

  const handleGeneratePDF = async () => {
    if (!auditReport) return;
    setPrinting(true); 
    
    setTimeout(async () => {
      const element = document.getElementById('report-content');
      if (!element) {
        setPrinting(false);
        return;
      }

      const opt = {
        margin: [5, 5, 5, 5], 
        filename: `Informe_Calidad_49Items_${auditReport.analyzedFileName.replace(/\.[^/.]+$/, "")}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 1.5, useCORS: true, logging: false }, // Lower scale for smaller file/size match
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
        pagebreak: { mode: ['css', 'legacy'] }
      };

      try {
        const html2pdf = (window as any).html2pdf;
        if (html2pdf) {
          await html2pdf().set(opt).from(element).save();
        } else {
          alert("Librería PDF no cargada.");
        }
      } catch (error) {
        console.error("PDF Error", error);
        alert("Error al generar PDF.");
      } finally {
        setPrinting(false); 
      }
    }, 500);
  };

  const isPassing = (score: number) => score >= 40;
  const getScoreColor = (score: number) => isPassing(score) ? '#3eb7ae' : '#e74c3c';

  if (!language) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center" style={{ backgroundColor: colors.dark }}>
        <div className="max-w-lg w-full px-6 text-center bg-white py-12 rounded-xl shadow-2xl">
           <h1 className="text-3xl font-bold mb-2 tracking-tight" style={{ color: colors.dark }}>Corrección de SdA</h1>
           <h2 className="text-xl font-medium mb-4 text-[#6080a3]">Aula ikasNOVA gela 25/26</h2>
           <p className="text-gray-600 mb-8">Validación de 49 requisitos de calidad.</p>
           <div className="grid grid-cols-1 gap-4 max-w-xs mx-auto">
             <button onClick={() => setLanguage('es')} className="py-3 px-4 bg-[#2C3E50] text-white font-medium rounded hover:opacity-90">Castellano</button>
             <button onClick={() => setLanguage('eu')} className="py-3 px-4 bg-[#3eb7ae] text-white font-medium rounded hover:opacity-90">Euskara</button>
           </div>
        </div>
      </div>
    );
  }

  const t = translations[language];

  return (
    <div className={`min-h-screen ${isPrinting ? 'bg-white' : ''}`} style={{ backgroundColor: isPrinting ? '#fff' : '#f5f7fa' }}>
      
      {/* Header - Hidden on Print */}
      <header className={`shadow-md border-b border-[#1a1a1a]/10 ${isPrinting ? 'hidden' : 'block'}`} style={{ backgroundColor: colors.dark }}>
        <div className="max-w-5xl mx-auto px-4 py-6 flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-white">{t.title}</h1>
              <p className="text-[#E8EFF4] text-xs">{t.subtitle}</p>
            </div>
            <button onClick={() => setLanguage(null)} className="text-xs text-gray-300 underline">Change Language</button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        
        {/* Upload Section - Hidden on Print */}
        <div className={`${isPrinting ? 'hidden' : 'block'} bg-white rounded-lg shadow-sm border p-8 mb-8`}>
          <FileUploader onFileSelected={handleFileProcessing} disabled={appState.isProcessing} language={language} />
          
          {appState.isProcessing && (
             <div className="mt-6 text-center">
                <p className="text-sm font-bold text-[#6080a3] animate-pulse">
                  {xmlCache && !appState.isUploading ? t.deepAnalysisProcessing : t.processing}
                </p>
                <div className="w-full bg-gray-200 rounded-full h-1.5 mt-2">
                  <div className="h-1.5 rounded-full transition-all duration-500" style={{ width: `${appState.progress}%`, backgroundColor: xmlCache ? colors.deepPurple : colors.turquoise }}></div>
                </div>
             </div>
          )}
          
          {appState.error && <p className="mt-4 text-red-600 font-bold text-center">{appState.error}</p>}
        </div>

        {/* Results */}
        {auditReport && (
          <div className="animate-fade-in-up">
            
            {/* Action Buttons - Hidden on Print */}
            <div className={`flex flex-wrap justify-end gap-3 mb-6 ${isPrinting ? 'hidden' : 'flex'}`}>
               <button onClick={handleDeepAnalysis} disabled={appState.isProcessing} className="px-5 py-2 text-sm font-bold text-white rounded shadow hover:shadow-lg transition-all flex items-center" style={{ backgroundColor: colors.deepPurple }}>
                 <svg className="mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                 {t.deepAnalysisBtn}
               </button>
               <button onClick={handleGeneratePDF} className="px-5 py-2 text-sm font-bold text-white rounded shadow hover:shadow-lg transition-all flex items-center" style={{ backgroundColor: colors.dark }}>
                 <svg className="mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
                 {t.print}
               </button>
            </div>

            {/* PRINTABLE REPORT CONTENT */}
            <div id="report-content" className="bg-white p-4 print:p-0">
              
              {/* Report Header */}
              <div className="border-b-2 pb-4 mb-6 flex justify-between items-start" style={{ borderColor: colors.dark }}>
                 <div>
                   <h1 className="text-2xl font-bold text-gray-900">{t.reportTitle}</h1>
                   <p className="text-sm text-gray-500 mt-1">{auditReport.analyzedFileName}</p>
                 </div>
                 <div className="text-right">
                    <div className="text-4xl font-bold" style={{ color: getScoreColor(auditReport.overallScore) }}>
                      {auditReport.overallScore}<span className="text-xl text-gray-400">/49</span>
                    </div>
                    <div className={`text-xs font-bold px-2 py-0.5 rounded text-white inline-block mt-1 ${isPassing(auditReport.overallScore) ? 'bg-[#3eb7ae]' : 'bg-[#e74c3c]'}`}>
                      {isPassing(auditReport.overallScore) ? (language === 'es' ? 'APROBADO' : 'GAINDITUA') : (language === 'es' ? 'NO APTO' : 'EZ GAINDITUA')}
                    </div>
                 </div>
              </div>

              {/* Summary */}
              <div className="mb-6 bg-gray-50 p-3 rounded border text-sm text-gray-700 text-justify">
                <span className="font-bold block mb-1 uppercase text-xs">{t.summary}:</span>
                {auditReport.summary}
              </div>

              {/* 3-Column Layout for Print to save space, 1-Col for Screen */}
              <div className={isPrinting ? "grid grid-cols-2 gap-4 text-xs" : "space-y-8"}>
                {CATEGORIES.map((cat) => {
                  const catResults = auditReport.criteriaResults.filter(r => cat.range.includes(r.id));
                  if (catResults.length === 0) return null;

                  return (
                    <div key={cat.id} className={`break-inside-avoid ${isPrinting ? 'col-span-2' : ''}`}>
                      <h3 className="text-sm font-black uppercase mb-2 border-b" style={{ color: cat.color, borderColor: cat.color }}>
                        {language === 'es' ? cat.titleEs : cat.titleEu}
                      </h3>
                      <div className={isPrinting ? "grid grid-cols-2 gap-2" : "space-y-3"}>
                        {catResults.map((result) => (
                          <div key={result.id} className={isPrinting ? "break-inside-avoid" : ""}>
                             <AuditResultCard result={result} language={language} forceExpand={true} />
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>
        )}
      </main>
    </div>
  );
}

export default App;
