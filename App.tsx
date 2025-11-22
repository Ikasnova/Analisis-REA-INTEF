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
  const [xmlCache, setXmlCache] = useState<string | null>(null); // Cache for re-analysis
  const [appState, setAppState] = useState<UploadState>({
    isUploading: false,
    isProcessing: false,
    progress: 0,
    error: null,
  });
  const [isPrinting, setPrinting] = useState(false);

  // Official Palette Colors
  const colors = {
    dark: '#2C3E50',    // Anthracite
    blueGrey: '#6080a3',
    turquoise: '#3eb7ae',
    brightBlue: '#277cd4',
    bg: '#f5f7fa',
    cat1: '#277cd4', // Blue for Pedagogical
    cat2: '#e67e22', // Orange for Design
    cat3: '#8e44ad', // Purple for Technical
    deepPurple: '#6b46c1' // For Deep Learning button
  };

  const CATEGORIES = [
    {
      id: 'cat1',
      titleEs: 'CATEGORÍA 1: ASPECTOS PEDAGÓGICOS',
      titleEu: '1. KATEGORIA: ALDERDI PEDAGOGIKOAK',
      color: colors.cat1,
      range: [1, 2, 3] // IDs for 1.1, 1.2, 1.3
    },
    {
      id: 'cat2',
      titleEs: 'CATEGORÍA 2: ASPECTOS DE DISEÑO',
      titleEu: '2. KATEGORIA: DISEINU ALDERDIAK',
      color: colors.cat2,
      range: [4, 5, 6, 7] // IDs for 2.1, 2.2, 2.3, 2.4
    },
    {
      id: 'cat3',
      titleEs: 'CATEGORÍA 3: ASPECTOS TÉCNICOS',
      titleEu: '3. KATEGORIA: ALDERDI TEKNIKOAK',
      color: colors.cat3,
      range: [8, 9, 10] // IDs for 3.1, 3.2, 3.3
    }
  ];

  const handleFileProcessing = async (file: File) => {
    if (!language) return;

    setAppState({ isUploading: true, isProcessing: true, progress: 10, error: null });
    setAuditReport(null);
    setXmlCache(null);

    try {
      // 1. Extract XML from .elp
      setAppState(prev => ({ ...prev, progress: 30 }));
      const xmlContent = await parseElpFile(file);
      setXmlCache(xmlContent); // Store for deep analysis re-run
      
      // 2. Send to Gemini (Standard Analysis)
      setAppState(prev => ({ ...prev, progress: 60 }));
      const report = await auditContent(file.name, xmlContent, language, false);
      
      setAuditReport(report);
      setAppState({ isUploading: false, isProcessing: false, progress: 100, error: null });

    } catch (err: any) {
      console.error(err);
      setAppState({ 
        isUploading: false, 
        isProcessing: false, 
        progress: 0, 
        error: err.message || "Error desconocido al procesar el archivo." 
      });
    }
  };

  const handleDeepAnalysis = async () => {
    if (!language || !xmlCache || !auditReport) return;

    setAppState({ isUploading: false, isProcessing: true, progress: 20, error: null });
    
    try {
      // Send to Gemini with Deep Thinking flag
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

  const downloadCSV = () => {
    if (!auditReport || !language) return;
    
    const headers = [
      'Categoría',
      'Subcategoría',
      'Puntuación Global',
      'Ítem',
      'Estado',
      'Detalle'
    ];

    const rows = [headers.join(',')];

    auditReport.criteriaResults.forEach(res => {
      // Determine Main Category
      let mainCat = "Desconocida";
      if ([1,2,3].includes(res.id)) mainCat = "1. Pedagógicos";
      if ([4,5,6,7].includes(res.id)) mainCat = "2. Diseño";
      if ([8,9,10].includes(res.id)) mainCat = "3. Técnicos";

      if (res.items && res.items.length > 0) {
        res.items.forEach(item => {
          const line = [
            mainCat,
            `"${res.name.replace(/"/g, '""')}"`,
            auditReport.overallScore,
            `"${item.label.replace(/"/g, '""')}"`,
            item.pass ? 'CUMPLE' : 'NO CUMPLE',
            `"${item.details.replace(/"/g, '""')}"`
          ];
          rows.push(line.join(','));
        });
      }
    });

    const csvContent = "\uFEFF" + rows.join('\n'); // Add BOM for correct Excel display
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `auditoria_${auditReport.analyzedFileName.replace(/\.[^/.]+$/, "")}_${language}_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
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
        margin: [10, 10, 10, 10], 
        filename: `Informe_Auditoria_${auditReport.analyzedFileName.replace(/\.[^/.]+$/, "")}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, logging: false },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
        pagebreak: { mode: ['css', 'legacy'] }
      };

      try {
        const html2pdf = (window as any).html2pdf;
        if (html2pdf) {
          await html2pdf().set(opt).from(element).save();
        } else {
          alert("Librería PDF no cargada. Use la opción de imprimir del navegador (Ctrl+P).");
        }
      } catch (error) {
        console.error("PDF Generation Error", error);
        alert("Error al generar PDF. Intente imprimir (Ctrl+P).");
      } finally {
        setPrinting(false); 
      }
    }, 1000);
  };

  // Logic for passing grade (40 out of 49 items)
  const isPassing = (score: number) => score >= 40;
  const getScoreColor = (score: number) => isPassing(score) ? '#3eb7ae' : '#e74c3c';

  // Language Selection Screen
  if (!language) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center" style={{ backgroundColor: colors.bg }}>
        <div className="max-w-lg w-full px-6 text-center">
           <div className="h-20 w-20 bg-white rounded-xl shadow-sm flex items-center justify-center mx-auto mb-6">
              <svg className="h-10 w-10" style={{ color: colors.dark }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
           </div>

           <h1 className="text-3xl font-bold mb-2 tracking-tight" style={{ color: colors.dark }}>Corrección de SdA</h1>
           <h2 className="text-xl font-medium mb-4 text-[#6080a3]">Aula ikasNOVA gela 25/26</h2>
           
           <p className="text-gray-600 mb-8 leading-relaxed">
             Herramienta de auditoría para validar ficheros eXeLearning (.elp) según el currículum de Navarra y criterios de calidad.
             <br/>
             <span className="text-gray-400 text-sm mt-1 block">eXeLearning fitxategiak Nafarroako curriculumaren eta kalitate-irizpideen arabera balioztatzeko auditoria-tresna.</span>
           </p>
           
           <div className="border-t border-gray-200 pt-8 w-2/3 mx-auto mb-8"></div>

           <h3 className="text-sm font-bold mb-4 text-gray-400 uppercase tracking-widest">Selecciona el idioma / Hizkuntza aukeratu</h3>
           
           <div className="grid grid-cols-1 gap-4 max-w-xs mx-auto">
             <button 
              onClick={() => setLanguage('es')}
              className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-base font-medium rounded-md text-white focus:outline-none focus:ring-2 focus:ring-offset-2 transition-all hover:shadow-lg"
              style={{ backgroundColor: colors.dark }}
             >
                Castellano
             </button>
             <button 
              onClick={() => setLanguage('eu')}
              className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-base font-medium rounded-md text-white focus:outline-none focus:ring-2 focus:ring-offset-2 transition-all hover:shadow-lg"
              style={{ backgroundColor: colors.turquoise }}
             >
                Euskara
             </button>
           </div>
           <p className="mt-12 text-xs text-gray-400 uppercase tracking-widest">ikasNOVA gela 25/26</p>
        </div>
      </div>
    );
  }

  const t = translations[language];

  return (
    <div className="min-h-screen" style={{ backgroundColor: colors.bg }}>
      {/* Header */}
      <header className={`shadow-md border-b border-[#1a1a1a]/10 ${isPrinting ? 'hidden' : 'block'}`} style={{ backgroundColor: colors.dark }}>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <div className="h-10 w-10 bg-white rounded flex items-center justify-center mr-4">
                 <svg className="h-6 w-6" style={{ color: colors.dark }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div>
                <h1 className="text-3xl font-bold text-white tracking-tight">{t.title}</h1>
                <p className="text-[#E8EFF4] text-sm font-light tracking-wide">{t.subtitle}</p>
              </div>
            </div>
            <div className="hidden sm:block">
               <button onClick={() => setLanguage(null)} className="text-xs font-medium text-gray-300 hover:text-white underline">
                  {language === 'es' ? 'Cambiar Idioma' : 'Hizkuntza Aldatu'}
               </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        
        {/* Upload Section */}
        <div className={`bg-white rounded-lg shadow-sm border p-8 mb-8 no-print ${isPrinting ? 'hidden' : 'block'}`} style={{ borderColor: '#E8EFF4' }}>
          <div className="mb-6 text-center">
            <h2 className="text-xl font-bold uppercase tracking-wide" style={{ color: colors.dark }}>{t.auditTitle}</h2>
            <p className="text-sm text-gray-500 mt-2">{t.auditDesc}</p>
          </div>
          
          <FileUploader 
            onFileSelected={handleFileProcessing} 
            disabled={appState.isProcessing} 
            language={language}
          />

          {appState.isProcessing && (
            <div className="mt-8 max-w-xl mx-auto">
              <div className="flex justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider" style={{ color: colors.blueGrey }}>
                  {xmlCache && !appState.isUploading ? t.deepAnalysisProcessing : t.processing}
                </span>
                <span className="text-xs font-bold" style={{ color: colors.blueGrey }}>{appState.progress >= 100 ? 99 : appState.progress}%</span>
              </div>
              <div className="w-full bg-[#E8EFF4] rounded-full h-1.5 overflow-hidden">
                <div 
                  className={`h-1.5 rounded-full transition-all duration-500 ${xmlCache && !appState.isUploading ? 'animate-pulse' : ''}`}
                  style={{ 
                    width: `${appState.progress}%`, 
                    backgroundColor: xmlCache && !appState.isUploading ? colors.deepPurple : colors.turquoise 
                  }}
                ></div>
              </div>
              {xmlCache && !appState.isUploading && (
                <p className="text-xs text-center mt-2 text-gray-500 animate-pulse">
                  {language === 'es' ? 'El modelo está pensando... (puede tardar unos segundos)' : 'Modeloa pentsatzen ari da... (segundo batzuk iraun dezake)'}
                </p>
              )}
            </div>
          )}

          {appState.error && (
            <div className="mt-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded relative" role="alert">
              <strong className="font-bold mr-1">{t.error}:</strong>
              <span className="block sm:inline">{appState.error}</span>
            </div>
          )}
        </div>

        {/* Results Section */}
        {auditReport && (
          <div className="animate-fade-in-up space-y-8">
            
            {/* REPORT CONTENT */}
            <div id="report-content" className="space-y-8 bg-white p-4 sm:p-0">
              
              {/* PDF Header */}
              {isPrinting && (
                <div className="mb-8 border-b-2 pb-6 text-center" style={{ borderColor: colors.dark }}>
                  <h1 className="text-3xl font-bold text-gray-900 mb-4">{t.reportTitle}</h1>
                  
                  <div className="bg-gray-50 rounded-lg p-6 border border-gray-200 text-left">
                    <div className="mb-4">
                       <span className="text-xs font-bold uppercase tracking-wider text-gray-500 block mb-1">SdA / Fichero:</span>
                       <span className="text-xl font-semibold text-gray-800">{auditReport.analyzedFileName}</span>
                    </div>
                    <div>
                       <span className="text-xs font-bold uppercase tracking-wider text-gray-500 block mb-1">{t.summary} / Nivel:</span>
                       <p className="text-gray-700 text-base leading-relaxed">{auditReport.summary}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Dashboard Score */}
              <div className="bg-white rounded-lg shadow-sm border p-8 flex flex-col md:flex-row items-center justify-between break-inside-avoid" style={{ borderColor: '#E8EFF4' }}>
                <div className="flex-1 pr-8">
                  <div className="flex items-center mb-3">
                      <h2 className="text-2xl font-bold" style={{ color: colors.dark }}>{t.reportTitle}</h2>
                      <span className="ml-3 px-2 py-1 bg-[#E8EFF4] text-xs font-mono text-gray-600 rounded">{auditReport.analyzedFileName}</span>
                  </div>
                  <p className="text-gray-600 leading-relaxed border-l-4 pl-4 py-1" style={{ borderColor: colors.blueGrey }}>
                    {auditReport.summary}
                  </p>
                </div>
                <div className="mt-6 md:mt-0 text-center min-w-[200px]">
                  <div 
                    className="text-6xl font-bold tracking-tighter"
                    style={{ color: getScoreColor(auditReport.overallScore) }}
                  >
                    {auditReport.overallScore}<span className="text-3xl text-gray-400">/49</span>
                  </div>
                  <span className="text-xs font-bold uppercase tracking-widest text-gray-400 mt-2 block">{t.score}</span>
                  
                  <div className={`mt-3 inline-block px-4 py-1 rounded-full text-sm font-bold text-white ${isPassing(auditReport.overallScore) ? 'bg-[#3eb7ae]' : 'bg-[#e74c3c]'}`}>
                    {isPassing(auditReport.overallScore) 
                      ? (language === 'es' ? 'APROBADO (>=40)' : 'GAINDITUA (>=40)') 
                      : (language === 'es' ? 'NO SUPERA (<40)' : 'EZ DU GAINDITZEN (<40)')}
                  </div>
                </div>
              </div>

              {/* CATEGORY LOOP */}
              <div className="space-y-12">
                {CATEGORIES.map((cat) => {
                  const catResults = auditReport.criteriaResults.filter(r => cat.range.includes(r.id));
                  if (catResults.length === 0) return null;

                  return (
                    <div key={cat.id} className="break-inside-avoid">
                      <div className="flex items-center mb-6 pb-2 border-b-2" style={{ borderColor: cat.color }}>
                        <h3 className="text-xl font-black uppercase tracking-wider" style={{ color: cat.color }}>
                          {language === 'es' ? cat.titleEs : cat.titleEu}
                        </h3>
                      </div>
                      <div className="grid grid-cols-1 gap-0">
                        {catResults.map((result) => (
                          <AuditResultCard 
                            key={result.id} 
                            result={result} 
                            language={language} 
                            forceExpand={isPrinting} 
                          />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

            </div>

            {/* Actions */}
            <div className={`flex flex-wrap justify-center pt-8 pb-12 gap-4 no-print ${isPrinting ? 'hidden' : 'flex'}`}>
               <button 
                onClick={downloadCSV}
                className="inline-flex items-center px-6 py-3 border border-gray-300 text-sm font-bold uppercase tracking-wider rounded shadow-sm text-gray-700 bg-white hover:bg-gray-50 focus:outline-none transition-colors"
              >
                <svg className="mr-2 -ml-1 h-5 w-5 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                {t.exportCSV}
              </button>

              <button 
                onClick={handleGeneratePDF}
                disabled={isPrinting}
                className="inline-flex items-center px-8 py-3 border border-transparent text-sm font-bold uppercase tracking-wider rounded shadow-sm text-white focus:outline-none hover:shadow-lg transition-shadow disabled:opacity-70 disabled:cursor-wait"
                style={{ backgroundColor: colors.dark }}
              >
                {isPrinting ? (
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                ) : (
                  <svg className="mr-2 -ml-1 h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                  </svg>
                )}
                {t.print}
              </button>

              {/* Deep Analysis Button */}
              <button 
                onClick={handleDeepAnalysis}
                disabled={appState.isProcessing}
                className="inline-flex items-center px-6 py-3 border border-transparent text-sm font-bold uppercase tracking-wider rounded shadow-sm text-white focus:outline-none hover:shadow-lg transition-shadow disabled:opacity-70 disabled:cursor-wait"
                style={{ backgroundColor: colors.deepPurple }}
              >
                <svg className="mr-2 -ml-1 h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                {t.deepAnalysisBtn}
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;