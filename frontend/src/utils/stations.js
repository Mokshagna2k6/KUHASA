// Station codes stay unchanged in both languages so selections remain stable.
const HINDI_STATION_NAMES = {
  AGC: "आगरा कैंट",
  ASR: "अमृतसर जंक्शन",
  BSB: "वाराणसी जंक्शन",
  CDG: "चंडीगढ़",
  CNB: "कानपुर सेंट्रल",
  DDU: "पंडित दीनदयाल उपाध्याय जंक्शन",
  GKP: "गोरखपुर जंक्शन",
  JP: "जयपुर जंक्शन",
  LKO: "लखनऊ चारबाग",
  MB: "मुरादाबाद जंक्शन",
  NDLS: "नई दिल्ली",
  PNBE: "पटना जंक्शन",
  PRYJ: "प्रयागराज जंक्शन",
  UMB: "अंबाला कैंट",
  VGLJ: "वीरांगना लक्ष्मीबाई झाँसी",
};

export function stationName(code, fallback, lang) {
  return (lang === "hi" && HINDI_STATION_NAMES[code]) || fallback || code;
}
