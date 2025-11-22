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
    TAREA: Realizar un análisis RIGUROSO y EXHAUSTIVO de un archivo eXeLearning (XML) verificando el cumplimiento de 49 ítems de calidad agrupados en 3 categorías.

    INSTRUCCIONES CRÍTICAS DE SALIDA:
    - DEBES devolver exactamente 49 booleanos en total, distribuidos en 10 grupos.
    - NO omitas ningún ítem. 
    - Sé muy estricto. Ante la duda, es false.

    ESTRUCTURA DE LOS 10 GRUPOS (IDs 1-10):

    --- CATEGORÍA 1: PEDAGÓGICOS ---
    ID 1: Metodología (9 ítems)
    1. Aprendizaje competencial
    2. Aprendizaje significativo
    3. Conexión con la realidad
    4. Trabajo colaborativo
    5. Participación activa
    6. Evaluación formativa
    7. Reflexión y metacognición
    8. Uso de herramientas digitales
    9. Enfoque DUA

    ID 2: Contenido (5 ítems)
    10. Secuenciación adecuada
    11. Materiales completos
    12. Información veraz y rigurosa
    13. ODS y educación en valores
    14. Comunicación inclusiva

    ID 3: Tareas (6 ítems)
    15. Diversidad de actividades
    16. Fomento del pensamiento crítico
    17. Evaluación de la tarea
    18. Actividad inicial
    19. Propósito claro
    20. Diseño progresivo

    --- CATEGORÍA 2: DISEÑO ---
    ID 4: Presentación inicial (3 ítems)
    21. Título motivador
    22. Elementos visuales motivadores
    23. Descripción y objetivos claros

    ID 5: Formato y estilo (3 ítems)
    24. Estilo uniforme
    25. Diseño visual limpio y atractivo
    26. Redacción cercana y correcta

    ID 6: Guía didáctica (4 ítems)
    27. Información básica de la propuesta
    28. Metodología utilizada
    29. Referencias curriculares
    30. Propuesta de evaluación

    ID 7: Accesibilidad (7 ítems)
    31. Uso de encabezados
    32. Hiperenlaces accesibles
    33. Texto alternativo de imágenes
    34. Subtítulos en vídeos
    35. Contraste visual
    36. Tipografía accesible
    37. Navegación accesible

    --- CATEGORÍA 3: TÉCNICOS ---
    ID 8: Interactividad (3 ítems)
    38. Fomento de la interacción
    39. Interfaz y navegación clara
    40. Elementos multimedia dinámicos

    ID 9: Requisitos técnicos (6 ítems)
    41. Robustez técnica
    42. Enlaces funcionales
    43. Disponibilidad de archivo fuente
    44. Exportación a formatos estándar
    45. Acceso multiplataforma
    46. Catalogación

    ID 10: Licencias (3 ítems)
    47. Licencias abiertas
    48. Compatibilidad de licencias
    49. Citas y créditos

    TOTAL: 49 ITEMS.
  `,
  eu: `
    ROLA: Baliabide Irekien (REA/SdA) Kalitate Auditorea.
    ZEREGINA: eXeLearning fitxategi baten (XML) azterketa ZORROTZ eta SAKONA egitea, 3 kategoriatan banatutako 49 kalitate-item betetzen direla egiaztatuz.

    IRTEERA JARRAIBIDE KRITIKOAK:
    - Guztira 49 boolear itzuli behar dituzu zehazki, 10 taldetan banatuta.
    - EZ utzi itemik kanpo.
    - Izan oso zorrotza. Zalantzarik izanez gero, false da.

    10 TALDEEN EGITURA (ID 1-10):

    --- 1. KATEGORIA: PEDAGOGIKOAK ---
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

  // Default standard model
  let modelId = "gemini-3-pro-preview";
  let config: any = {
    temperature: 0,
    responseMimeType: "application/json",
  };

  // If Deep Thinking is requested, switch to 2.5 Flash with Thinking Config
  if (useDeepThinking) {
    modelId = "gemini-2.5-flash"; 
    config = {
      ...config,
      // Budget for reasoning: 16k tokens allows substantial internal deliberation
      thinkingConfig: { thinkingBudget: 16384 } 
    };
  }

  config.responseSchema = {
    type: Type.OBJECT,
    properties: {
      summary: { type: Type.STRING, description: "Resumen ejecutivo breve." },
      criteriaResults: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.INTEGER, description: "ID 1 to 10 matching the groups above." },
            name: { type: Type.STRING, description: "Name of subgroup (e.g. 1.1 Metodología)" },
            status: { type: Type.STRING, enum: ["PASS", "WARNING", "FAIL"] },
            observation: { type: Type.STRING, description: "Observación general." },
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  label: { type: Type.STRING, description: "Name of the 49 items" },
                  pass: { type: Type.BOOLEAN },
                  details: { type: Type.STRING, description: "Evidence or reason" }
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
          { text: `--- ANALISIS CONTEXT (XML + METADATA) ---\n${xmlContent.substring(0, 1500000)}\n--- END CONTENT ---` }
        ]
      },
      config: config
    });

    if (!response.text) {
      throw new Error("La IA no devolvió texto.");
    }

    const result = JSON.parse(response.text);
    
    // Post-process: Calculate score strictly based on items found
    let totalPassedItems = 0;
    let totalItems = 0;

    if (result.criteriaResults && Array.isArray(result.criteriaResults)) {
        result.criteriaResults.forEach((group: any) => {
            if (group.items && Array.isArray(group.items)) {
                group.items.forEach((item: any) => {
                    totalItems++;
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