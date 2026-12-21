import { useState } from "react";
import { ChevronDown, Heart } from "lucide-react";
import type { Lang } from "./types";
import { siraSections, ageMoments } from "./sira-data";

// « Connaître le Prophète ﷺ » : sira en sections dépliables, frise des
// âges, sources citées. Aucune image du Prophète ﷺ, jamais.
const L = {
  fr: {
    title: "Connaître le Prophète ﷺ",
    intro:
      "Sa vie, sa famille, son caractère et ce qu'il aimait, racontés simplement pour les enfants et les grands, avec les sources. Pour l'aimer et le suivre.",
    ages: "Les grands moments, âge par âge",
    source: "Source",
    closing:
      "اللهم صلِّ وسلِّم على نبينا محمد ﷺ — Ô Allah, prie et salue notre Prophète Muhammad ﷺ.",
  },
  en: {
    title: "Knowing the Prophet ﷺ",
    intro:
      "His life, his family, his character and what he loved, told simply for children and grown-ups, with sources. So we may love him and follow him.",
    ages: "The great moments, age by age",
    source: "Source",
    closing:
      "اللهم صلِّ وسلِّم على نبينا محمد ﷺ — O Allah, send blessings and peace upon our Prophet Muhammad ﷺ.",
  },
  ar: {
    title: "التعرّف على النبي ﷺ",
    intro:
      "حياته وأسرته وأخلاقه وما كان يحب، تُروى ببساطة للصغار والكبار مع المصادر. لنحبه ونقتدي به.",
    ages: "المواقف العظيمة، عمراً بعد عمر",
    source: "المصدر",
    closing: "اللهم صلِّ وسلِّم على نبينا محمد ﷺ",
  },
} as const;

export default function Sira({ lang }: { lang: Lang }) {
  const t = L[lang];
  const [open, setOpen] = useState<string | null>("naissance");
  return (
    <div>
      <div className="soft-card sira-hero">
        <div className="card-title">
          <Heart size={18} />
          <strong>{t.title}</strong>
        </div>
        <p className="muted">{t.intro}</p>
      </div>

      <div className="soft-card">
        <div className="card-title">
          <strong>🕰️ {t.ages}</strong>
        </div>
        <div className="sira-timeline">
          {ageMoments.map((m, i) => (
            <div key={i} className="sira-age-row">
              <span className="sira-age">{m.age[lang]}</span>
              <span className="sira-age-event">{m.event[lang]}</span>
            </div>
          ))}
        </div>
      </div>

      {siraSections.map((s) => {
        const isOpen = open === s.id;
        return (
          <div key={s.id} className="soft-card sira-section">
            <button
              className="sira-head"
              onClick={() => setOpen(isOpen ? null : s.id)}
              aria-expanded={isOpen}
            >
              <span>{s.icon} {s.title[lang]}</span>
              <ChevronDown size={18} className={isOpen ? "sira-chevron-open" : ""} />
            </button>
            {isOpen && (
              <div className="sira-body">
                {s.body[lang].map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
                <small>{t.source} : {s.source}</small>
              </div>
            )}
          </div>
        );
      })}

      <p className="sira-closing">{t.closing}</p>
    </div>
  );
}
