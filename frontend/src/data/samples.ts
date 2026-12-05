import type { SampleBillPreset } from "../types/api";

export const SAMPLE_BILL_PRESETS: SampleBillPreset[] = [
  {
    id: "baner-kirana",
    shortTitle: "Sample 1: Baner Kirana Bill",
    subtitle: "14% Oil + 15% Toor Dal Hike",
    imageUrl: "/samples/sample-1-baner-kirana.png",
    fileName: "sample-1-baner-kirana.png",
    defaultLanguage: "hinglish",
    contextNote:
      "Mahalaxmi supplier ne aaj bina bataye Fortune Oil aur Toor Dal ka rate badha diya. Check karo kitna extra laga hai.",
  },
  {
    id: "hinjewadi-tiffin",
    shortTitle: "Sample 2: Hinjewadi Tiffin Supply",
    subtitle: "Paneer Price Creep + Expiring Curd",
    imageUrl: "/samples/sample-2-hinjewadi-tiffin.png",
    fileName: "sample-2-hinjewadi-tiffin.png",
    defaultLanguage: "mr",
    contextNote:
      "Aaj sandhyakali 9 vajta 10 Chitale Dahi cups (₹480 value) aani 6 liter dudh (₹408 value) expire honar aahet. Tabadtob customer flash offer banva.",
  },
  {
    id: "shivajinagar-retail",
    shortTitle: "Sample 3: Shivajinagar Retail Slip",
    subtitle: "Multi-SKU Overcharge + Udhaar Note",
    imageUrl: "/samples/sample-3-shivajinagar-retail.png",
    fileName: "sample-3-shivajinagar-retail.png",
    defaultLanguage: "hinglish",
    contextNote:
      "Groundnut oil, Tea aur Atta teeno ka rate zyada lag raha hai. Aur Kulkarni Mess ka ₹1,850 udhaar 14 din se pending hai.",
  },
];
