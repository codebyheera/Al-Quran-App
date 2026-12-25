/**
 * components/SurahRelated.jsx: "Related Surahs" at the end of a Surah page, as
 * the same cards as the Surah list. `items`: [{ label, slug }], where slug is
 * the Surah's englishName.
 */

import { SURAHS } from "../data/surahIndex";
import { SurahTile } from "./QuranTile";
import "../pages/SurahList.css"; // .surah-grid
import "./SurahRelated.css";

export default function SurahRelated({ items = [], title = "Related Surah" }) {
  const surahs = items.map((item) => SURAHS.find((s) => s.englishName === item.slug)).filter(Boolean);
  if (!surahs.length) return null;

  return (
    <section className="surah-related" aria-label={title}>
      <h2>{surahs.length > 1 ? "Related Surahs" : title}</h2>
      <div className="surah-grid list-cards">
        {surahs.map((s) => <SurahTile key={s.number} surah={s} />)}
      </div>
    </section>
  );
}
