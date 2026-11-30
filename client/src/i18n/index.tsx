import { createContext, useContext, useState, type ReactNode } from 'react';
export type Lang = 'en' | 'bn' | 'hi';
const dict: Record<Lang, Record<string, string>> = {
  en: { home: 'Home', discover: 'Discover', map: 'Market map', culture: 'Culture', report: 'Report a problem', track: 'Track a report', notices: 'Notices', signin: 'Sign in', heroTitle: 'Discover the market around you.', heroSub: 'Find local vendors, everyday essentials and the cultural experiences that make every market unique.', search: 'Search vendors, products, facilities or experiences', categories: 'Explore market categories', facilities: 'Essential facilities', events: 'Upcoming events', responsible: 'Responsible market information' },
  bn: { home: 'হোম', discover: 'খুঁজে দেখুন', map: 'বাজারের মানচিত্র', culture: 'সংস্কৃতি', report: 'সমস্যা জানান', track: 'অভিযোগের অবস্থা', notices: 'বিজ্ঞপ্তি', signin: 'সাইন ইন', heroTitle: 'আপনার চারপাশের বাজার আবিষ্কার করুন।', heroSub: 'স্থানীয় বিক্রেতা, দৈনন্দিন প্রয়োজনীয় জিনিস এবং প্রতিটি বাজারকে আলাদা করে তোলা সাংস্কৃতিক অভিজ্ঞতা খুঁজুন।', search: 'বিক্রেতা, পণ্য, সুবিধা বা অভিজ্ঞতা খুঁজুন', categories: 'বাজারের বিভাগ', facilities: 'প্রয়োজনীয় সুবিধা', events: 'আসন্ন অনুষ্ঠান', responsible: 'দায়িত্বশীল বাজার তথ্য' },
  hi: { home: 'होम', discover: 'खोजें', map: 'बाज़ार का नक्शा', culture: 'संस्कृति', report: 'समस्या बताएँ', track: 'रिपोर्ट की स्थिति', notices: 'सूचनाएँ', signin: 'साइन इन', heroTitle: 'अपने आसपास का बाज़ार खोजें।', heroSub: 'स्थानीय विक्रेता, रोज़मर्रा की ज़रूरतें और वे सांस्कृतिक अनुभव खोजें जो हर बाज़ार को अनोखा बनाते हैं।', search: 'विक्रेता, उत्पाद, सुविधाएँ या अनुभव खोजें', categories: 'बाज़ार की श्रेणियाँ', facilities: 'ज़रूरी सुविधाएँ', events: 'आगामी कार्यक्रम', responsible: 'ज़िम्मेदार बाज़ार जानकारी' },
};
const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void; t: (k: string) => string }>(null!);
export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setL] = useState<Lang>(() => { try { return (localStorage.getItem('haatos-lang') as Lang) || 'en'; } catch { return 'en'; } });
  const setLang = (l: Lang) => { setL(l); try { localStorage.setItem('haatos-lang', l); } catch { /* ignore */ } document.documentElement.lang = l; };
  return <Ctx.Provider value={{ lang, setLang, t: (k) => dict[lang][k] ?? dict.en[k] ?? k }}>{children}</Ctx.Provider>;
}
export const useT = () => useContext(Ctx);
