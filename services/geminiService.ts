import { GoogleGenAI, Type } from "@google/genai";
import { AuditReport, Language } from "../types";

const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key no configurada.");
  }
  return new GoogleGenAI({ apiKey });
};

const PROMPTS = {
  es: `
    ROL: Auditor de Calidad de Recursos Educativos Abiertos (REA/SdA).
    TAREA: Realizar un análisis RIGUROSO y EXHAUSTIVO de un archivo eXeLearning (XML) verificando el cumplimiento de 49 ítems de calidad agrupados en 3 categorías y 10 subcategorías.

    INSTRUCCIONES CRÍTICAS DE SALIDA:
    - DEBES devolver exactamente 49 booleanos en total, distribuidos en los 10 grupos (IDs 1-10).
    - Evalúa cada ítem con rigor. Si no hay evidencia suficiente en el XML, marca 'pass': false.
    - Devuelve JSON estricto.

    ESTRUCTURA DE LOS 49 ÍTEMS A EVALUAR:

    --- CATEGORÍA 1: ASPECTOS PEDAGÓGICOS ---
    
    ID 1: Metodología en un REA (9 ítems)
    1. Aprendizaje competencial: ¿Promueve metodologías activas?
    2. Aprendizaje significativo: ¿Conecta con saberes previos?
    3. Conexión con la realidad: ¿Contexto, situación o experiencia real?
    4. Trabajo colaborativo: ¿Estimula la colaboración?
    5. Participación activa: ¿El alumno es protagonista?
    6. Evaluación formativa: ¿Incluye retroalimentación efectiva?
    7. Reflexión y metacognición: ¿Motiva a reflexionar sobre el aprendizaje?
    8. Uso de herramientas digitales: ¿Favorece la competencia digital segura?
    9. Enfoque DUA: ¿Respeta diversos estilos de aprendizaje?

    ID 2: Contenidos de un REA (5 ítems)
    10. Secuenciación adecuada: ¿Hilo conductor lógico?
    11. Materiales completos: ¿Instrucciones, plantillas, enlaces, evaluación incluidos?
    12. Información veraz y rigurosa: ¿Correcta, objetiva, actualizada, fuentes fiables?
    13. ODS y educación en valores: ¿Contenidos transversales presentes?
    14. Comunicación inclusiva: ¿Equidad, sin estereotipos?

    ID 3: Tareas en un REA (6 ítems)
    15. Diversidad de actividades: ¿Variedad en estilos y agrupamientos?
    16. Fomento del pensamiento crítico: ¿Debates, resolución de problemas, análisis?
    17. Evaluación de la tarea: ¿Clara (cómo, quiénes, cuándo)?
    18. Actividad inicial: ¿Motivación y activación de conocimientos?
    19. Propósito claro: ¿Coherencia competencias-actividades-producto final?
    20. Diseño progresivo: ¿Complejidad creciente hacia el producto final?

    --- CATEGORÍA 2: ASPECTOS DE DISEÑO ---

    ID 4: Presentación inicial del REA (3 ítems)
    21. Título motivador: ¿Llamativo, representativo, contextualizado?
    22. Elementos visuales motivadores: ¿Imagen sugerente y relacionada?
    23. Descripción y objetivos claros: ¿Propósito, materia, curso, producto final explícitos?

    ID 5: Formato y estilo (3 ítems)
    24. Estilo uniforme: ¿Diseño visual unificado (colores, tipografía)?
    25. Diseño visual limpio y atractivo: ¿Disposición limpia, coherencia gráfica?
    26. Redacción cercana y correcta: ¿Claro, sencillo, gramaticalmente correcto?

    ID 6: Guía didáctica (4 ítems)
    27. Información básica de la propuesta: ¿Título, curso, área, descripción, sesiones?
    28. Metodología utilizada: ¿Explicita la metodología?
    29. Referencias curriculares: ¿Competencias, saberes, criterios de evaluación?
    30. Propuesta de evaluación: ¿Estrategia de evaluación y actores?

    ID 7: Accesibilidad en los REA (7 ítems)
    31. Uso de encabezados: ¿Jerarquía correcta de encabezados?
    32. Hiperenlaces accesibles: ¿Título claro, abren en ventana nueva?
    33. Texto alternativo de imágenes: ¿Descripción (alt) en imágenes?
    34. Subtítulos en vídeos: ¿Existen subtítulos?
    35. Contraste visual: ¿Suficiente contraste texto/fondo?
    36. Tipografía accesible: ¿Sans serif, legible, tamaño adecuado?
    37. Navegación accesible: ¿Estructura navegable?

    --- CATEGORÍA 3: ASPECTOS TÉCNICOS ---

    ID 8: Interactividad en los REA (3 ítems)
    38. Fomento de la interacción: ¿Actividades interactivas activas?
    39. Interfaz y navegación clara: ¿Intuitiva, fácil acceso?
    40. Elementos multimedia dinámicos: ¿Vídeos, gráficos, animaciones?

    ID 9: Requisitos técnicos de un REA (6 ítems)
    41. Robustez técnica: ¿Sin fallos técnicos aparentes?
    42. Enlaces funcionales: ¿Funcionan correctamente?
    43. Disponibilidad de archivo fuente: ¿Descarga de .elp facilitada?
    44. Exportación a formatos estándar: ¿Compatible con estándares?
    45. Acceso multiplataforma: ¿Móvil, tablet, PC?
    46. Catalogación: ¿Metadatos completos?

    ID 10: Licencias y derechos de autor (3 ítems)
    47. Licencias abiertas: ¿CC-BY o CC-BY-SA preferentemente?
    48. Compatibilidad de licencias: ¿Coherencia recurso-elementos?
    49. Citas y créditos: ¿Atribución de terceros y transparencia IA?

    TOTAL: 49 ÍTEMS.
  `,
  eu: `
    ROLA: Baliabide Irekien (REA/SdA) Kalitate Auditorea.
    ZEREGINA: eXeLearning fitxategi baten (XML) azterketa ZORROTZ eta SAKONA egitea, 3 kategoriatan eta 10 azpikategoriatan banatutako 49 kalitate-item betetzen direla egiaztatuz.

    IRTEERA JARRAIBIDE KRITIKOAK:
    - Guztira 49 boolear itzuli behar dituzu zehazki, 10 taldetan (ID 1-10).
    - Ebaluatu item bakoitza zorroztasunez. Zalantzarik izanez gero, 'pass': false.

    49 ITEMEN EGITURA:

    --- 1. KATEGORIA: ALDERDI PEDAGOGIKOAK ---
    ID 1: Metodologia (9 item)
    1. Ikaskuntza konpetentziala
    2. Ikaskuntza esanguratsua
    3. Errealitatearekiko konexioa
    4. Lan kolaboratiboa
    5. Parte-hartze aktiboa
    6. Ebaluazio formatiboa
    7. Hausnarketa eta metakognizioa
    8. Tresna digitalen erabilera
    9. DUA ikuspegia

    ID 2: Edukia (5 item)
    10. Sekuentziazio egokia
    11. Material osoak
    12. Informazio egiazkoa eta zorrotza
    13. GIH (ODS) eta balioetan heztea
    14. Komunikazio inklusiboa

    ID 3: Atazak (6 item)
    15. Jarduera aniztasuna
    16. Pentsamendu kritikoa sustatzea
    17. Atazaren ebaluazioa
    18. Hasierako jarduera
    19. Helburu argia
    20. Diseinu progresiboa

    --- 2. KATEGORIA: DISEINUA ---
    ID 4: Hasierako aurkezpena (3 item)
    21. Izenburu motibatzailea
    22. Elementu bisual motibatzaileak
    23. Deskribapen eta helburu argiak

    ID 5: Formatua eta estiloa (3 item)
    24. Estilo uniformea
    25. Diseinu bisual garbia eta erakargarria
    26. Idazkera hurbila eta zuzena

    ID 6: Gida didaktikoa (4 item)
    27. Proposamenaren oinarrizko informazioa
    28. Erabilitako metodologia
    29. Curriculum-erreferentziak
    30. Ebaluazio-proposamena

    ID 7: Irisgarritasuna (7 item)
    31. Goiburuen erabilera
    32. Hiperesteka irisgarriak
    33. Irudien testu alternatiboa
    34. Azpitituluak bideoetan
    35. Kontraste bisuala
    36. Tipografia irisgarria
    37. Nabigazio irisgarria

    --- 3. KATEGORIA: TEKNIKOAK ---
    ID 8: Interaktibitatea (3 item)
    38. Interakzioa sustatzea
    39. Interfaze eta nabigazio argia
    40. Multimedia elementu dinamikoak

    ID 9: Baldintza teknikoak (6 item)
    41. Sendotasun teknikoa
    42. Esteka funtzionalak
    43. Iturburu-fitxategiaren eskuragarritasuna
    44. Formatu estandarretara esportatzea
    45. Plataforma anitzeko sarbidea
    46. Katalogazioa

    ID 10: Lizentziak (3 item)
    47. Lizentzia irekiak
    48. Lizentzien bateragarritasuna
    49. Aipamenak eta kredituak

    GUZTIRA: 49 ITEM.
  `
};

