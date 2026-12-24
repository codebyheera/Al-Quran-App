/**
 * PrayerFaqSection.jsx
 *
 * Accordion FAQ for the prayer time pages, with its FAQPage JSON-LD.
 * `items`: [{ question, answer }], written in data/prayerCityContent.js.
 */

import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import './PrayerFaqSection.css';

export default function PrayerFaqSection({ items, title }) {
  const [openIndex, setOpenIndex] = useState(0);

  // Build FAQPage JSON-LD schema
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map(({ question, answer }) => ({
      '@type': 'Question',
      name: question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: answer,
      },
    })),
  };

  return (
    <>
      <Helmet>
        <script type="application/ld+json" id="faq-schema">{JSON.stringify(faqSchema)}</script>
      </Helmet>

      <section className="pt-faq" aria-label="Frequently asked questions about prayer times">
        <div className="pt-faq__header">
          <h2 className="pt-faq__title">
            {title}
          </h2>
        </div>

        <div className="pt-faq__list">
          {items.map(({ question, answer }, index) => {
            const isOpen   = openIndex === index;
            const panelId  = `pt-faq-panel-${index}`;
            const buttonId = `pt-faq-btn-${index}`;

            return (
              <article
                key={index}
                className={`pt-faq__item${isOpen ? ' is-open' : ''}`}
              >
                <h3 className="pt-faq__question">
                  <button
                    id={buttonId}
                    type="button"
                    className="pt-faq__trigger"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenIndex(isOpen ? null : index)}
                  >
                    <span className="pt-faq__question-text">{question}</span>
                    <span className="pt-faq__icon" aria-hidden="true" />
                  </button>
                </h3>

                <div
                  id={panelId}
                  className="pt-faq__answer-wrap"
                  role="region"
                  aria-labelledby={buttonId}
                  hidden={!isOpen}
                >
                  <p className="pt-faq__answer">{answer}</p>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </>
  );
}
