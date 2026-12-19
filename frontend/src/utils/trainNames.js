// Display names for the simulated timetable. Train numbers remain unchanged.
const HINDI_TRAINS = {
  "Jhelum Express": "झेलम एक्सप्रेस",
  "Bhopal Shatabdi": "भोपाल शताब्दी",
  "Shatabdi Link": "शताब्दी लिंक",
  "Swarna Shatabdi": "स्वर्ण शताब्दी",
  "Kalka Shatabdi": "कालका शताब्दी",
  "Amritsar Shatabdi": "अमृतसर शताब्दी",
  "CNB NDLS Shatabdi": "कानपुर नई दिल्ली शताब्दी",
  "Agra Intercity": "आगरा इंटरसिटी",
  "LKO AGC Intercity": "लखनऊ आगरा इंटरसिटी",
  "Lucknow Mail": "लखनऊ मेल",
  "Taj Express": "ताज एक्सप्रेस",
  "Howrah Rajdhani": "हावड़ा राजधानी",
  "Rajendra Nagar Rajdhani": "राजेंद्र नगर राजधानी",
  "Netaji Express": "नेताजी एक्सप्रेस",
  "Prayagraj BKN Exp": "प्रयागराज बीकानेर एक्सप्रेस",
  "Prayagraj Exp": "प्रयागराज एक्सप्रेस",
  "Gomti Express": "गोमती एक्सप्रेस",
  "Shram Shakti Exp": "श्रम शक्ति एक्सप्रेस",
  "Shane Punjab": "शान-ए-पंजाब",
  "Gorakhdham Exp": "गोरखधाम एक्सप्रेस",
  "Shiv Ganga Exp": "शिव गंगा एक्सप्रेस",
  "Swatantrata Senani": "स्वतंत्रता सेनानी",
  "Mumbai Rajdhani": "मुंबई राजधानी",
  "Ajmer Sealdah Exp": "अजमेर सियालदह एक्सप्रेस",
  "Sangam Link": "संगम लिंक",
  "Ambala Intercity": "अंबाला इंटरसिटी",
  "Marudhar Express": "मरुधर एक्सप्रेस",
  "Sarnath Express": "सारनाथ एक्सप्रेस",
  "Gomtinagar JP Exp": "गोमतीनगर जयपुर एक्सप्रेस",
};

export function trainName(name, lang) {
  if (!name || lang !== "hi") return name;
  const match = /^(\d+)\s+(.+)$/.exec(name);
  return match && HINDI_TRAINS[match[2]] ? `${match[1]} ${HINDI_TRAINS[match[2]]}` : name;
}