export const auditContent = async (fileName: string, xmlContent: string, language: Language, useDeepThinking: boolean = false): Promise<AuditReport> => {
  const ai = getClient();
  const promptText = PROMPTS[language];

  // Configuración del modelo
  let modelId = "gemini-3-pro-preview"; // Default to strong model
  let config: any = {
    temperature: 0,
    responseMimeType: "application/json",
  };

  // Si se solicita Deep Thinking (Deep Learning Analysis)
  if (useDeepThinking) {
    // Usamos el modelo Flash con Thinking Config activado para razonamiento profundo
    modelId = "gemini-2.5-flash"; 
    config = {
      ...config,
      thinkingConfig: { thinkingBudget: 16384 } // Alta capacidad de razonamiento
    };
  }

  config.responseSchema = {
    type: Type.OBJECT,
    properties: {
      summary: { type: Type.STRING, description: "Resumen ejecutivo del análisis." },
      criteriaResults: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.INTEGER, description: "ID 1 to 10 matching the 10 subcategories." },
            name: { type: Type.STRING, description: "Nombre de la subcategoría (ej. 1.1 Metodología)" },
            status: { type: Type.STRING, enum: ["PASS", "WARNING", "FAIL"] },
            observation: { type: Type.STRING, description: "Observación general del criterio." },
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  label: { type: Type.STRING, description: "Nombre del ítem (1-49)" },
                  pass: { type: Type.BOOLEAN },
                  details: { type: Type.STRING, description: "Justificación breve" }
                },
                required: ["label", "pass", "details"]
              }
            },
            suggestions: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ["id", "name", "status", "observation", "suggestions", "items"]
        }
      }
    },
    required: ["summary", "criteriaResults"]
  };

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: {
        parts: [
          { text: promptText },
          { text: `--- CONTENIDO XML EXELEARNING (MUESTRA) ---\n${xmlContent.substring(0, 500000)}\n--- FIN CONTENIDO ---` }
        ]
      },
      config: config
    });

    if (!response.text) {
      throw new Error("La IA no devolvió texto.");
    }

    const result = JSON.parse(response.text);
    
    // Calcular puntuación basada en ítems aprobados (0-49)
    let totalPassedItems = 0;
    
    if (result.criteriaResults && Array.isArray(result.criteriaResults)) {
        result.criteriaResults.forEach((group: any) => {
            if (group.items && Array.isArray(group.items)) {
                group.items.forEach((item: any) => {
                    if (item.pass === true) {
                        totalPassedItems++;
                    }
                });
            }
        });
    }
    
    return {
      ...result,
      overallScore: totalPassedItems,
      analyzedFileName: fileName
    };

  } catch (error) {
    console.error("Error en auditoría Gemini:", error);
    throw error;
  }
};
