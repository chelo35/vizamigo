import React from 'react';
import { useI18n } from '../data/i18n';
import { Icon } from '../next/Icon';
import { readSeoOverride } from '../utils/seoOverride';

/** SEO panelinden bu adrese eklenen sorular (ülke sayfaları kendi SSS listesinde gösterir). */
export const SeoFaq: React.FC = () => {
  const { l } = useI18n();
  const faqs = readSeoOverride()?.faqs;
  if (!faqs?.length) return null;
  return (
    <section className="vz-wrap vz-home-sec" aria-labelledby="vz-seo-faq-h">
      <h2 id="vz-seo-faq-h">{l('Sık sorulan sorular', 'Frequently asked questions', 'Häufige Fragen', 'Preguntas frecuentes', 'Частые вопросы', 'Perguntas frequentes')}</h2>
      <div className="vz-faq">
        {faqs.map((f) => (
          <details key={f.q}>
            <summary>{f.q}<Icon name="down" size={18} duo={false} /></summary>
            <p>{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
};
