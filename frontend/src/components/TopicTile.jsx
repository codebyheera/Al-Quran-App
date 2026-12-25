/**
 * components/TopicTile.jsx — A Quran topic as a card (/quran-verses and "More
 * Quran verses by topic"): how many passages it has in the star, its name, and
 * the Urdu name on the right. scripts/prerender.js counts them by class.
 */

import { Link } from 'react-router-dom';
import { topicPath } from '../data/quranTopics';
import { VOTD_LIST, VOTD_THEMES } from '../data/verseOfDay';
import './TopicTile.css';

/** Passages per theme id */
export const TOPIC_COUNTS = VOTD_LIST.reduce((acc, e) => ({ ...acc, [e.theme]: (acc[e.theme] || 0) + 1 }), {});

export default function TopicTile({ topic, title, headingTag: Title = 'strong' }) {
  const count = TOPIC_COUNTS[topic.theme] || 0;
  return (
    <Link to={topicPath(topic)} className="star-card star-row topic-tile">
      <span className="star" aria-hidden="true"><span>{count}</span></span>
      <span className="topic-tile__text">
        <Title className="star-card__title">{title}</Title>
        <span className="star-card__sub">{count} passages</span>
      </span>
      <span className="topic-tile__ur" lang="ur" dir="rtl">{VOTD_THEMES[topic.theme]?.ur}</span>
    </Link>
  );
}
